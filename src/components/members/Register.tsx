"use client";
import Image from "next/image";
import {motion,useReducedMotion} from "motion/react";
import {Eye,EyeOff,ChevronDown,LoaderCircle} from "lucide-react";
import {price,hours} from "@/lib/plan-display";
import {labels} from "@/lib/plan-labels";
import {units} from "@/lib/plans";
import {getAddisCanonicalDate} from "@/lib/ethiopia/calendar";
import {registration,password} from "@/lib/members";
import {useEffect,useState} from "react";
import Link from "next/link";
import type {Locale} from "@/lib/i18n/types";
import {words} from "@/lib/members";
import type {Plan} from "@/lib/plans";
export type Choices={branches:{id:string;name:string}[];items:Plan[]};
export const field="mt-1 block w-full min-w-0 rounded-lg border border-[var(--border)] bg-[var(--surface-alt)] p-3";
export function Register({choices,locale,done,selected}:{selected?:string;choices:Choices;locale:Locale;done?:()=>void}){
 const w=words[locale],{items,branches}=choices;
 const options=branches.filter(b=>items.some(i=>!i.branches.length||i.branches.includes(b.id)));
 const preferred=items.find(i=>i.id===selected);
 const [branch,set]=useState(options.find(b=>preferred?.branches.includes(b.id))?.id??options[0]?.id??""),[photo,pick]=useState<File>(),[msg,say]=useState(""),[busy,wait]=useState(false),[sent,finish]=useState(false);
 const allowed=items.filter(i=>!i.branches.length||i.branches.includes(branch));
 const [planId,select]=useState(selected??""),[reveal,toggle]=useState(false),[open,expand]=useState(false);
 const [errors,flag]=useState<Record<string,string>>({}),[url,previewUrl]=useState("");
 const plan=allowed.find(i=>i.id===planId)??allowed[0];
 const reduced=useReducedMotion();
 const ui={
 en:["Enter your full name.","Use a valid Ethiopian mobile number.","Show password","Hide password","Submitting…","Make payment","Selected plan","Enter a valid birth date.","Sign in to your portal to complete your membership payment."],
 am:["ሙሉ ስምዎን ያስገቡ።","ትክክለኛ ስልክ ያስገቡ።","የይለፍ ቃል አሳይ","ደብቅ","በመላክ ላይ…","ክፍያ ይፈጽሙ","የተመረጠ ዕቅድ","ትክክለኛ ቀን ያስገቡ።","የአባልነት ክፍያዎን ለመፈጸም ወደ መለያዎ ይግቡ።"],
 om:["Maqaa guutuu galchi.","Lakkoofsa sirrii galchi.","Jecha darbii agarsiisi","Jecha darbii dhoksi","Ergamaa jira…","Kaffaltii raawwadhu","Karoora filatame","Guyyaa sirrii galchi.","Kaffaltii miseensummaa raawwachuuf gara fuula keetiitti seeni."]
 }[locale];
 useEffect(()=>()=>{if(url)URL.revokeObjectURL(url)},[url]);
 function issue(key:string,value:string){
 if(key==="name"&&!registration.shape.name.safeParse(value).success)return ui[0]!;
 if(key==="phone"&&!registration.shape.phone.safeParse(value).success)return ui[1]!;
 if(key==="password"&&!password.safeParse(value).success)return w[15]!;
 if(key==="birth"&&!registration.shape.birth.safeParse(value).success)return ui[7]!;
 return "";
 }
 function validation(key:string){
 return {"aria-invalid":!!errors[key],"aria-describedby":"error-"+key,
 onBlur:(e:React.FocusEvent<HTMLInputElement>)=>{const error=issue(key,e.target.value);flag(old=>({...old,[key]:error}))},
 onChange:()=>flag(old=>({...old,[key]:""}))};
 }
 function hint(key:string){return <small className="join-error" id={"error-"+key} role="alert">{errors[key]}</small>}
 if(sent)return <section className="max-w-lg space-y-5 rounded-2xl border border-[var(--border)] p-6">
 <p role="status" className="text-lg font-semibold">{w[34]}</p>
 <p className="text-sm" style={{color:"var(--muted)"}}>{ui[8]}</p>
 <div><Link className="gym-action inline-flex w-auto" href="/login">{ui[5]} →</Link></div>
 </section>;
 if(!options.length||!plan)return <p>{w[38]}</p>;
 async function submit(form:HTMLFormElement){
 const values=new FormData(form);
 const problems:Record<string,string>={};
 for(const key of ["name","phone",...(done?[]:["password"]),"birth"]){
 const error=issue(key,String(values.get(key)??""));if(error)problems[key]=error;
 }
 if(!photo)problems.photo=w[50]!;
 flag(problems);
 const first=Object.keys(problems)[0];
 if(first){if(first==="birth")expand(true);form.querySelector<HTMLInputElement>(first==="photo"?"input[type=file]":"[name="+first+"]")?.focus();return}
 if(!photo)return;
 if(photo.size>4194304)return say(w[36]);
 const data=new FormData(form);data.set("photo",photo);
 wait(true);say("");
 try{
 const r=await fetch("/api/members"+(done?"?staff":""),{method:"POST",headers:{"x-gym-form":"1"},body:data});
 if(!r.ok)return say(w[(await r.json()).error as number]??w[39]);
 if(done)done();else finish(true);
 }catch{say(w[39])}finally{wait(false)}
 }
 return <div className={done?"":"join-layout"}>
 {!done&&<aside className="plan-summary site-card" aria-live="polite">
 <span>{ui[6]}</span><h2>{plan.name}</h2><strong>{price(plan.santim)}</strong>
 <p>{plan.amount} {labels[locale][7+units.indexOf(plan.unit)]} · {options.find(b=>b.id===branch)?.name}</p>
 <p>{hours(plan,locale)}</p>
 </aside>}
 <form noValidate aria-busy={busy} className="join-form min-w-0" onSubmit={e=>{e.preventDefault();void submit(e.currentTarget)}}>
 <fieldset disabled={busy} className="grid min-w-0 gap-4 sm:grid-cols-2">
 <label>{w[3]}<input name="name" {...validation("name")} autoComplete="name" required minLength={2} maxLength={100} className={field}/>{hint("name")}</label>
 <label>{w[4]}<input name="phone" {...validation("phone")} maxLength={30} autoComplete="tel" required type="tel" placeholder="09… / 07…" className={field}/>{hint("phone")}</label>
 <label>{w[5]}<select className={field} name="branch" value={branch} onChange={e=>set(e.target.value)}>{options.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></label>
 <label>{w[6]}<select className={field} name="plan" value={plan.id} onChange={e=>select(e.target.value)}>{allowed.map(i=><option key={i.id} value={i.id}>{i.name} · {price(i.santim)}</option>)}</select></label>
 <div className="sm:col-span-2"><p>{w[7]} * · JPEG / PNG / WebP · 4 MB</p>
 <div className="mt-2 flex flex-wrap gap-3">{[8,9].map(i=><label key={i} className="relative cursor-pointer overflow-hidden rounded-lg border border-[var(--border)] px-4 py-3 focus-within:ring-2">{w[i]}
 <input className="absolute inset-0 w-full cursor-pointer opacity-0" type="file" capture={i===8?"user":undefined} accept="image/jpeg,image/webp,image/png" onChange={e=>{const f=e.target.files?.[0];if(f){const valid=["image/png","image/jpeg","image/webp"].includes(f.type)&&f.size>0&&f.size<=4194304;
 pick(valid?f:undefined);previewUrl(valid?URL.createObjectURL(f):"");flag(old=>({...old,photo:valid?"":w[36]!}));say("")}e.target.value=""}}/></label>)}</div>
 {url&&<Image unoptimized src={url} alt={w[7]!} width={96} height={96} className="mt-3 size-24 rounded-lg object-cover"/>}{hint("photo")}<small className="break-all">{photo?.name}</small></div>
 {!done&&<div className="sm:col-span-2"><label htmlFor="join-password">{w[15]}</label><div className="relative">
 <input id="join-password" name="password" {...validation("password")} className={field+" pr-14"} type={reveal?"text":"password"} autoComplete="new-password" required minLength={10} maxLength={128}/>
 <button type="button" className="absolute right-1 top-0 grid size-12 place-items-center" aria-label={ui[reveal?3:2]} onClick={()=>toggle(!reveal)}>{reveal?<EyeOff size={19}/>:<Eye size={19}/>}</button></div>{hint("password")}</div>}
 <div className="sm:col-span-2">
 <button type="button" className="flex min-h-11 w-full items-center justify-between" aria-controls="optional-fields" aria-expanded={open} onClick={()=>expand(!open)}>{w[10]}<ChevronDown size={18} className={open?"rotate-180":""}/></button>
 <motion.div id="optional-fields" inert={!open} initial={false} animate={{height:open?"auto":0,opacity:open?1:0}} transition={{duration:reduced?0:.25,ease:[.22,1,.36,1]}} className="overflow-hidden">
 <div className="grid gap-4 p-1 sm:grid-cols-2">{["gender","birth","address","emergency"].map((key,i)=><label key={key}>{w[11+i]}<input name={key} {...validation(key)} maxLength={[40,10,200,100][i]} max={i===1?getAddisCanonicalDate():undefined} type={i===1?"date":"text"} className={field}/>{hint(key)}</label>)}</div></motion.div></div>
 <button className="gym-action disabled:opacity-50">{busy?<><LoaderCircle className="motion-safe:animate-spin"/>{ui[4]}</>:w[done?17:16]}</button>
 <p role="alert">{msg}</p></fieldset></form></div>
}
