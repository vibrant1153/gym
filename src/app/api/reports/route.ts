import sharp from "sharp";
import {z} from "zod";
import {getAuthenticatedIdentity} from "@/lib/auth/session";
import {createSupabaseAdminClient as db} from "@/lib/supabase/admin";
import {loadGym} from "@/lib/gym-store";
import {details} from "@/lib/member-store";
import {paymentHistory} from "@/lib/payment-store";
import {visits} from "@/lib/visit-store";
import {entries} from "@/lib/transfer-store";
import {report,type Expense,type Ledger} from "@/lib/reports";
import {getAddisCanonicalDate} from "@/lib/ethiopia/calendar";

const headers={"Cache-Control":"private,no-store"};
const json=(v:unknown={},status=200)=>Response.json(v,{status,headers});
const storage=()=>db().storage.from("gym-settings");
const uuid=z.string().uuid();
const date=z.string().date().refine(x=>x>="1950-01-01"&&x<="2100-12-31");
const filter=z.object({branch:uuid.or(z.literal("")),from:date,to:date,period:z.enum(["day","week","month","year"]),ethiopian:z.enum(["true","false"]).transform(v=>v==="true")});
const schema=z.object({id:uuid,branch:uuid,category:z.string().trim().min(1).max(60),date,until:date.or(z.literal("")),santim:z.coerce.number().int().positive().max(100000000000)});
async function read(id:string){
 const r=await storage().download("expenses/"+id+".json");
 if(r.error)throw r.error;
 return JSON.parse(await r.data.text()) as Expense&{photo:string};
}
async function expenses(){
 const rows:Expense[]=[];
 for(let offset=0;;offset+=100){
 const r=await storage().list("expenses",{limit:100,offset,sortBy:{column:"name",order:"asc"}});
 if(r.error)throw r.error;
 for(let i=0;i<r.data.length;i+=8)rows.push(...await Promise.all(r.data.slice(i,i+8).map(async file=>{
 const row=await read(file.name.slice(0,-5));
 return {id:row.id,branch:row.branch,date:row.date,until:row.until,category:row.category,santim:row.santim,image:row.image};
 })));
 if(r.data.length<100)return rows;
 }
}
async function ledgers(){
 const rows:Ledger[]=[];
 for(let offset=0;;offset+=100){
 const r=await db().from("member_profiles").select("id,status,joined_addis_date").order("id").range(offset,offset+99);
 if(r.error)throw r.error;
 for(let i=0;i<r.data.length;i+=6)rows.push(...await Promise.all(r.data.slice(i,i+6).map(async m=>{
 const [info,payments,events]=await Promise.all([details(m.id),paymentHistory(m.id),visits(m.id)]);
 return {branch:info.branchId,status:m.status,joined:m.joined_addis_date,payments,events};
 })));
 if(r.data.length<100)return rows;
 }
}
export async function GET(req:Request){
 if((await getAuthenticatedIdentity())?.role!=="admin")return json({},403);
 const params=new URL(req.url).searchParams;
 try{
 if(params.has("receipt")){
 const id=uuid.safeParse(params.get("receipt"));
 if(!id.success)return json({},400);
 const {photo}=await read(id.data);
 if(!photo)return json({},404);
 return new Response(new Uint8Array(Buffer.from(photo,"base64")),{headers:{...headers,"Content-Type":"image/webp","X-Content-Type-Options":"nosniff"}});
 }
 const f=filter.safeParse(Object.fromEntries(params));
 if(!f.success||f.data.from>f.data.to||f.data.to>getAddisCanonicalDate())return json({},400);
 const [gym,people,proofs,costs]=await Promise.all([loadGym(),ledgers(),entries(),expenses()]);
 const branches=(gym?.branches??[]).map(({id,name,active})=>({id,name,active}));
 return json({branches,categories:[...new Set(costs.map(x=>x.category))],result:report(f.data,people,proofs,costs)});
 }catch{return json({},503)}
}
export async function POST(req:Request){
 if((await getAuthenticatedIdentity())?.role!=="admin")return json({},403);
 if(req.headers.get("x-gym-action")!=="expense")return json({},400);
 try{
 const form=await req.formData();
 const parsed=schema.safeParse(Object.fromEntries(form));
 if(!parsed.success)return json({},400);
 const row=parsed.data;
 if(row.date>getAddisCanonicalDate()||(row.until&&(row.until<row.date||Date.parse(row.until)-Date.parse(row.date)>3653*86400000)))return json({},400);
 if(!(await loadGym())?.branches.some(b=>b.active&&b.id===row.branch))return json({},400);
 const file=form.get("receipt");
 let photo="";
 if(file instanceof File&&file.size){
 if(file.size>4194304)return json({},400);
 try{
 const image=sharp(Buffer.from(await file.arrayBuffer()),{limitInputPixels:24000000});
 if(!["jpeg","png","webp"].includes((await image.metadata()).format??""))return json({},400);
 photo=(await image.rotate().resize({width:1600,height:1600,fit:"inside",withoutEnlargement:true}).webp().toBuffer()).toString("base64");
 }catch{return json({},400)}
 }
 const r=await storage().upload("expenses/"+row.id+".json",JSON.stringify({...row,image:!!photo,photo}),{contentType:"application/json",upsert:false});
 if(r.error){
 const existing=await read(row.id);
 if(Object.entries(row).some(([k,v])=>existing[k as keyof Expense]!==v)||existing.photo!==photo)return json({},409);
 }
 return json({saved:true});
 }catch{return json({},503)}
}
