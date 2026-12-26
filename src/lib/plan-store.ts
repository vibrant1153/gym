import {createSupabaseAdminClient} from "./supabase/admin";
import {loadGym} from "./gym-store";
import {planSchema,type Plan} from "./plans";

const storage=()=>createSupabaseAdminClient().storage.from("gym-settings");
export async function plans(publicOnly=false){
 const gym=await loadGym();
 const branches=(gym?.branches??[]).filter(b=>b.active).map(({id,name})=>({id,name}));
 const db=storage();
 const {data,error}=await db.list("",{search:"plan-",limit:1000});
 if(error)throw error;
 const items=await Promise.all(data.filter(f=>/^plan-[a-f0-9-]{36}\.json$/.test(f.name)).map(async f=>{
  const file=await db.download(f.name);
  if(file.error)throw file.error;
  return planSchema.parse(JSON.parse(await file.data.text()));
 }));
 const visible=items.flatMap(p=>{
  if(!publicOnly)return [p];
  const allowed=p.branches.filter(id=>branches.some(b=>b.id===id));
  return p.published&&gym&&branches.length&&(!p.branches.length||allowed.length)?[{...p,branches:allowed}]:[];
 });
 return {branches,items:visible.sort((a,b)=>a.santim-b.santim)};
}
export async function savePlan(plan:Plan){
 const {error}=await storage().upload("plan-"+plan.id+".json",JSON.stringify(plan),{upsert:true,contentType:"application/json",cacheControl:"0"});
 if(error)throw error;
}
