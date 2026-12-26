import {z} from "zod";
import {card,resolveCard} from "@/lib/cards";
import {getAuthenticatedIdentity} from "@/lib/auth/session";
import {createSupabaseAdminClient} from "@/lib/supabase/admin";
import {details} from "@/lib/member-store";
const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"private,no-store"}});
export async function POST(req:Request){
 const user=await getAuthenticatedIdentity();
 if(!user)return reply({},403);
 if(!req.headers.get("content-type")?.startsWith("application/json"))return reply({},415);
 const parsed=z.object({action:z.enum(["get","resolve","replace","revoke"]),id:z.string().uuid().optional(),token:z.string().max(60).optional(),version:z.number().int().optional()}).safeParse(await req.json().catch(()=>null));
 if(!parsed.success)return reply({},400);
 const {action,id,version,token}=parsed.data;
 if(user.role!=="admin"&&action!=="get")return reply({},403);
 try{
 const member=action==="resolve"?await resolveCard(token??""):id;
 if(!member)return reply({},404);
 const result=await createSupabaseAdminClient().from("member_profiles").select("id,member_code,full_name,identity_user_id,status").eq("id",member).single();
 const m=result.data;
 if(!m||user.role!=="admin"&&m.identity_user_id!==user.userId)return reply({},403);
 if(action==="resolve")return reply({id:m.id,name:m.full_name,code:m.member_code,status:m.status});
 if(action!=="revoke"&&!["approved","active"].includes(m.status))return reply({},403);
 const current=await card(member,action,version);
 if(!current)return reply({},409);
 return reply({...current,id:m.id,name:m.full_name,code:m.member_code,photo:(await details(m.id)).photo});
 }catch{return reply({},503)}
}
