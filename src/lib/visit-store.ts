import {createSupabaseAdminClient} from "./supabase/admin";
import type {Visit} from "./attendance";
const storage=()=>createSupabaseAdminClient().storage.from("gym-settings");
const file=(id:string,n:number)=>"visits/"+id+"/"+String(n).padStart(10,"0")+".json";
export async function visits(id:string){
 const out:Visit[]=[];
 for(let i=0;;i+=100){
 const list=await storage().list("visits/"+id,{offset:i,limit:100,sortBy:{column:"name",order:"asc"}});
 if(list.error)throw list.error;
 for(let start=0;start<list.data.length;start+=10){
 const batch=await Promise.all(list.data.slice(start,start+10).map(async(_,j)=>{
 const r=await storage().download(file(id,i+start+j));
 if(r.error)throw r.error;
 return JSON.parse(await r.data.text()) as Visit;
 }));
 out.push(...batch);
 }
 if(list.data.length<100)return out;
 }
}
// A single create-only slot records the decision and consumes a visit together.
export async function appendVisit(id:string,version:number,event:Visit){
 const r=await storage().upload(file(id,version),JSON.stringify(event),{upsert:false,cacheControl:"0",contentType:"application/json"});
 if(r.error){
 const existing=await storage().download(file(id,version));
 if(existing.error)throw r.error;
 return JSON.parse(await existing.data.text()) as Visit;
 }
 return event;
}
