import {getAuthenticatedIdentity} from "@/lib/auth/session";
import {createSupabaseAdminClient} from "@/lib/supabase/admin";
import {getAddisCanonicalDate} from "@/lib/ethiopia/calendar";
import {paymentHistory} from "@/lib/payment-store";
import {visits} from "@/lib/visit-store";
import {activity} from "@/lib/operations";

export async function GET(){
 const headers={"Cache-Control":"private, no-store"};
 if((await getAuthenticatedIdentity())?.role!=="admin")return new Response(null,{status:403,headers});
 try{
  const today=getAddisCanonicalDate(),rows=[];
  const db=createSupabaseAdminClient();
  for(let offset=0;;offset+=100){
   const {data,error}=await db.from("member_profiles").select("id,full_name,member_code,status").order("id").range(offset,offset+99);
   if(error)throw error;
   for(let i=0;i<data.length;i+=6){
    rows.push(...await Promise.all(data.slice(i,i+6).map(async m=>{
     const [payments,events]=await Promise.all([paymentHistory(m.id),visits(m.id)]);
     return activity(m,payments,events,today);
    })));
   }
   if(data.length<100)break;
  }
  return Response.json({today,rows},{headers});
 }catch{return new Response(null,{status:503,headers})}
}
