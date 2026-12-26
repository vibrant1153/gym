import {z} from "zod";
import {getAuthenticatedIdentity} from "@/lib/auth/session";
import {createSupabaseAdminClient} from "@/lib/supabase/admin";
import {ownMember} from "@/lib/member-store";
import {languages} from "@/lib/telegram-copy";
import * as bot from "@/lib/telegram";

const json=(v:unknown={},status=200)=>Response.json(v,{status,headers:{"Cache-Control":"private,no-store"}});
export async function GET(req:Request){
 const user=await getAuthenticatedIdentity();
 if(!user)return json({},403);
 const id=new URL(req.url).searchParams.get("member");
 let owner:string|undefined;
 try{
 if(id!==null){
 if(user.role!=="admin"||!z.string().uuid().safeParse(id).success)return json({},403);
 const {data}=await createSupabaseAdminClient().from("member_profiles").select("identity_user_id,status").eq("id",id).maybeSingle();
 if(!data||data.identity_user_id||!["approved","active"].includes(data.status))return json({},403);
 owner=id;
 }else owner=user.role==="admin"?"admin":user.role==="customer"?(await ownMember(user.userId))?.id:undefined;
 if(!owner)return json({},403);
 const ready=bot.configured();
 if(req.method==="GET")return json({ready,...(await bot.status(owner)),settings:owner==="admin"?await bot.settings():undefined});
 if(!req.headers.get("content-type")?.startsWith("application/json"))return json({},415);
 const body=await req.json().catch(()=>null);
 if(body?.action==="save"&&owner==="admin"){
 const parsed=bot.settingsSchema.safeParse(body.settings);
 if(!parsed.success)return json({},400);
 await bot.saveSettings(parsed.data);
 return json();
 }
 if(body?.action==="unlink"){await bot.disconnect(owner);return json()}
 const lang=z.enum(languages).safeParse(body?.lang);
 if(!lang.success)return json({},400);
 if(body.action==="language"){await bot.language(owner,lang.data);return json()}
 if(ready&&body.action==="invite"&&body.consent===true){
 const url=await bot.invite(owner,lang.data);
 return url?json({url}):json({},409);
 }
 return json({},400);
 }catch{return json({},503)}
}
export const POST=GET;
