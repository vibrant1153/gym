"use client";
import Image from "next/image";
import {useState,useEffect,useCallback} from "react";
import {useRouter} from "next/navigation";
import {labels,type Entry,type Account} from "@/lib/transfers";
import {purchase,remaining} from "@/lib/plans";
import {words} from "@/lib/members";
import type {Locale} from "@/lib/i18n/types";
import {field,type Choices} from "./Register";
const api="/api/transfers",accept="image/jpeg,image/png,image/webp";
const button="rounded-lg border border-[var(--border)] px-4 py-2 font-semibold";
const primary=button+" bg-[var(--brand-accent)] text-[var(--brand-accent-fg)]";
type Data={rows:Entry[];accounts:Account[];choices?:Choices};
type CurrentPass={end?:string;days:number;visits:number;active:boolean};
export function TransferTrigger({action,label,className}:{action:"open"|"fix-pending"|"fix-rejected";label:string;className?:string}){
 return <button type="button" className={className} onClick={()=>{
  const targetHash=action==="fix-pending"?"#fix-pending":action==="fix-rejected"?"#fix-rejected":"#pay-by-transfer";
  if(window.location.hash!==targetHash)window.location.hash=targetHash;
  window.dispatchEvent(new CustomEvent("portal-transfer-action",{detail:action}));
  document.getElementById("pay-by-transfer")?.scrollIntoView({behavior:"smooth",block:"start"});
 }}>{label}</button>;
}
export function useTransferCount(){
 const [n,set]=useState(0);
 useEffect(()=>{
  const refresh=()=>fetch(api+"?count").then(r=>r.json()).then(x=>{if(typeof x==="number")set(x)}).catch(()=>{});
  void refresh();const timer=setInterval(refresh,60000);
  window.addEventListener("reviewed",refresh);
  return ()=>{clearInterval(timer);window.removeEventListener("reviewed",refresh)};
 },[]);
 return n?" ("+n+")":null;
}
function Preview({id,locale}:{id:string;locale:Locale}){
 const [images,set]=useState<string[]>(),[error,fail]=useState(false),[expanded,setExpanded]=useState(false);
 useEffect(()=>{if(images){const timer=setTimeout(()=>set(undefined),60000);return ()=>clearTimeout(timer)}},[images]);
 async function show(){
  try{const r=await fetch(api+"?preview="+id);if(!r.ok)throw Error();set(await r.json());fail(false)}catch{fail(true)}
 }
 return <div><button type="button" className="underline" onClick={()=>images?set(undefined):show()}>{labels[locale][21]}</button>
  {error&&words[locale][39]}
  {images&&<div className="my-2 flex flex-wrap gap-3">{images.map((src,i)=><button key={i} type="button" onClick={()=>setExpanded(x=>!x)} className="block text-left"><Image src={src} alt={labels[locale][21]} width={320} height={320} unoptimized className={(expanded?"max-h-[75vh] max-w-full":"max-h-52 max-w-[220px]")+" h-auto w-auto rounded-lg border border-[var(--border)] object-contain"}/></button>)}</div>}</div>;
}
export function Transfers({locale,home,selected,id,currentPass,defaultCollapsed=false,initialTab=17}:{initialTab?:number;locale:Locale;home?:string;selected?:string;id?:string;currentPass?:CurrentPass;defaultCollapsed?:boolean}){
 const t=labels[locale],w=words[locale],admin=!home,router=useRouter();
 const [data,set]=useState<Data>(),[msg,say]=useState(""),[tab,change]=useState(admin?initialTab:defaultCollapsed?26:12),[busy,wait]=useState(false);
 const [formOpen,setFormOpen]=useState(!defaultCollapsed);
 const [edit,editAccount]=useState<Partial<Account>>(),[old,correct]=useState<Entry>(),[plan,choose]=useState(selected??""),[branch,select]=useState(home??"");
 const [revision,reset]=useState(0);
 const load=useCallback(async()=>{
  const r=await fetch(api);if(!r.ok)throw Error();return r.json() as Promise<Data>;
 },[]);
 useEffect(()=>{
  let live=true;
  void load().then(x=>{
   if(!live)return;
   set(x);
   const ids=x.choices?.items.find(i=>i.id===selected)?.branches;
   if(ids?.length&&home&&!ids.includes(home))select(ids[0]!);
   if(!admin){
    const rej=x.rows.find(p=>p.decision?.approve===false&&!x.rows.some(r=>r.previous===p.id));
    const pend=x.rows.find(p=>!p.receipt&&p.decision?.approve!==false);
    if(window.location.hash==="#fix-pending"&&pend){correct(pend);choose(pend.terms.id);select(pend.branch);setFormOpen(true);change(12)}
    else if((window.location.hash==="#fix-rejected"||(rej&&!pend))&&rej){correct(rej);choose(rej.terms.id);select(rej.branch);setFormOpen(true);change(12)}
    else if(window.location.hash==="#pay-by-transfer"&&!pend){setFormOpen(true);change(12)}
   }
  }).catch(()=>{if(live)say(t[33])});
  return ()=>{live=false};
 },[load,t,home,selected,admin]);
 const pendingProof=data&&!admin?data.rows.find(p=>!p.receipt&&p.decision?.approve!==false):undefined;
 const rejectedRow=data&&!admin?data.rows.find(p=>p.decision?.approve===false&&!data.rows.some(r=>r.previous===p.id)):undefined;
 useEffect(()=>{
  if(admin)return;
  const openAction=(action:string)=>{
   if(action==="fix-pending"&&pendingProof){
    correct(pendingProof);choose(pendingProof.terms.id);select(pendingProof.branch);setFormOpen(true);change(12);say("");
   }else if(action==="fix-rejected"&&rejectedRow){
    correct(rejectedRow);choose(rejectedRow.terms.id);select(rejectedRow.branch);setFormOpen(true);change(12);say("");
   }else if(action==="open"){
    correct(undefined);setFormOpen(true);change(12);say("");
   }
  };
  const onEvent=(e:Event)=>openAction(String((e as CustomEvent).detail??"open"));
  const onHash=()=>{
   if(location.hash==="#fix-pending")openAction("fix-pending");
   else if(location.hash==="#fix-rejected")openAction("fix-rejected");
   else if(location.hash==="#fix-transfer")openAction(pendingProof?"fix-pending":"fix-rejected");
   else if(location.hash==="#pay-by-transfer"&&!pendingProof)openAction("open");
  };
  window.addEventListener("portal-transfer-action",onEvent);
  window.addEventListener("hashchange",onHash);
  return ()=>{window.removeEventListener("portal-transfer-action",onEvent);window.removeEventListener("hashchange",onHash)};
 },[admin,pendingProof,rejectedRow]);
 async function send(body:FormData|string){
  if(busy)return;
  if(body instanceof FormData&&body.get("action")==="submit"){
   const a=data?.accounts.find(i=>i.id===body.get("account")),p=available.find(i=>i.id===plan);
   if(!a||!p)return say(t[29]);
   body.set("revision",a.revision);body.set("santim",String(p.santim));
  }
  const files=body instanceof FormData?[...body.values()].filter(v=>v instanceof File):[];
  if(files.reduce((n,f)=>n+f.size,0)>4194304)return say(t[29]);
  wait(true);say("");
  try{
   const r=await fetch(api,{method:"POST",body,headers:{"x-gym-form":"1",...(typeof body==="string"?{"Content-Type":"application/json"}:{})}});
   if(!r.ok)return say(t[r.status===409?28:r.status>=500?33:29]);
   set(await load());say(t[36]);editAccount(undefined);correct(undefined);choose("");reset(v=>v+1);
   if(!admin){setFormOpen(false);change(26);if(window.location.hash)window.history.replaceState(null,"",window.location.pathname+window.location.search)}
   router.refresh();
   window.dispatchEvent(new Event("reviewed"));
  }catch{say(t[33])}finally{wait(false)}
 }
 if(!data)return <p role="status">{msg||"…"}</p>;
 const {rows,accounts,choices}=data;
 const available=choices?.items.filter(p=>!p.branches.length||p.branches.includes(branch))??[];
 const locked=!!pendingProof&&!old;
 const showForm=admin||(tab===12&&formOpen&&(!pendingProof||!!old));
 const hideLabel={en:"Hide details",am:"ዝርዝሩን ደብቅ",om:"Bal’ina dhoksi"}[locale];
 const pendingNote={
  en:"A payment proof is already pending admin review. Use Fix wrong upload above if you need to replace it.",
  am:"የክፍያ ደረሰኝ ማረጋገጫ በመጠባበቅ ላይ ነው። የተሳሳተ ፎቶ ከሆነ ከላይ ባለው አዝራር ይቀይሩት።",
  om:"Nagaheen kaffaltii duraan raggaasisa eegaa jira. Yoo dogoggora qabaate olitti sirreessi.",
 }[locale];
 const replaceNote={
  en:"Replacing your pending upload — this updates your current submission without paying twice.",
  am:"በመጠባበቅ ላይ ያለውን ደረሰኝ በመቀየር ላይ — ድጋሚ ክፍያ አይፈጠርም።",
  om:"Nagahee eegaa jiru jijjiiraa jirta — kaffaltiin lammataa hin uumamu.",
 }[locale];
 const shown=rows.filter(p=>!admin||(tab===19?p.decision?.approve===false:(tab===17)===(!p.receipt&&p.decision?.approve!==false)));
 const chosenPlan=available.find(p=>p.id===plan);
 const renewalPreview=(()=>{
  if(admin||!currentPass?.active||!chosenPlan||locked)return null;
  try{
   const pass=purchase(chosenPlan,undefined,currentPass.end);
   return {end:pass.end,totalDays:pass.end?remaining(pass.end):0,addedVisits:pass.visits};
  }catch{return null}
 })();
 const renewalText={
  en:{
   heading:"Early renewal preview",
   current:(end:string|undefined,days:number,visits:number)=>end?`Current plan expires ${end} (${days} days left).`:`Current visits remaining: ${visits}.`,
   nextDate:(end:string,total:number)=>`After approval: extends cleanly to ${end} (${total} days total — zero days lost).`,
   nextVisits:(added:number,total:number)=>`After approval: adds ${added} visits (${total} visits total).`,
  },
  am:{
   heading:"የቅድሚያ እድሳት ቅድመ እይታ",
   current:(end:string|undefined,days:number,visits:number)=>end?`የአሁኑ ዕቅድ ማብቂያ ${end} (${days} ቀናት ቀርተዋል)።`:`የቀሩ ጉብኝቶች፡ ${visits}።`,
   nextDate:(end:string,total:number)=>`ሲጸድቅ፡ እስከ ${end} ይራዘማል (በድምሩ ${total} ቀናት — ቀሪ ቀን አይጠፋም)።`,
   nextVisits:(added:number,total:number)=>`ሲጸድቅ፡ ${added} ጉብኝቶች ይጨመራሉ (በድምሩ ${total})።`,
  },
  om:{
   heading:"Mul’ata haaromsa dursaa",
   current:(end:string|undefined,days:number,visits:number)=>end?`Karoorri ammaa ${end} xumurama (guyyaa ${days} hafe).`:`Daawwannaan hafe: ${visits}.`,
   nextDate:(end:string,total:number)=>`Erga ragga’een booda: gara ${end} tti dheerata (walitti guyyaa ${total} — guyyaan hin badu).`,
   nextVisits:(added:number,total:number)=>`Erga ragga’een booda: daawwannaa ${added} dabala (walitti ${total}).`,
  },
 }[locale];
 const tabButtons=admin?[17,19,26,1]:pendingProof&&!old?[26]:[12,26];
 return <section id={id} className="panel max-w-4xl space-y-4 wrap-anywhere">
 <div className="flex flex-wrap items-center gap-2">{tabButtons.map(i=><button key={i} disabled={busy} className={i===tab&&((i!==12)||showForm)?primary:button} onClick={()=>{if(i===12)setFormOpen(true);change(i);say("");if(i!==12)correct(undefined);editAccount(undefined)}}>{t[i]}</button>)}
  {!admin&&showForm&&<button type="button" className={button} onClick={()=>{setFormOpen(false);correct(undefined);if(window.location.hash)window.history.replaceState(null,"",window.location.pathname+window.location.search)}}>{hideLabel}</button>}
  <button className="underline" onClick={()=>{void load().then(set).catch(()=>say(t[33]));router.refresh();window.dispatchEvent(new Event("reviewed"))}}>{t[30]}</button></div>
 <p role="status">{msg}</p>
 {tab===1&&(edit?<form onSubmit={e=>{e.preventDefault();void send(new FormData(e.currentTarget))}}>
 <fieldset disabled={busy} className="grid gap-4 sm:grid-cols-2">
 <input type="hidden" name="action" value="account"/><input type="hidden" name="id" value={edit.id??""}/>
 {(["provider","holder","number","instructions"] as const).map((k,i)=><label key={k}>{t[3+i]}<input required={i!==3} name={k} placeholder={i===0?"Telebirr / CBE":""} maxLength={i===3?400:90} className={field} defaultValue={edit[k]}/></label>)}
 {["logo","qr"].map((k,i)=><label key={k}>{t[7+i]}<input type="file" name={k} accept={accept} className={field}/></label>)}
 {edit.qr&&<label><input type="checkbox" name="remove"/> {t[38]}</label>}
 <label><input type="checkbox" name="enabled" defaultChecked={edit.enabled??true}/> {t[9]}</label>
 <div className="flex gap-2"><button className={primary}>{t[10]}</button><button type="button" onClick={()=>editAccount(undefined)}>{t[35]}</button></div>
 </fieldset></form>:<>
 <button className={primary} onClick={()=>editAccount({})}>{t[2]}</button>
 {accounts.map(a=><div key={a.id} className="flex flex-wrap items-center gap-3"><strong>{a.provider}</strong>{a.holder} · {a.number} · {a.enabled?t[9]:"—"}<button className={button} onClick={()=>editAccount(a)}>{t[11]}</button></div>)}</>)}
 {showForm&&choices&&<form key={revision+(old?.id??"")} onSubmit={e=>{e.preventDefault();if(!locked)void send(new FormData(e.currentTarget))}}>
 {locked&&<p className="mb-3 text-sm font-medium text-amber-400" role="status">{pendingNote}</p>}
 <fieldset disabled={busy||locked} className="min-w-0 space-y-4 disabled:opacity-60">
 <input type="hidden" name="action" value="submit"/><input type="hidden" name="previous" value={old?.id??""}/>
 {old&&<p className="rounded-lg border border-amber-500/40 bg-[var(--surface-alt)] p-3 text-sm font-medium">{old.decision?.approve===false?`${t[37]} · ${old.reference} · ${old.decision.reason}`:replaceNote}</p>}
 <label className="block">{w[5]}<select className={field} name="branch" required value={branch} onChange={e=>{select(e.target.value);choose("")}}><option value="">—</option>{choices.branches.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></label>
 <label className="block">{t[13]}<select className={field} required name="plan" value={plan} onChange={e=>choose(e.target.value)}><option value="">—</option>{available.map(p=><option key={p.id} value={p.id}>{p.name} · {p.santim/100} ETB</option>)}</select></label>
 {!available.length&&<p>{t[39]}</p>}
 {available.some(p=>p.id===plan)&&(accounts.length?<>
 {renewalPreview&&<div data-testid="renewal-preview" aria-live="polite" className="space-y-1 rounded-xl border border-[var(--brand-accent)]/60 bg-[var(--surface-alt)] p-4 text-sm">
  <strong className="block text-[var(--brand-accent-text)]">{renewalText.heading}</strong>
  <p>{renewalText.current(currentPass?.end,currentPass?.days??0,currentPass?.visits??0)}</p>
  {renewalPreview.end?<p className="font-semibold">{renewalText.nextDate(renewalPreview.end,renewalPreview.totalDays)}</p>:renewalPreview.addedVisits!==null&&<p className="font-semibold">{renewalText.nextVisits(renewalPreview.addedVisits,(currentPass?.visits??0)+renewalPreview.addedVisits)}</p>}
 </div>}
 <p>{t[31]}</p>
 {accounts.map((a,i)=><label key={a.id} className="block cursor-pointer space-y-2 rounded-xl border border-[var(--border)] p-4 has-checked:border-[var(--brand-accent-text)]">
 <span className="flex items-center gap-3"><input type="radio" name="account" required value={a.id} defaultChecked={i===0}/>{a.logo&&<Image unoptimized width={40} height={40} alt="" src={a.logo}/>}<b>{a.provider}</b></span>
 <span className="block text-xl font-bold">{a.number}</span><span className="block">{a.holder}</span><span className="block">{a.instructions}</span>
 {a.qr&&<Image unoptimized width={200} height={200} src={a.qr} alt={t[8]}/>}</label>)}
 <label className="block">{t[14]}<input className={field} name="reference" required maxLength={90} defaultValue={old?.reference}/></label>
 <label className="block">{t[15]}<input type="file" className={field} name="images" required multiple accept={accept}/></label>
 <div className="flex flex-wrap gap-3"><button className={primary}>{t[16]}</button>{(old||defaultCollapsed)&&<button type="button" className={button} onClick={()=>{correct(undefined);if(defaultCollapsed){setFormOpen(false);change(26)}}}>{t[35]}</button>}</div></>:<p>{t[32]}</p>)}
 </fieldset></form>}
 {(tab===17||tab===26||tab===19)&&(!shown.length?<p>{t[27]}</p>:shown.map(p=><article key={p.id} className="space-y-2 rounded-xl border border-[var(--border)] p-4">
 <strong>{p.name} · {p.code} · {p.terms.santim/100} ETB</strong>
 <p>{p.terms.name} · {p.location} · {p.submitted.slice(0,10)}</p>
 <p>{p.provider} · {p.number} · {p.reference}</p>
 <b>{p.receipt?t[18]+" #"+p.receipt:p.decision?.approve===false?t[19]+" · "+p.decision.reason:t[17]}</b>
 {p.previous&&<p>{t[37]}</p>}
 {admin&&p.decision&&<small>{p.decision.at} · {p.decision.operator}</small>}
 <Preview id={p.id} locale={locale}/>
 {!admin&&p.decision?.approve===false&&!rows.some(x=>x.previous===p.id)&&<button className={button} onClick={()=>{correct(p);choose(p.terms.id);select(p.branch);setFormOpen(true);change(12);say("")}}>{t[20]}</button>}
 {!admin&&!p.receipt&&p.decision?.approve!==false&&<button className={button} onClick={()=>{correct(p);choose(p.terms.id);select(p.branch);setFormOpen(true);change(12);say("")}}>{replaceNote.split("—")[0]!.trim()}</button>}
 {admin&&tab===17&&<fieldset disabled={busy} className="space-y-3">
 <form onSubmit={e=>{e.preventDefault();void send(JSON.stringify({id:p.id,approve:true,verified:new FormData(e.currentTarget).has("checked"),reason:""}))}}>
 <label className="block py-3"><input type="checkbox" required name="checked"/> {t[22]}</label>
 <button className={primary}>{t[p.decision?34:23]}</button></form>
 {!p.decision&&<details><summary className="cursor-pointer">{t[24]}</summary>
 <form onSubmit={e=>{e.preventDefault();void send(JSON.stringify({id:p.id,approve:false,verified:false,reason:new FormData(e.currentTarget).get("reason")}))}}>
 <label>{t[25]}<input required className={field} name="reason" maxLength={300}/></label><button className={button}>{t[24]}</button></form></details>}
 </fieldset>}</article>))}
 </section>;
}
