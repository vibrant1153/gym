import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
const client = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
const {data: rows,error} = await client.from("app_identities").select("user_id,phone_e164");
if(error) throw Error(error.code);
for(const row of rows){
 const {data:{user},error} = await client.auth.admin.getUserById(row.user_id);
 if(error || !user || user.phone?.replace(/^\+/,"") !== row.phone_e164.slice(1)) throw Error("Identity mismatch");
 if(user.email) {console.log("Existing login preserved");continue;}
 const email = randomUUID()+"@login.invalid";
 const result=await client.auth.admin.updateUserById(user.id,{email,email_confirm:true});
 if(result.error || result.data.user?.email!==email) throw Error(result.error?.code || "Alias update failed");
 console.log("Added internal login to existing identity");
}