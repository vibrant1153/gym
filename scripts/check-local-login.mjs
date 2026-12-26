import {createClient} from "@supabase/supabase-js";
import {randomUUID, randomInt} from "node:crypto";
import assert from "node:assert/strict";
const origin="http://localhost:3000";
assert((await (await fetch(origin+"/login")).text()).includes("login-studio"));
const db=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY);
const phone="+251900"+randomInt(100000,999999);
const password=randomUUID()+"T8";
const created=await db.auth.admin.createUser({email:randomUUID()+"@login.invalid",email_confirm:true,phone,phone_confirm:true,password});
assert(!created.error);
const id=created.data.user.id;
try{
 await db.from("app_identities").insert({user_id:id,role:"customer",phone_e164:phone,is_active:true}).throwOnError();
 for(const input of ["0"+phone.slice(4),phone]){
 const res=await fetch(origin+"/api/auth/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({phone:input,password})});
 assert.equal(res.status,200);
 assert.equal((await res.json()).redirectTo,"/portal");
 const cookie=res.headers.getSetCookie().map(v=>v.split(";")[0]).join("; ");
 const denied=await fetch(origin+"/api/admin/settings",{method:"POST",headers:{cookie}});
 assert.equal(denied.status,403);
 console.log("Login and customer restriction passed");
 }
}finally{
 await db.from("app_identities").delete().eq("user_id",id).throwOnError();
 assert(!(await db.auth.admin.deleteUser(id)).error);
 console.log("Temporary customer removed");
}
