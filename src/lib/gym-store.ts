import { cache } from "react";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { gymSchema, type Gym } from "@/lib/gym";

const bucket="gym-settings";
export const loadGym=cache(async ():Promise<Gym|null>=>{
 const db=createSupabaseAdminClient();
 const {data,error}=await db.from("installation_settings").select("setup_completed").eq("id",1).single();
 if(error) throw error;
 if(!data.setup_completed) return null;
 const result=await db.storage.from(bucket).download("published.json");
 if(result.error) throw result.error;
 return gymSchema.parse(JSON.parse(await result.data.text()));
});

export async function publicGym(){
 try {
  const gym=await loadGym();
  return gym && {...gym,branches:gym.branches.filter(b=>b.active)};
 } catch {return null;}
}

export async function saveGym(gym:Gym){
 const db=createSupabaseAdminClient();
 const current=await loadGym();
 if(current?.branches.some(b=>!gym.branches.some(n=>n.id===b.id))) throw Error("Missing branch");
 const rows=await db.from("branches").select("id,slug");
 if(rows.error) throw rows.error;
 const known=new Map(rows.data.map(r=>[r.id,r.slug]));
 const result=await db.from("branches").upsert(gym.branches.map(b=>({
  id:b.id,slug:known.get(b.id)??b.id,name:b.name,contact_phone:b.phone,address:b.address,is_active:b.active
 })),{onConflict:"id"});
 if(result.error) throw result.error;
 const settings=await db.from("installation_settings").update({gym_name:gym.name,accent_color:gym.color}).eq("id",1).select("id").single();
 if(settings.error) throw settings.error;
 // Only the complete validated document is served publicly.
 const upload=await db.storage.from(bucket).upload("published.json",JSON.stringify(gym),{contentType:"application/json",upsert:true,cacheControl:"0"});
 if(upload.error) throw upload.error;
 if(!current){
  const ready=await db.from("installation_settings").update({setup_completed:true}).eq("id",1).select("id").single();
  if(ready.error) throw ready.error;
 }
}
