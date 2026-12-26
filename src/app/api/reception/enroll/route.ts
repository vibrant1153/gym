import {z} from "zod";
import sharp from "sharp";
import {getAuthenticatedIdentity} from "@/lib/auth/session";
import {latest} from "@/lib/cards";
import {loadGym} from "@/lib/gym-store";
import {createSupabaseAdminClient} from "@/lib/supabase/admin";
import {paymentHistory} from "@/lib/payment-store";
import {visits} from "@/lib/visit-store";
import {assess,adjusted} from "@/lib/attendance";
import {details} from "@/lib/member-store";
import {fingerprint,sign,cutoff} from "@/lib/offline";
const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"private,no-store"}});
export async function POST(req:Request){
 const user=await getAuthenticatedIdentity();
 if(user?.role!=="admin")return reply({},403);
 if(!req.headers.get("content-type")?.startsWith("application/json"))return reply({},415);
 const input=z.object({device:z.string().uuid(),branch:z.string().uuid()}).safeParse(await req.json().catch(()=>null));
 if(!input.success)return reply({},400);
 try{
 const {branch,device}=input.data;
 const b=(await loadGym())?.branches.find(x=>x.active&&x.id===branch);
 if(!b)return reply({},403);
 const issued=Date.now(),items:Record<string,unknown>[]=[],db=createSupabaseAdminClient();
 let until=issued+14400000;
 for(let offset=0;;offset+=100){
 const rows=await db.from("member_profiles").select("id,full_name,status").in("status",["approved","active"]).order("id").range(offset,offset+99);
 if(rows.error)throw rows.error;
 for(let i=0;i<rows.data.length;i+=5){
 await Promise.all(rows.data.slice(i,i+5).map(async m=>{
 if(!["approved","active"].includes(m.status))return;
 const {token}=await latest(m.id);
 if(!token)return;
 const [paid,history]=await Promise.all([paymentHistory(m.id),visits(m.id)]);
 const result=assess(paid,history,m.status,branch,new Date(issued));
 if(!result.allowed)return;
 const pass=adjusted(paid,history).find(x=>x.number===result.receipt)!.pass;
 const expiry=cutoff(issued,pass);
 const g={operator:user.userId,branch,device,hash:fingerprint(token),base:history.length,issued,until:expiry,receipt:result.receipt};
 const photo=await sharp(Buffer.from((await details(m.id)).photo.split(",")[1]!,"base64")).resize(144,168,{fit:"inside"}).webp({quality:62}).toBuffer();
 const max=Math.min(pass.visits??Infinity,pass.terms.daily===null?Infinity:pass.terms.daily-result.today);
 items.push({name:m.full_name,photo:photo.toString("base64"),grant:g,signature:sign(g),left:Number.isFinite(max)?max:null,days:result.days});
 until=Math.min(issued+14400000,Date.parse(new Date(issued+10800000).toISOString().slice(0,10)+"T00:00:00+03:00")+86400000);
 }));
 }
 if(rows.data.length<100)break;
 }
 return reply({branch:b.name,issued,until,device,items});
 }catch{return reply({},503)}
}
