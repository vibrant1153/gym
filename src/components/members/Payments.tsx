"use client";
import type {ReactNode} from "react";
import {useState,useEffect,useRef} from "react";
import {payWords,summary,type Payment} from "@/lib/payments";
import {words,statusIndex,type Member,type Details} from "@/lib/members";
import {price} from "@/lib/plans";
import type {Locale} from "@/lib/i18n/types";
import {field,type Choices} from "./Register";
import {Receipt,dates} from "./Receipt";

export function Payments({locale,m,d,choices,initial,renew,renewSlot}:{renew?:boolean;locale:Locale;m:Member;d:Details;choices?:Choices;initial?:Payment[];renewSlot?:ReactNode}){
 const t=payWords[locale],w=words[locale];
 const [rows,set]=useState(initial),[msg,say]=useState(""),[busy,wait]=useState(false),[request,start]=useState("");
 const [branch,select]=useState(d.branchId),[plan,choose]=useState(d.planId),[cost,fill]=useState("");
 const [selected,view]=useState("");
 useEffect(()=>{
 if(initial)return;
 let live=true;
 fetch("/api/cash?member="+m.id).then(r=>{if(!r.ok)throw Error();return r.json()}).then(x=>{if(live)set(x)}).catch(()=>{if(live)say(w[39])});
 return ()=>{live=false};
 },[m.id,initial,w]);
 const first=choices?.items.find(p=>p.id===d.planId&&(!p.branches.length||p.branches.includes(d.branchId)));
 const once=useRef(false);
 useEffect(()=>{if(renew&&first&&!once.current){once.current=true;queueMicrotask(()=>{fill((first.santim/100).toFixed(2));start(crypto.randomUUID())})}},[renew,first]);
 if(!rows)return <p role="status">{msg||"…"}</p>;
 const {last,end,days,active,visits}=summary(rows);
 const plans=choices?.items.filter(p=>!p.branches.length||p.branches.includes(branch))??[];
 const current=plans.find(p=>p.id===plan);
 const branches=choices?.branches.filter(b=>choices.items.some(p=>!p.branches.length||p.branches.includes(b.id)))??[];
 function begin(){
 const b=branches.find(x=>x.id===(last?.branch??d.branchId))??branches[0];
 if(!b)return say(w[38]);
 const options=choices!.items.filter(p=>!p.branches.length||p.branches.includes(b.id));
 const p=options.find(x=>x.id===(last?.plan??d.planId))??options[0]!;
 select(b.id);choose(p.id);fill((p.santim/100).toFixed(2));say("");start(crypto.randomUUID());
 }
 async function pay(){
 if(!current||!rows||busy)return;
 const santim=price(cost);
 if(santim!==current.santim)return say(t[14]);
 wait(true);say("");
 try{
 const res=await fetch("/api/cash",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({request,branch,member:m.id,plan,santim,version:rows.length})});
 if(!res.ok)return say(res.status===409?t[15]:t[16]);
 const r:Payment=await res.json();
 set([...rows,r]);start("");view(r.number);say(t[20]);
 }catch{say(t[16])}finally{wait(false)}
 }
 return <div className="space-y-4">
 <strong className="text-lg">{active?w[40]:last?t[12]:w[statusIndex[m.status]]}</strong>
 <div className="grid gap-3 sm:grid-cols-2">
 <div>{w[28]}<strong className="block text-4xl text-[var(--brand-accent-text)]">{end||!visits?days:"—"}</strong></div>
 {visits>0&&<div>{t[13]}<strong className="block text-4xl">{visits}</strong></div>}
 <div>{w[29]}<small className="block">{last?dates(last.paid):"—"}</small></div>
 <div>{w[30]}<small className="block">{end?dates(end):"—"}</small></div>
 </div>
 {choices&&(!request?<button className="primary" onClick={begin}>{t[0]}</button>:<form onSubmit={e=>{e.preventDefault();void pay()}}>
 <fieldset disabled={busy} className="grid gap-3">
 <label>{w[5]}<select className={field} value={branch} onChange={e=>{select(e.target.value);choose("");fill("")}}>{branches.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></label>
 <label>{w[6]}<select className={field} required value={plan} onChange={e=>{const p=plans.find(i=>i.id===e.target.value);choose(e.target.value);fill(p?(p.santim/100).toFixed(2):"")}}><option value="">—</option>{plans.map(p=><option key={p.id} value={p.id}>{p.name} · {p.santim/100} ETB</option>)}</select></label>
 <label>{t[1]}<input required inputMode="decimal" className={field} value={cost} onChange={e=>fill(e.target.value)}/></label>
 <div className="flex flex-wrap gap-2"><button className="primary">{busy?"…":t[2]}</button><button type="button" className="chip" onClick={()=>{start("");say("")}}>{t[19]}</button></div>
 </fieldset></form>)}
 {msg&&<p role="status">{msg}</p>}
 <div className="flex flex-wrap items-center justify-between gap-2">
  <h3 className="font-bold">{w[32]}</h3>
  {renewSlot}
 </div>
 {!last&&<p>{w[33]}</p>}
 {rows.slice().reverse().map(r=><div key={r.number} className="border-t border-[var(--border)] pt-3">
 <button className="w-full text-left" aria-expanded={selected===r.number} onClick={()=>view(selected===r.number?"":r.number)}>
 <b>{(r.santim/100).toFixed(2)} ETB · {r.pass.terms.name}</b>
 <small className="block">{r.paid} · {r.provider??t[11]} · {t[3]} #{r.number} ▾</small></button>
 {selected===r.number&&<><small className="block">{r.location} · {r.pass.start} – {r.pass.end??t[17]}</small><Receipt row={r} locale={locale}/></>}
 </div>)}
 </div>
}
