import {createSupabaseAdminClient} from "./supabase/admin";
const storage=()=>createSupabaseAdminClient().storage.from("gym-settings");
import {createHash} from "node:crypto";
import sharp from "sharp";
import {z} from "zod";
import {names,read,put} from "./private-json";
import {detectSafeImageExtension} from "./media/gallery";
import {Conflict} from "./payments";
import {commit} from "./payment-store";
import {plans} from "./plan-store";
import type {Account,Proof,Entry,Decision} from "./transfers";
import type {Member} from "./members";


export class Invalid extends Error{}
const norm=(v:string)=>v.normalize("NFKC").replace(/\s/g,"").toUpperCase();
export function referenceKey(provider:string,number:string,ref:string){
 const n=norm(number).replace(/-/g,"");
 const account=norm(provider)==="TELEBIRR"?n.replace(/^(?:\+?251|0)([79]\d{8})$/,"$1"):n;
 return createHash("sha256").update(JSON.stringify([norm(provider),account,norm(ref)])).digest("hex");
}
export async function imageData(file:FormDataEntryValue|null,size=1500){
 if(!(file instanceof File)||!file.size||file.size>4194304)throw new Invalid();
 const bytes=new Uint8Array(await file.arrayBuffer()),ext=detectSafeImageExtension(bytes);
 if(!ext||file.type!==(ext==="jpg"?"image/jpeg":"image/"+ext)||!(ext==="jpg"?/\.jpe?g$/i:new RegExp("\\."+ext+"$","i")).test(file.name))throw new Invalid();
 const img=await sharp(bytes,{limitInputPixels:20000000,failOn:"warning"}).rotate().resize(size,size,{fit:"inside",withoutEnlargement:true}).webp({quality:88}).toBuffer().catch(()=>null);
 if(!img)throw new Invalid();
 return "data:image/webp;base64,"+img.toString("base64");
}
export async function accounts(admin:boolean){
 const rows=await Promise.all((await names("accounts")).map(id=>read<Account>("accounts",id)));
 return rows.filter(a=>admin||a.enabled);
}
const text=z.string().trim().min(1).max(90);
export async function saveAccount(f:FormData){
 const x=z.object({provider:text,holder:text,number:text,instructions:z.string().trim().max(400),id:z.union([z.literal(""),z.string().uuid()])}).parse(Object.fromEntries(f));
 const old=x.id?await read<Account>("accounts",x.id):null;
 const logo=f.get("logo"),qr=f.get("qr");
 const a:Account={...x,revision:crypto.randomUUID(),id:x.id||crypto.randomUUID(),enabled:f.has("enabled"),
 logo:logo instanceof File&&logo.size?await imageData(logo,180):old?.logo??"",
 qr:qr instanceof File&&qr.size?await imageData(qr,700):f.has("remove")?"":old?.qr??""};
 if(Buffer.byteLength(JSON.stringify(a))>499000)throw new Invalid();
 await put("accounts",a.id,a,!!old);
}
export async function pendingCount(){
 const [ids,reviewed,paid]=await Promise.all([names("submissions"),names("reviews"),names("credits")]);
 const rows=await Promise.all(ids.map(async id=>({id,p:await read<Proof>("submissions",id)})));
 const superseded=new Set(rows.map(r=>r.p.previous).filter(Boolean));
 let n=0;
 for(const {id} of rows){
  if(superseded.has(id)&&!reviewed.includes(id))continue;
  if(!paid.includes(id)&&(!reviewed.includes(id)||(await read<Decision>("reviews",id)).approve))n++;
 }
 return n;
}
export async function entries(member?:string){
 const [ids,decided,paid]=await Promise.all(["submissions","reviews","credits"].map(names));
 const loaded=await Promise.all(ids!.map(async id=>await read<Proof>("submissions",id)));
 const superseded=new Set(loaded.map(p=>p.previous).filter(Boolean));
 const out:Entry[]=[];
 for(const p of loaded){
  if(superseded.has(p.id)&&!decided!.includes(p.id))continue;
  if(member&&p.member!==member)continue;
  out.push({...p,decision:decided!.includes(p.id)?await read<Decision>("reviews",p.id):undefined,receipt:paid!.includes(p.id)?await read<string>("credits",p.id):undefined});
 }
 return out.sort((a,b)=>b.submitted.localeCompare(a.submitted));
}
export async function submit(f:FormData,m:Member){
 const x=z.object({reference:text,account:z.string().uuid(),revision:z.string().uuid(),santim:z.coerce.number().int().positive(),plan:z.string().uuid(),branch:z.string().uuid(),previous:z.string().regex(/^([a-f0-9]{64}-\d+)?$/)}).parse(Object.fromEntries(f));
 const a=(await accounts(false)).find(i=>i.id===x.account);
 const {items,branches}=await plans(true);
 const b=branches.find(i=>i.id===x.branch),p=items.find(i=>i.id===x.plan&&(!i.branches.length||i.branches.includes(x.branch)));
 if(!a||!p||!b||a.revision!==x.revision||p.santim!==x.santim)throw new Conflict();
 const files=f.getAll("images");
 if(!files.length||files.length>3||files.reduce((n,i)=>n+(i instanceof File?i.size:0),0)>4194304)throw new Invalid();
 const key=referenceKey(a.provider,a.number,x.reference);
 const subs=await names("submissions");
 const prior=subs.filter(i=>i.startsWith(key+"-"));
 if(x.previous){
  const old=await read<Proof>("submissions",x.previous);
  if(old.member!==m.id)throw new Conflict();
  const decided=await names("reviews");
  if(decided.includes(old.id)&&(await read<Decision>("reviews",old.id)).approve)throw new Conflict();
  const replaced=await Promise.all(subs.map(id=>read<Proof>("submissions",id)));
  if(replaced.some(p=>p.id!==old.id&&p.previous===old.id))throw new Conflict();
 }
 if(prior.length&&x.previous!==key+"-"+prior.length)throw new Conflict();
 const id=key+"-"+(prior.length+1);
 const images=[];
 for(const file of files)images.push(await imageData(file));
 const imageKey=crypto.randomUUID();
 const proof:Proof={id,member:m.id,code:m.member_code,name:m.full_name,reference:x.reference,number:a.number,provider:a.provider,location:b.name,branch:b.id,terms:p,submitted:new Date().toISOString(),previous:x.previous,count:images.length};
 // JSON objects in this installation are limited to 500,000 bytes.
 const parts=proofParts(images);
 const paths=parts.map((_,i)=>"proof-images/"+imageKey+"-"+i+".json");
 try{
 for(const [i,part] of parts.entries())await put("proof-images",imageKey+"-"+i,part);
 }catch(e){await storage().remove(paths);throw e}
 try{await put("submissions",id,{...proof,imageKey,parts:parts.length})}
 catch(e){if(e instanceof Conflict&&(await read<{imageKey:string}>("submissions",id)).imageKey!==imageKey)await storage().remove(paths);throw e}
}
export function proofParts(images:string[]){
 const value=JSON.stringify(images);
 const parts:string[]=[];
 for(let i=0;i<value.length;i+=480000)parts.push(value.slice(i,i+480000));
 return parts;
}
export async function preview(id:string,member?:string){
 const p=await read<Proof&{imageKey:string;parts:number}>("submissions",id);
 if(member&&p.member!==member)throw new Invalid();
 const parts=await Promise.all(Array.from({length:p.parts},(_,i)=>read<string>("proof-images",p.imageKey+"-"+i)));
 return JSON.parse(parts.join("")) as string[];
}
export async function decide(id:string,operator:string,approve:boolean,reason:string,verified:boolean){
 if(approve?!verified:!reason.trim())throw new Invalid();
 const p=await read<Proof>("submissions",id);
 const subs=await names("submissions");
 const all=await Promise.all(subs.map(sid=>read<Proof>("submissions",sid)));
 if(all.some(s=>s.id!==id&&s.previous===id))throw new Conflict();
 let decision:Decision={operator,approve,reason:approve?"":reason.trim(),at:new Date().toISOString()};
 try{await put("reviews",id,decision)}
 catch(e){
 if(!(e instanceof Conflict))throw e;
 decision=await read<Decision>("reviews",id);
 if(decision.approve!==approve||(!approve&&decision.reason!==reason.trim()))throw new Conflict();
 }
 if(!approve)return;
 const client=createSupabaseAdminClient();
 const profile=await client.from("member_profiles").select("status").eq("id",p.member).single();
 if(profile.error)throw profile.error;
 if(profile.data.status==="pending"){
 await client.from("member_profiles").update({status:"approved"}).eq("id",p.member).eq("status","pending").throwOnError();
 }
 const receipt=await commit({member:p.member,plan:p.terms.id,branch:p.branch,santim:p.terms.santim,request:"transfer:"+id,version:0},decision.operator,{terms:p.terms,location:p.location,reference:p.reference,provider:p.provider});
 try{await put("credits",id,receipt.number)}catch(e){if(!(e instanceof Conflict))throw e}
}
