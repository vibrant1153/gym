import {z} from "zod";
import {getAuthenticatedIdentity} from "@/lib/auth/session";
import {ownMember} from "@/lib/member-store";
import {plans} from "@/lib/plan-store";
import {Conflict} from "@/lib/payments";
import {pendingCount,entries,accounts,preview,submit,decide,saveAccount,Invalid} from "@/lib/transfer-store";

const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"private,no-store"}});
const key=z.string().regex(/^[a-f0-9]{64}-\d{1,8}$/);
async function handle(req:Request){
 const user=await getAuthenticatedIdentity();
 if(!user)return reply({},403);
 const admin=user.role==="admin",member=admin?null:await ownMember(user.userId);
 if(!admin&&(!member||!["pending","approved","active"].includes(member.status)))return reply({},403);
 if(req.method==="GET"){
 const q=new URL(req.url).searchParams;
 if(q.has("preview"))return reply(await preview(key.parse(q.get("preview")),member?.id));
 if(admin&&q.has("count"))return reply(await pendingCount());
 const rows=await entries(member?.id);
 if(q.has("count"))return reply(rows.filter(p=>!p.receipt&&p.decision?.approve!==false).length);
 return reply({rows:rows.map(p=>({id:p.id,name:p.name,code:p.code,terms:p.terms,branch:p.branch,location:p.location,number:p.number,reference:p.reference,provider:p.provider,submitted:p.submitted,previous:p.previous,receipt:p.receipt,decision:p.decision&&{...p.decision,operator:admin?p.decision.operator:undefined}})),accounts:await accounts(admin),choices:admin?undefined:await plans(true)});
 }
 if(req.headers.get("x-gym-form")!=="1")return reply({},403);
 if(Number(req.headers.get("content-length"))>4400000)return reply({},413);
 if(req.headers.get("content-type")?.startsWith("application/json")){
 if(!admin)return reply({},403);
 const x=z.object({id:key,approve:z.boolean(),verified:z.boolean(),reason:z.string().max(300)}).parse(await req.json());
 await decide(x.id,user.userId,x.approve,x.reason,x.verified);
 }else{
 const form=await req.formData();
 if(admin&&form.get("action")==="account")await saveAccount(form);
 else if(member&&form.get("action")==="submit")await submit(form,member);
 else return reply({},403);
 }
 return reply({ok:true});
}
async function route(req:Request){
 try{return await handle(req)}catch(e){return reply({},e instanceof Conflict?409:e instanceof Invalid||e instanceof z.ZodError?422:503)}
}
export {route as GET,route as POST};
