import {adjusted} from "@/lib/attendance";
import {visits} from "@/lib/visit-store";
import {z} from "zod";
import {getAuthenticatedIdentity} from "@/lib/auth/session";
import {cashInput,Conflict} from "@/lib/payments";
import {paymentHistory,recordCash} from "@/lib/payment-store";
import {ownMember} from "@/lib/member-store";
const reply=(body:unknown,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"private,no-store"}});
export async function GET(req:Request){
 const user=await getAuthenticatedIdentity();
 if(!user)return reply({},403);
 const id=new URL(req.url).searchParams.get("member");
 if(!z.string().uuid().safeParse(id).success||!id)return reply({},400);
 try{
 if(user.role!=="admin"){
 const m=await ownMember(user.userId);
 if(!m||m.id!==id||!["approved","active"].includes(m.status))return reply({},403);
 }
 return reply(adjusted(await paymentHistory(id),await visits(id)));
 }catch{return reply({},503)}
}
export async function POST(req:Request){
 const user=await getAuthenticatedIdentity();
 if(user?.role!=="admin")return reply({},403);
 if(!req.headers.get("content-type")?.startsWith("application/json"))return reply({},415);
 const parsed=cashInput.safeParse(await req.json().catch(()=>null));
 if(!parsed.success)return reply({},422);
 try{return reply(await recordCash(parsed.data,user.userId))}
 catch(e){return reply({},e instanceof Conflict?409:503)}
}
