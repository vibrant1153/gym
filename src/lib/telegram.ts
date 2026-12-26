import {createHash,randomBytes,timingSafeEqual} from "node:crypto";
import {z} from "zod";
import {createSupabaseAdminClient as db} from "./supabase/admin";
import {getAddisCanonicalDate} from "./ethiopia/calendar";
import {remaining} from "./plans";
import {paymentHistory} from "./payment-store";
import {entries} from "./transfer-store";
import {templates,type Language,type Kind} from "./telegram-copy";

const bucket=()=>db().storage.from("gym-settings");
const hash=(s:string)=>createHash("sha256").update(s).digest("hex");
export function matches(secret:string|undefined,input:string|null){
 return !!secret&&!!input&&timingSafeEqual(Buffer.from(hash(secret)),Buffer.from(hash(input)));
}
export const configured=()=>!!(process.env.TELEGRAM_BOT_TOKEN&&process.env.TELEGRAM_WEBHOOK_SECRET&&process.env.CRON_SECRET&&/^[A-Za-z0-9_]{5,32}$/.test(process.env.TELEGRAM_BOT_USERNAME??""));
const fields=Object.fromEntries(Object.keys(templates.en).map(k=>[k,z.string().trim().min(1).max(700)])) as Record<Kind,z.ZodString>;
export const settingsSchema=z.object({hour:z.number().int().min(0).max(23),days:z.array(z.number().int().min(1).max(90)).max(12),messages:z.object({en:z.object(fields),am:z.object(fields),om:z.object(fields)})});
type Settings=z.infer<typeof settingsSchema>;
type Link={owner:string;key:string;lang:Language;expires:number};
type Claim={chat:number;since:number};
type Notice={kind:Kind;id:string;values?:Record<string,string>};
async function list(folder:string,search?:string){
 const names:string[]=[];
 for(let offset=0;;offset+=100){
 const r=await bucket().list("telegram/"+folder,{offset,limit:100,search,sortBy:{column:"name",order:"asc"}});
 if(r.error)throw r.error;
 names.push(...r.data.map(f=>f.name));
 if(r.data.length<100)return names;
 }
}
async function get<T>(path:string):Promise<T|null>{
 const [dir,name]=path.split("/");
 if(!(await list(dir!,name)).includes(name+".json"))return null;
 const r=await bucket().download("telegram/"+path+".json");
 if(r.error)throw r.error;
 return JSON.parse(await r.data.text());
}
async function put(path:string,value:unknown,once=false){
 const r=await bucket().upload("telegram/"+path+".json",JSON.stringify(value),{contentType:"application/json",cacheControl:"0",upsert:!once});
 if(!r.error)return true;
 if(once&&await get(path))return false;
 throw r.error;
}
export async function settings():Promise<Settings>{
 return (await get<Settings>("config/current"))??{hour:9,days:[7,3,1],messages:templates};
}
export const saveSettings=(s:Settings)=>put("config/current",settingsSchema.parse(s));
const link=(owner:string)=>get<Link>("links/"+owner);
async function claim(l:Link){
 if(!l.key)return null;
 const c=await get<Claim>("claims/"+l.key);
 return c?.chat?c:null;
}
export async function status(owner:string){
 const l=await link(owner);
 return {linked:!!(l&&await claim(l)),language:l?.lang};
}
export async function invite(owner:string,lang:Language,now=Date.now()){
 const old=await link(owner);
 if(old&&await claim(old))return null;
 const token=randomBytes(24).toString("base64url"),key=hash(token);
 const l={owner,lang,key,expires:now+600000};
 await put("invites/"+key,{owner},true);
 await put("links/"+owner,l);
 return "https://t.me/"+process.env.TELEGRAM_BOT_USERNAME+"?start="+token;
}
export async function disconnect(owner:string){
 const l=await link(owner);
 if(l?.key){
 await put("links/"+owner,{...l,key:"",expires:0});
 await put("claims/"+l.key,{chat:0,since:0}).catch(()=>{});
 }
}
export async function language(owner:string,lang:Language){
 const l=await link(owner);
 if(l&&await claim(l))await put("links/"+owner,{...l,lang});
}
export async function receive(chat:number,text:string,now=Date.now()){
 if(text==="/stop"){
 for(const file of await list("links")){
 const l=await link(file.slice(0,-5));
 if(l&&(await claim(l))?.chat===chat)await disconnect(l.owner);
 }
 return true;
 }
 const token=/^\/start ([A-Za-z0-9_-]{32})$/.exec(text)?.[1];
 if(!token)return false;
 const key=hash(token),record=await get<{owner:string}>("invites/"+key);
 if(!record)return false;
 const l=await link(record.owner);
 if(!l||l.key!==key||l.expires<=now)return false;
 if(!await put("claims/"+key,{chat,since:now},true))return false;
 await deliver(l,{chat,since:now},{kind:"welcome",id:"welcome"},await settings(),now);
 return true;
}
export function expiryNotice(end:string|undefined,s:Settings,now:number):Notice|undefined{
 const date=getAddisCanonicalDate(new Date(now));
 if(!end||new Date(now+10800000).getUTCHours()<s.hour)return;
 const days=remaining(end,date);
 if(days&&!s.days.includes(days))return;
 return {id:"due-"+end+"-"+days,kind:days?"reminder":"expired",values:{date:end,days:String(days)}};
}
async function deliver(l:Link,c:Claim,n:Notice,s:Settings,now:number){
 const id=hash(l.key+"|"+n.id);
 const state=await get<{attempt:number;next:number;done:boolean}>("sent/"+id);
 if(state&&(state.done||state.next>now||state.attempt>=6))return;
 const attempt=(state?.attempt??0)+1;
 const lock="attempts/"+id+"-"+attempt;
 if(!await put(lock,{at:now},true)){
 const prev=await get<{at:number}>(lock);
 if(!prev||prev.at+300000>=now||!await put(lock+"-"+Math.floor(now/300000),{at:now},true))return;
 const latest=await get<typeof state>("sent/"+id);
 if(latest?.done||(latest?.attempt??0)>=attempt)return;
 }
 if((await link(l.owner))?.key!==l.key||!(await claim(l)))return;
 const text=s.messages[l.lang][n.kind].replace(/\{(plan|date|days|code)\}/g,(_,k)=>n.values?.[k]??"");
 let done=false;
 try{
 const r=await fetch("https://api.telegram.org/bot"+process.env.TELEGRAM_BOT_TOKEN+"/sendMessage",{method:"POST",redirect:"error",headers:{"Content-Type":"application/json"},body:JSON.stringify({chat_id:c.chat,text}),signal:AbortSignal.timeout(7000)});
 done=r.ok&&(await r.json()).ok===true;
 }catch{/* The next scheduled run retries current notices only. */}
 await put("sent/"+id,{attempt,done,next:now+60000*2**(attempt-1)});
 return done;
}
export async function runJobs(now=Date.now()){
 const s=await settings();
 let delivered=0,failed=0;
 const files=await list("links");
 if(!files.length)return {delivered,failed};
 const proofs=await entries();
 const replaced=new Set(proofs.filter(p=>p.previous).map(p=>p.member+":"+p.previous));
 for(const file of files){
 const l=await link(file.slice(0,-5));
 if(!l)continue;
 const c=await claim(l);
 if(!c)continue;
 const notices:Notice[]=[{kind:"welcome",id:"welcome"}];
 if(l.owner==="admin"){
 for(let i=0;;i+=100){
 const rows=await db().from("member_profiles").select("id,member_code,created_at").eq("status","pending").gte("created_at",new Date(c.since).toISOString()).order("id").range(i,i+99);
 if(rows.error)throw rows.error;
 for(const m of rows.data)notices.push({id:"application-"+m.id,kind:"application",values:{code:m.member_code}});
 if(rows.data.length<100)break;
 }
 for(const p of proofs)if(!p.decision&&Date.parse(p.submitted)>=c.since)notices.push({id:"proof-"+p.id,kind:"proof",values:{code:p.code}});
 }else{
 const m=await db().from("member_profiles").select("status,updated_at").eq("id",l.owner).maybeSingle();
 if(m.error)throw m.error;
 if(!m.data)continue;
 const state=m.data.status;
 if(["approved","rejected"].includes(state)&&Date.parse(m.data.updated_at)>=c.since)notices.push({id:"application-"+state,kind:state==="approved"?"approval":"rejection"});
 if(["approved","active","pending"].includes(state)){
 for(const p of proofs)if(p.member===l.owner&&p.decision&&Date.parse(p.decision.at)>=c.since&&(p.receipt||(!p.decision.approve&&!replaced.has(p.member+":"+p.id))))notices.push({id:"decision-"+p.id,kind:p.receipt?"accepted":"declined"});
 }
 if(["approved","active"].includes(state)){
 const payments=await paymentHistory(l.owner);
 payments.forEach((p,i)=>{if(Date.parse(p.instant)>=c.since)notices.push({id:"paid-"+p.number,kind:i?"renewal":"activation",values:{plan:p.pass.terms.name}})});
 const end=payments.map(p=>p.pass.end??"").sort().at(-1);
 const due=expiryNotice(end,s,now);
 if(due)notices.push(due);
 }
 }
 for(const n of notices){
 const ok=await deliver(l,c,n,s,now);
 if(ok)delivered++;else if(ok===false)failed++;
 }
 }
 return {delivered,failed};
}
