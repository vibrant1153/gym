import {getAuthenticatedIdentity} from "@/lib/auth/session";
import {plans,savePlan} from "@/lib/plan-store";
import {planSchema} from "@/lib/plans";
import {loadGym} from "@/lib/gym-store";
const deny=(status:number)=>new Response(null,{status});
export async function GET(){
 if((await getAuthenticatedIdentity())?.role!=="admin")return deny(403);
 return Response.json(await plans(),{headers:{"Cache-Control":"private,no-store"}});
}
export async function PUT(req:Request){
 if((await getAuthenticatedIdentity())?.role!=="admin")return deny(403);
 if(!req.headers.get("content-type")?.startsWith("application/json"))return deny(415);
 const parsed=planSchema.safeParse(await req.json().catch(()=>null));
 if(!parsed.success)return deny(422);
 const p=parsed.data,gym=await loadGym();
 if(p.published&&!gym?.branches.some(b=>b.active))return deny(409);
 if(p.branches.some(id=>!gym?.branches.some(b=>b.id===id&&(!p.published||b.active))))return deny(422);
 await savePlan(p);
 return Response.json(p);
}
