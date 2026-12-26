import {createHash} from "node:crypto";
import {z} from "zod";
import {getAuthenticatedIdentity} from "@/lib/auth/session";
import {checkRateLimit} from "@/lib/auth/rate-limit";
import {createSupabaseAdminClient} from "@/lib/supabase/admin";
import {ownMember,details} from "@/lib/member-store";
import {names,read,put} from "@/lib/private-json";
import {Conflict} from "@/lib/payments";
import type {Ticket} from "@/lib/feedback";

const json=(v:unknown={},status=200)=>Response.json(v,{status,headers:{"Cache-Control":"private,no-store"}});
const submission=z.object({request:z.string().uuid(),member:z.string().uuid().optional(),kind:z.enum(["feedback","complaint"]),scope:z.enum(["gym","branch"]),message:z.string().trim().min(1).max(1500)}).strict();
const mark=z.object({id:z.string().regex(/^[a-f0-9]{64}$/),action:z.enum(["read","resolved"])}).strict();
export async function GET(){
 if((await getAuthenticatedIdentity())?.role!=="admin")return json({},403);
 try{
 const [ids,seen,closed]=await Promise.all(["feedback","feedback-read","feedback-resolved"].map(names));
 const rows:Ticket[]=[];
 for(let i=0;i<ids!.length;i+=10){
 rows.push(...await Promise.all(ids!.slice(i,i+10).map(async id=>{
 const item=await read<Omit<Ticket,"status">>("feedback",id);
 const status:Ticket["status"]=closed!.includes(id)?"resolved":seen!.includes(id)?"read":"unread";
 return {...item,status};
 })));
 }
 return json(rows.sort((a,b)=>b.at.localeCompare(a.at)));
 }catch{return json({},503)}
}
export async function POST(req:Request){
 const user=await getAuthenticatedIdentity();
 if(!user)return json({},403);
 if(req.headers.get("x-gym-action")!=="feedback"||!req.headers.get("content-type")?.startsWith("application/json"))return json({},400);
 const body=await req.json().catch(()=>null);
 const at=new Date().toISOString();
 try{
 if(body?.action){
 if(user.role!=="admin")return json({},403);
 const m=mark.safeParse(body);
 if(!m.success)return json({},400);
 if(!(await names("feedback")).includes(m.data.id))return json({},404);
 try{await put("feedback-"+m.data.action,m.data.id,{at,by:user.userId})}catch(e){if(!(e instanceof Conflict))throw e}
 return json();
 }
 const parsed=submission.safeParse(body);
 if(!parsed.success)return json({},400);
 const {request,kind,message,scope,member}=parsed.data;
 const assisted=user.role==="admin";
 if(assisted!==!!member)return json({},403);
 if(!checkRateLimit("feedback:"+user.userId,assisted?60:8,60000).allowed)return json({},429);
 const m=member?(await createSupabaseAdminClient().from("member_profiles").select("id,member_code,full_name,status,identity_user_id").eq("id",member).maybeSingle()).data:await ownMember(user.userId);
 if(!m||(assisted&&m.identity_user_id)||!["pending","approved","active","suspended"].includes(m.status))return json({},403);
 const info=scope==="branch"?await details(m.id):null;
 const id=createHash("sha256").update(m.id+":"+request).digest("hex");
 const item={id,member:m.id,name:m.full_name,code:m.member_code,kind,message,at,assisted,branch:info?.branch??"",branchId:info?.branchId??""};
 try{await put("feedback",id,item)}catch(e){
 if(!(e instanceof Conflict))throw e;
 const old=await read<Ticket>("feedback",id);
 if(old.message!==message||old.kind!==kind||old.branchId!==item.branchId)return json({},409);
 }
 return json({saved:true});
 }catch{return json({},503)}
}
