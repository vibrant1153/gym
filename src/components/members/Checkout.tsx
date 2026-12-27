"use client";
import Image from "next/image";
import {useState} from "react";
import {field} from "./Register";
import {registration,password as passwordSchema,words} from "@/lib/members";
import {detectSafeImageExtension} from "@/lib/media/gallery";
import {labels,type Account} from "@/lib/transfers";
import type {Locale} from "@/lib/i18n/types";
export const checkoutText={
 en:[
  "Pay now","New customer","Register & submit payment","Sign in & submit payment",
  "Account & personal details","Check your phone and password.","Existing customer",
  "Payment details","Choose a valid PNG, JPEG or WebP photo up to 4 MB.","Password",
  "Enter your full name (2–100 characters).","Use a valid Ethiopian mobile number (09… or 07…).",
  "Enter the transfer reference from Telebirr or CBE.","Upload 1–3 valid receipt images (PNG, JPEG or WebP, 4 MB total).",
  "This phone number is already registered. Switch to Existing customer to sign in and complete payment.",
  "Switch to Existing customer","Enter your password."
 ],
 am:[
  "አሁን ይክፈሉ","አዲስ ደንበኛ","ተመዝግበው ክፍያ ይላኩ","ገብተው ክፍያ ይላኩ",
  "የግልና የመለያ መረጃ","ስልክና የይለፍ ቃል ያረጋግጡ","ነባር ደንበኛ",
  "የክፍያ ዝርዝር","ትክክለኛ PNG, JPEG ወይም WebP ፎቶ ይምረጡ (እስከ 4 MB)","የይለፍ ቃል",
  "ሙሉ ስምዎን ያስገቡ (2–100 ፊደላት)።","ትክክለኛ የኢትዮጵያ ስልክ ቁጥር ያስገቡ (09… ወይም 07…)።",
  "የቴሌብር ወይም የሲቢኢ የዝውውር ቁጥር ያስገቡ።","1–3 ትክክለኛ የደረሰኝ ምስሎችን ይስቀሉ (PNG, JPEG ወይም WebP እስከ 4 MB)።",
  "ይህ ስልክ ቁጥር ቀድሞ ተመዝግቧል። ለመክፈል ወደ ነባር ደንበኛ ቀይረው ይግቡ።",
  "ወደ ነባር ደንበኛ ቀይር","የይለፍ ቃልዎን ያስገቡ።"
 ],
 om:[
  "Amma kaffali","Maamila haaraa","Galmaa’ii kaffaltii ergi","Seenii kaffaltii ergi",
  "Odeeffannoo dhuunfaa fi herregaa","Bilbilaa fi jecha darbii ilaali","Maamila duraanii",
  "Odeeffannoo kaffaltii","Suuraa PNG, JPEG yookaan WebP sirrii haga 4 MB filadhu.","Jecha darbii",
  "Maqaa guutuu galchi (qubee 2–100).","Lakkoofsa bilbila Itoophiyaa sirrii galchi (09… yookaan 07…).",
  "Lakkoofsa dabarsaa Telebirr yookaan CBE galchi.","Suuraa nagahee sirrii 1–3 fe’i (PNG, JPEG yookaan WebP haga 4 MB).",
  "Lakkoofsi bilbilaa kun duraan galmaa’eera. Kaffaltii xumuruuf gara maamila duraaniitti jijjiiri.",
  "Gara maamila duraaniitti jijjiiri","Jecha darbii kee galchi."
 ]
} as const;
const accept="image/jpeg,image/png,image/webp";
async function isValidImage(file:File){
 if(!file.size||file.size>4194304||!["image/png","image/jpeg","image/webp"].includes(file.type))return false;
 const bytes=new Uint8Array(await file.slice(0,12).arrayBuffer());
 return !!detectSafeImageExtension(bytes);
}
export function Checkout({locale,id,santim,branches,accounts}:{locale:Locale;id:string;santim:number;branches:{name:string;id:string}[];accounts:Account[]}){
 const t=checkoutText[locale],w=words[locale],a=labels[locale];
 const [fresh,mode]=useState(true),[busy,wait]=useState(false),[msg,say]=useState("");
 const [alreadyRegistered,setAlreadyRegistered]=useState(false);
 const [errors,flag]=useState<Record<string,string>>({});
 function fieldError(key:string,value:string){
  if(key==="name"&&fresh&&!registration.shape.name.safeParse(value).success)return t[10];
  if(key==="phone"&&!registration.shape.phone.safeParse(value).success)return t[11];
  if(key==="password"){
   if(fresh&&!passwordSchema.safeParse(value).success)return w[15];
   if(!fresh&&!value)return t[16];
  }
  if(key==="reference"&&!value.trim())return t[12];
  return "";
 }
 function bind(key:string){
  return {
   "aria-invalid":!!errors[key],
   "aria-describedby":"checkout-error-"+key,
   onBlur:(e:React.FocusEvent<HTMLInputElement>)=>{const err=fieldError(key,e.target.value);flag(old=>({...old,[key]:err}))},
   onChange:()=>{flag(old=>({...old,[key]:""}));say("");setAlreadyRegistered(false)}
  };
 }
 function hint(key:string){return errors[key]?<small className="join-error" id={"checkout-error-"+key} role="alert">{errors[key]}</small>:null}
 async function submit(f:HTMLFormElement){
  const raw=new FormData(f),phone=String(raw.get("phone")??""),password=String(raw.get("password")??"");
  const branchId=String(raw.get("branch")??branches[0]?.id??"");
  const accountId=String(raw.get("account")??"");
  const account=accounts.find(x=>x.id===accountId);
  const reference=String(raw.get("reference")??"").trim();
  const photo=raw.get("photo");
  const receiptFiles=raw.getAll("images").filter((v):v is File=>v instanceof File&&v.size>0);
  const problems:Record<string,string>={};
  for(const k of [...(fresh?["name"]:[]),"phone","password","reference"]){
   const err=fieldError(k,String(raw.get(k)??""));
   if(err)problems[k]=err;
  }
  if(fresh&&(!(photo instanceof File)||!(await isValidImage(photo))))problems.photo=t[8];
  if(!receiptFiles.length||receiptFiles.length>3||receiptFiles.reduce((n,i)=>n+i.size,0)>4194304||(await Promise.all(receiptFiles.map(isValidImage))).some(ok=>!ok)){
   problems.images=t[13];
  }
  flag(problems);
  const first=Object.keys(problems)[0];
  if(first){f.querySelector<HTMLInputElement>("[name="+first+"]")?.focus();return}
  if(!account||!branchId)return say(a[29]);
  wait(true);say("");setAlreadyRegistered(false);
  try{
   if(fresh){
    const reg=new FormData();
    reg.set("name",String(raw.get("name")??""));
    reg.set("phone",phone);
    reg.set("password",password);
    reg.set("branch",branchId);
    reg.set("plan",id);
    reg.set("photo",photo as File);
    for(const k of ["gender","birth","address","emergency"])reg.set(k,"");
    const r=await fetch("/api/members",{method:"POST",headers:{"x-gym-form":"1"},body:reg});
    if(!r.ok){
     const body=await r.json().catch(()=>({}));
     if(r.status===409||body.error===37){setAlreadyRegistered(true);return say(t[14])}
     return say(w[body.error as number]??w[39]);
    }
    mode(false);
   }
   const login=await fetch("/api/auth/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({phone,password})});
   if(!login.ok)return say(t[5]);
   const pay=new FormData();
   pay.set("action","submit");
   pay.set("previous","");
   pay.set("branch",branchId);
   pay.set("plan",id);
   pay.set("account",account.id);
   pay.set("revision",account.revision);
   pay.set("santim",String(santim));
   pay.set("reference",reference);
   for(const file of receiptFiles)pay.append("images",file);
   const tr=await fetch("/api/transfers",{method:"POST",headers:{"x-gym-form":"1"},body:pay});
   if(!tr.ok)return say(a[tr.status===409?28:tr.status>=500?33:29]);
   // Reload after the auth cookie changes so the portal reads a fresh session.
   // eslint-disable-next-line @next/next/no-location-assign-relative-destination
   location.assign("/portal");
  }catch{say(w[39])}finally{wait(false)}
 }
 return <section className="checkout-form space-y-5">
  <form noValidate className="space-y-6" onSubmit={e=>{e.preventDefault();void submit(e.currentTarget)}}>
   <fieldset disabled={busy} className="space-y-5">
    <div className="checkout-tabs">{[true,false].map(b=><button type="button" key={String(b)} aria-pressed={fresh===b} className="border-b-2 border-transparent py-2 font-semibold aria-pressed:border-[var(--brand-accent)]" onClick={()=>{mode(b);say("");flag({});setAlreadyRegistered(false)}}>{t[b?1:6]}</button>)}</div>
    <div className="space-y-4 rounded-xl border border-[var(--border)] p-4">
     <h2 className="text-lg font-bold">{t[4]}</h2>
     {fresh&&<label className="block">{w[3]}<input className={field} name="name" {...bind("name")} required minLength={2} maxLength={100}/>{hint("name")}</label>}
     <label className="block">{w[4]}<input required name="phone" {...bind("phone")} type="tel" autoComplete="username" placeholder="09… / 07…" className={field}/>{hint("phone")}</label>
     <label className="block">{fresh?w[15]:t[9]}<input required name="password" {...bind("password")} type="password" autoComplete={fresh?"new-password":"current-password"} minLength={fresh?10:1} className={field}/>{hint("password")}</label>
     <label className="block">{w[5]}<select name="branch" required className={field}>{branches.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></label>
     {fresh&&<label className="block">{w[7]} * · JPEG / PNG / WebP · 4 MB<input type="file" name="photo" required accept={accept} aria-invalid={!!errors.photo} aria-describedby="checkout-error-photo" className={field} onChange={()=>{flag(old=>({...old,photo:""}));say("")}}/>{hint("photo")}</label>}
    </div>
    <div className="space-y-4 rounded-xl border border-[var(--border)] p-4">
     <h2 className="text-lg font-bold">{t[7]}</h2>
     {accounts.length?<>
      <p className="text-sm" style={{color:"var(--muted)"}}>{a[31]}</p>
      <div className="space-y-3">
       {accounts.map((acc,i)=><label key={acc.id} className="block cursor-pointer space-y-2 rounded-xl border border-[var(--border)] p-4 has-checked:border-[var(--brand-accent-text)]">
        <span className="flex items-center gap-3"><input type="radio" name="account" required value={acc.id} defaultChecked={i===0}/>{acc.logo&&<Image unoptimized width={40} height={40} alt="" src={acc.logo}/>}<b>{acc.provider}</b></span>
        <span className="block text-xl font-bold">{acc.number}</span>
        <span className="block">{acc.holder}</span>
        {acc.instructions&&<span className="block text-sm" style={{color:"var(--muted)"}}>{acc.instructions}</span>}
        {acc.qr&&<Image unoptimized width={200} height={200} src={acc.qr} alt={a[8]}/>}
       </label>)}
      </div>
      <label className="block">{a[14]}<input className={field} name="reference" {...bind("reference")} required maxLength={90}/>{hint("reference")}</label>
      <label className="block">{a[15]}<input type="file" className={field} name="images" required multiple accept={accept} aria-invalid={!!errors.images} aria-describedby="checkout-error-images" onChange={()=>{flag(old=>({...old,images:""}));say("")}}/>{hint("images")}</label>
     </>:<p>{a[32]}</p>}
    </div>
    {msg&&<div role="alert" className="space-y-2 text-sm font-semibold">
     <p>{msg}</p>
     {alreadyRegistered&&<button type="button" className="underline text-[var(--brand-accent-text)]" onClick={()=>{mode(false);say("");flag({});setAlreadyRegistered(false)}}>{t[15]}</button>}
    </div>}
    <button disabled={busy||!accounts.length||!branches.length} className="gym-action disabled:opacity-50">{busy?"…":t[fresh?2:3]}</button>
   </fieldset>
  </form>
 </section>;
}
