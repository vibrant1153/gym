import {createSupabaseAdminClient} from "./supabase/admin";
import {Conflict} from "./payments";
const storage=()=>createSupabaseAdminClient().storage.from("gym-settings");
export async function names(folder:string){
 const out:string[]=[];
 for(let offset=0;;offset+=100){
 const r=await storage().list(folder,{limit:100,offset,sortBy:{column:"name",order:"asc"}});
 if(r.error)throw r.error;
 for(const f of r.data)out.push(f.name.replace(/\.json$/,""));
 if(r.data.length<100)return out;
 }
}
export async function read<T>(folder:string,id:string):Promise<T>{
 const r=await storage().download(folder+"/"+id+".json");
 if(r.error)throw r.error;
 return JSON.parse(await r.data.text());
}
export async function put(folder:string,id:string,value:unknown,upsert=false){
 const r=await storage().upload(folder+"/"+id+".json",JSON.stringify(value),{upsert,contentType:"application/json",cacheControl:"0"});
 if(r.error){
 if((await names(folder)).includes(id))throw new Conflict();
 throw r.error;
 }
}
