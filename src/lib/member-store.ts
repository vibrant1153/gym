import sharp from "sharp";
import {createSupabaseAdminClient as db} from "./supabase/admin";
import {canLink,registration,password,type Details,type Member} from "./members";
import {getAddisCanonicalDate} from "./ethiopia/calendar";
import {plans} from "./plan-store";
import {detectSafeImageExtension} from "./media/gallery";
const key=(id:string)=>"member-"+id+".json";
const bucket=()=>db().storage.from("gym-settings");
export class Issue extends Error{constructor(public code:number){super("Registration failed")}}
export async function details(id:string):Promise<Details>{
 const f=await bucket().download(key(id));
 if(f.error)throw f.error;
 return JSON.parse(await f.data.text());
}
export async function ownMember(uid:string){
 const {data,error}=await db().from("member_profiles").select("*").eq("identity_user_id",uid).maybeSingle();
 if(error)throw error;
 return data as Member|null;
}
async function account(phone:string,secret:string){
 const client=db();
 if(!password.safeParse(secret).success)throw new Issue(48);
 const {data,error}=await client.auth.admin.createUser({email:crypto.randomUUID()+"@login.invalid",email_confirm:true,password:secret});
 if(error)throw error;
 const id=data.user.id;
 const result=await client.from("app_identities").insert({user_id:id,role:"customer",phone_e164:phone,is_active:true});
 if(result.error){await client.auth.admin.deleteUser(id);throw new Issue(result.error.code==="23505"?37:39)}
 return id;
}
export async function register(form:FormData,staff:boolean){
 const parsed=registration.safeParse(Object.fromEntries(form)),file=form.get("photo");
 if(!parsed.success||!(file instanceof File)||!file.size||file.size>4194304)throw new Issue(36);
 const x=parsed.data,secret=String(form.get("password")??"");
 if(!staff&&!password.safeParse(secret).success)throw new Issue(48);
 const {branches,items}=await plans(true);
 const b=branches.find(i=>i.id===x.branch),p=items.find(i=>i.id===x.plan&&(!i.branches.length||i.branches.includes(x.branch)));
 if(!b||!p)throw new Issue(38);
 const bytes=new Uint8Array(await file.arrayBuffer());
 if(!detectSafeImageExtension(bytes))throw new Issue(36);
 const image=await sharp(bytes,{limitInputPixels:24000000}).rotate().resize(480,600,{fit:"inside",withoutEnlargement:true}).webp({quality:80}).toBuffer().catch(()=>null);
 if(!image)throw new Issue(36);
 const client=db(),date=getAddisCanonicalDate(),id=crypto.randomUUID();
 const existing=await client.from("app_identities").select("user_id").eq("phone_e164",x.phone).maybeSingle();
 if(existing.error)throw existing.error;
 if(existing.data)throw new Issue(37);
 const member={id,member_code:"M-"+id.slice(0,8).toUpperCase(),phone_e164:x.phone,full_name:x.name,status:staff?"approved":"pending",joined_addis_date:date};
 const created=await client.from("member_profiles").insert(member);
 if(created.error)throw new Issue(created.error.code==="23505"?37:39);
 let uploaded=false,uid:string|undefined;
 try{
 const info:Details={photo:"data:image/webp;base64,"+image.toString("base64"),plan:p.name,planId:p.id,branch:b.name,branchId:b.id,address:x.address,gender:x.gender,emergency:x.emergency,birth:x.birth};
 const result=await bucket().upload(key(id),JSON.stringify(info),{contentType:"application/json",cacheControl:"0"});
 if(result.error)throw result.error;
 uploaded=true;
 await client.from("member_branches").insert({member_id:id,branch_id:b.id,is_home_branch:true,assigned_addis_date:date}).throwOnError();
 if(!staff){
 uid=await account(x.phone,secret);
 await client.from("member_profiles").update({identity_user_id:uid}).eq("id",id).is("identity_user_id",null).select("id").single().throwOnError();
 }
 }catch(e){
 if(uid)await client.auth.admin.deleteUser(uid);
 if(uploaded)await bucket().remove([key(id)]);
 await client.from("member_profiles").delete().eq("id",id);
 throw e;
 }
}
export async function review(id:string,action:string,verified:boolean,secret:string){
 const client=db();
 if(action==="approve"||action==="reject"){
 const r=await client.from("member_profiles").update({status:action==="approve"?"approved":"rejected"}).eq("id",id).eq("status","pending").not("identity_user_id","is",null).select("id").single();
 if(r.error)throw new Issue(39);
 return;
 }
 if(action!=="link"||!verified)throw new Issue(36);
 const {data}=await client.from("member_profiles").select("*").eq("id",id).single();
 if(!data||!canLink(data))throw new Issue(36);
 await details(id);
 const uid=await account(data.phone_e164,secret);
 const r=await client.from("member_profiles").update({identity_user_id:uid}).eq("id",id).eq("status","approved").is("identity_user_id",null).select("id").single();
 if(r.error){await client.auth.admin.deleteUser(uid);throw new Issue(39)}
}
