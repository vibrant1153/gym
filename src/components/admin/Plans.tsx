"use client";
import {useState,useEffect} from "react";
import {newPlan,price,units,planSchema,type Plan} from "@/lib/plans";
import {examples,copy} from "@/lib/plan-examples";
import {labels} from "@/lib/plan-labels";
import type {Locale} from "@/lib/i18n/types";
type Branch={id:string;name:string};
export function Plans({locale}:{locale:Locale}){
 const w=labels[locale];
 const [data,set]=useState<{branches:Branch[];items:Plan[]}>();
 const [p,edit]=useState<Plan>(),[cost,costSet]=useState(""),[busy,wait]=useState(false),[msg,say]=useState("");
 useEffect(()=>{fetch("/api/admin/plans").then(r=>r.json()).then(set).catch(()=>say(w[31]))},[w]);
 if(!data)return <p role="status">{msg||"…"}</p>;
 const {branches,items}=data;
 function start(x:Plan){edit(x);costSet(x.santim?(x.santim/100).toFixed(2):"");say("")}
 function patch(part:Partial<Plan>){edit(x=>x&&({...x,...part}));say("")}
 async function save(){
 const result=planSchema.safeParse({...p,santim:price(cost)});
 if(!result.success)return say(w[27]);
 wait(true);
 try{
 const r=await fetch("/api/admin/plans",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify(result.data)});
 if(!r.ok)return say(w[r.status===409?28:r.status===422?27:37]);
 set({branches,items:[result.data,...items.filter(i=>i.id!==result.data.id)]});edit(undefined);say(w[26]);
 }catch{say(w[37])}finally{wait(false)}
 }
 if(!p)return <section className="panel space-y-4">
 <div className="flex flex-wrap items-center gap-4"><button className="primary" onClick={()=>start(newPlan())}>{w[2]}</button><a className="underline" href="/plans" target="_blank" rel="noopener">{w[1]} ↗</a><span role="status">{msg}</span></div>
 <details open={!items.length}><summary className="cursor-pointer text-sm">{copy[locale][1]}</summary>
 <div className="mt-3 flex flex-wrap gap-2">{examples(locale).map(sample=><button className="chip" key={sample.name} onClick={()=>start({...sample,id:crypto.randomUUID()})}>{sample.name} · {sample.santim/100} ETB</button>)}</div></details>
 {items.map(i=><div className="flex items-center justify-between gap-3 border-t border-[var(--border)] pt-4" key={i.id}>
 <div className="min-w-0 wrap-anywhere"><strong>{i.name}</strong><small>{(i.santim/100).toFixed(2)} ETB · {i.amount} {w[7+units.indexOf(i.unit)]} {!i.published&&" · "+w[25]}</small></div>
 <button className="chip" onClick={()=>start(i)}>{w[24]}</button></div>)}</section>;
 return <form className="panel owner max-w-3xl" onSubmit={e=>{e.preventDefault();void save()}}>
 <fieldset disabled={busy} className="space-y-5">
 <label>{w[3]}<input required maxLength={80} value={p.name} onChange={e=>patch({name:e.target.value})}/></label>
 <label>{w[4]}<input required inputMode="decimal" value={cost} onChange={e=>costSet(e.target.value)}/></label>
 <div className="grid grid-cols-[1fr_2fr] gap-3"><label>{w[5]}<input type="number" required min="1" value={p.amount||""} onChange={e=>patch({amount:Number(e.target.value)})}/></label>
 <label>{w[6]}<select className="mt-2 block w-full rounded-lg border border-[var(--border)] bg-[var(--surface-alt)] p-3" value={p.unit} onChange={e=>patch({unit:e.target.value as Plan["unit"],amount:1})}>{units.map((u,i)=><option key={u} value={u}>{w[i+7]}</option>)}</select></label></div>
 <details className="space-y-3 border-y border-[var(--border)] py-4">
 <summary className="cursor-pointer">{w[14]} · {p.branches.length||w[15]} · {p.daily??w[17]} {p.window?.join("–")}</summary>
 <small>{w[32]}</small>
 {[...branches,...p.branches.filter(id=>!branches.some(b=>b.id===id)).map(id=>({id,name:w[36]}))].map(b=><label key={b.id}><input type="checkbox" checked={p.branches.includes(b.id)} onChange={e=>patch({branches:e.target.checked?[...p.branches,b.id]:p.branches.filter(id=>id!==b.id)})}/> {b.name}</label>)}
 <label>{w[16]}<input type="number" min="1" max="999" placeholder={w[17]} value={p.daily??""} onChange={e=>patch({daily:e.target.value?Number(e.target.value):null})}/></label>
 <label><input type="checkbox" checked={!!p.window} onChange={e=>patch({window:e.target.checked?["06:00","12:00"]:null})}/> {w[18]} · {w[33]}</label>
 {p.window?.map((v,i)=><label key={i}>{w[19+i]}<input required type="time" value={v} onChange={e=>patch({window:i?[p.window![0],e.target.value]:[e.target.value,p.window![1]]})}/></label>)}</details>
 <label><input type="checkbox" checked={p.published} onChange={e=>patch({published:e.target.checked})}/> {w[21]}</label>
 <div className="flex flex-wrap gap-3"><button className="primary">{w[busy?35:22]}</button><button className="chip" type="button" onClick={()=>{edit(undefined);say("")}}>{w[23]}</button></div>
 <p role="status">{msg}</p></fieldset></form>
}
