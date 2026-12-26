import {plans} from "@/lib/plan-store";
import {z} from "zod";
import {getAuthenticatedIdentity} from "@/lib/auth/session";
import {checkRateLimit} from "@/lib/auth/rate-limit";
import {details,register,review,Issue} from "@/lib/member-store";
import {createSupabaseAdminClient} from "@/lib/supabase/admin";
const json=(v:unknown,status=200)=>Response.json(v,{status,headers:{"Cache-Control":"private,no-store"}});
export async function GET(req:Request){
 if((await getAuthenticatedIdentity())?.role!=="admin")return json({},403);
 const id=new URL(req.url).searchParams.get("id");
 try{
 if(id)return z.string().uuid().safeParse(id).success?json(await details(id)):json({},400);
 const rows=[];
 for(let i=0;;i+=500){
 const {data,error}=await createSupabaseAdminClient().from("member_profiles").select("id,full_name,member_code,phone_e164,status,identity_user_id,joined_addis_date").order("created_at",{ascending:false}).order("id").range(i,i+499);
 if(error)throw error;
 rows.push(...data);
 if(data.length<500)break;
 }
 return json({rows,choices:await plans(true)});
 }catch{return json({},503)}
}
export async function POST(req:Request){
 if(req.headers.get("x-gym-form")!=="1")return json({},403);
 const staff=new URL(req.url).searchParams.has("staff");
 if(staff&&(await getAuthenticatedIdentity())?.role!=="admin")return json({},403);
 if(!staff&&!checkRateLimit("join:"+(req.headers.get("x-forwarded-for")?.split(",")[0]??"local"),10,600000).allowed)return json({error:39},429);
 if(Number(req.headers.get("content-length"))>4400000)return json({error:36},413);
 try{
 if(req.headers.get("content-type")?.startsWith("application/json")){
 if(!staff)return json({},403);
 const v=await req.json();
 if(!z.string().uuid().safeParse(v.id).success)return json({},400);
 await review(v.id,v.action,v.verified===true,v.password);
 }else await register(await req.formData(),staff);
 return json({ok:true});
 }catch(e){const error=e instanceof Issue?e.code:39;return json({error},error===37?409:error===39?503:422)}
}
