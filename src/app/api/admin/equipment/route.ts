import {getAuthenticatedIdentity} from "@/lib/auth/session";
import {loadGym} from "@/lib/gym-store";
import {itemSchema} from "@/lib/equipment";
import {readInventory,writeInventory} from "@/lib/equipment-store";
const headers={"Cache-Control":"private,no-store"};
export async function GET(){
 if((await getAuthenticatedIdentity())?.role!=="admin")return new Response(null,{status:403});
 const gym=await loadGym();
 return Response.json({items:await readInventory(),branches:gym?.branches.map(({id,name,active})=>({id,name,active}))??[]},{headers});
}
export async function PUT(req:Request){
 if((await getAuthenticatedIdentity())?.role!=="admin")return new Response(null,{status:403});
 if(!req.headers.get("content-type")?.startsWith("application/json")||Number(req.headers.get("content-length"))>50000)return new Response(null,{status:400});
 const parsed=itemSchema.safeParse(await req.json().catch(()=>null));
 if(!parsed.success)return new Response(null,{status:422});
 const item=parsed.data;
 if(item.archived)item.published=false;
 const gym=await loadGym();
 if(item.published&&!gym)return new Response(null,{status:409});
 if(item.branch&&!gym?.branches.some(b=>b.id===item.branch&&(!item.published||b.active)))return new Response(null,{status:422});
 const items=await readInventory();
 const updated=items.some(i=>i.slug===item.slug)?items.map(i=>i.slug===item.slug?item:i):[item,...items];
 await writeInventory(updated);
 return Response.json(updated,{headers});
}
