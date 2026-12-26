import {event,valid} from "@/lib/offline";
import {z} from "zod";
import {getAuthenticatedIdentity} from "@/lib/auth/session";
import {resolveCard} from "@/lib/cards";
import {createSupabaseAdminClient} from "@/lib/supabase/admin";
import {loadGym} from "@/lib/gym-store";
import {details} from "@/lib/member-store";
import {assess} from "@/lib/attendance";
import {visits,appendVisit} from "@/lib/visit-store";
import {paymentHistory} from "@/lib/payment-store";
import {getAddisCanonicalDate} from "@/lib/ethiopia/calendar";
import {entries} from "@/lib/transfer-store";
const reply=(body:unknown,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"private,no-store"}});
export async function POST(req:Request){
 const user=await getAuthenticatedIdentity();
 if(user?.role!=="admin")return reply({},403);
 if(!req.headers.get("content-type")?.startsWith("application/json"))return reply({},415);
 const parsed=z.object({offline:event.optional(),branch:z.string().uuid(),token:z.string().max(80),action:z.enum(["scan","confirm","deny"]),request:z.string().uuid(),version:z.number().int().nonnegative().optional()}).safeParse(await req.json().catch(()=>null));
 if(!parsed.success)return reply({},400);
 try{
 const {branch,token,request,version,action,offline}=parsed.data;
 if(offline&&(action!=="confirm"||!valid(offline,user.userId,branch,token,Date.now())))return reply({},409);
 const [id,gym]=await Promise.all([resolveCard(token),loadGym()]);
 const location=gym?.branches.find(b=>b.active&&b.id===branch);
 if(!id||!location)return reply({},404);
 const [events,paid,profile,info,proofs]=await Promise.all([visits(id),paymentHistory(id),createSupabaseAdminClient().from("member_profiles").select("status,full_name,member_code").eq("id",id).single(),details(id),entries(id)]);
 if(profile.error)throw profile.error;
 const m=profile.data;
 const now=new Date(offline?.at??Date.now()),check=assess(paid,events,m.status,branch,now);
 if(action!=="scan"){
 const accepted=action==="confirm";
 const prior=events.find(e=>e.request===request);
 if(prior)return reply({},prior.accepted===accepted&&prior.branch===branch?200:409);
 if(offline&&(offline.grant.receipt!==check.receipt||offline.grant.base>events.length||!assess(paid,events,m.status,branch).allowed))return reply({},409);
 if(version!==events.length||accepted&&!check.allowed||await resolveCard(token)!==id)return reply({},409);
 const saved=await appendVisit(id,version,{...(offline?{device:offline.grant.device,offline:true}:{}),branch,request,accepted,operator:user.userId,location:location.name,instant:now.toISOString(),date:getAddisCanonicalDate(now),receipt:accepted?check.receipt:""});
 return reply({},saved.request===request&&saved.accepted===accepted&&saved.branch===branch?200:409);
 }
 return reply({...check,id,photo:info.photo,name:m.full_name,code:m.member_code,plan:check.plan??info.plan,pending:proofs.some(p=>!p.receipt&&p.decision?.approve!==false)});
 }catch{return reply({},503)}
}
