import {cache} from "react";
import {createSupabaseAdminClient} from "@/lib/supabase/admin";
import {publicGym} from "@/lib/gym-store";
import {demoItems} from "./equipment-demo";
import {inventory,visibleItems,type Item} from "./equipment";

const file="equipment.json";
const storage=()=>createSupabaseAdminClient().storage.from("gym-settings");
export const readInventory=cache(async()=>{
 const db=storage(),list=await db.list("",{search:file});
 if(list.error)throw list.error;
 if(!list.data.some(f=>f.name===file))return [] as Item[];
 const r=await db.download(file);
 if(r.error)throw r.error;
 return inventory.parse(JSON.parse(await r.data.text()));
});
export async function writeInventory(items:Item[]){
 const body=JSON.stringify(inventory.parse(items));
 if(Buffer.byteLength(body)>490000)throw Error("Inventory too large");
 const r=await storage().upload(file,body,{contentType:"application/json",cacheControl:"0",upsert:true});
 if(r.error)throw r.error;
}
export async function catalog(){
 const gym=await publicGym();
 const demo=!gym&&(process.env.NODE_ENV==="development"||process.env.ALLOW_DEV_LAB==="1");
 if(demo)return {demo,items:visibleItems(demoItems().map(x=>({...x,published:true})),[])};
 if(!gym)return {demo:false,items:[]};
 return {demo:false,items:visibleItems(await readInventory(),gym.branches.map(b=>b.id))};
}
