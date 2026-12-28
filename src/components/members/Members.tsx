"use client";
import {Cards} from "./Card";
import {Payments} from "./Payments";
import {useState,useEffect} from "react";
import Image from "next/image";
import {Feedback} from "./Feedback";
import {Telegram} from "./Telegram";
import {words,canLink,statusIndex,type Member,type Details} from "@/lib/members";
import {Register,field,type Choices} from "./Register";
import type {Locale} from "@/lib/i18n/types";
import {filters,copy,useDirectory} from "../admin/Operations";
import {matches} from "@/lib/operations";
export function Members({locale,target,mode=""}:{mode?:string;locale:Locale;target?:{id:string;renew:boolean}}){
 const w=words[locale];
 const [data,set]=useState<{rows:Member[];choices:Choices}>(),[q,search]=useState(""),[key,filter]=useState(mode==="add"?"all":mode||"all");
 const options=filters(locale),c=copy[locale].split("|");
 const dir=useDirectory(true);
 const [adding,add]=useState(mode==='add'),[current,show]=useState<{m:Member;d:Details}>(),[msg,say]=useState(""),[busy,wait]=useState(false);
 async function load(){
 const r=await fetch("/api/members");
 if(!r.ok)throw Error();
 return r.json();
 }
 useEffect(()=>{let live=true;void load().then(async x=>{if(live)set(x);const m=target&&x.rows.find((r:Member)=>r.id===target.id);if(m){const res=await fetch("/api/members?id="+m.id);if(!res.ok)throw Error();const d=await res.json();if(live)show({m,d})}}).catch(()=>{if(live)say(w[39])});return ()=>{live=false}},[w,target]);
 function back(){show(undefined);add(false);say("")}
 async function saved(){
 back();dir.reload();say(w[49]);await load().then(set).catch(()=>say(w[39]));
 }
 async function view(m:Member){
 wait(true);say("");
 try{const r=await fetch("/api/members?id="+m.id);if(!r.ok)throw Error();show({m,d:await r.json()})}
 catch{say(w[39])}finally{wait(false)}
 }
 async function act(action:string,form?:FormData){
 wait(true);
 try{
 const r=await fetch("/api/members?staff",{method:"POST",headers:{"Content-Type":"application/json","x-gym-form":"1"},body:JSON.stringify({id:current?.m.id,action,password:form?.get("password"),verified:form?.has("verified")})});
 if(!r.ok)return say(w[(await r.json()).error as number]??w[39]);
 await saved();
 }catch{say(w[39])}finally{wait(false)}
 }
 if(!data)return <p>{msg||"…"}</p>;
 const index=new Map(dir.data?.rows.map(x=>[x.id,x]));
 const rows=data.rows.filter(m=>(key==="all"||(index.has(m.id)&&matches(index.get(m.id)!,key)))&&[m.full_name,m.phone_e164,m.member_code,"0"+m.phone_e164.slice(4)].join(" ").toLowerCase().includes(q.trim().toLowerCase()));
 const m=current?.m,d=current?.d;
 return <section className="panel space-y-4">
 {(adding||current)&&<button disabled={busy} className="chip" onClick={back}>← {w[23]}</button>}
 <p role="status">{msg}</p>
 {adding?<Register locale={locale} choices={data.choices} done={saved}/>:m&&d?<div className="max-w-lg space-y-4 wrap-anywhere">
 <Image unoptimized alt={m.full_name} width={180} height={210} src={d.photo} className="max-h-56 rounded-lg object-contain"/>
 <h2 className="text-xl font-bold">{m.full_name}</h2><p>{m.phone_e164} · {m.member_code}</p>
 {["approved","active"].includes(m.status)?<Payments renew={target?.id===m.id&&target.renew} key={m.id} locale={locale} m={m} d={d} choices={data.choices}/>:<strong>{w[statusIndex[m.status]]}</strong>}<p>{d.branch} · {d.plan}</p><p>{w[43]} · {m.joined_addis_date}</p>
 {["active","approved"].includes(m.status)&&<Cards key={m.id} locale={locale} id={m.id} admin/>}
 {[d.gender,d.birth,d.address,d.emergency].map((v,i)=>v&&<p key={i}>{w[11+i]} · {v}</p>)}
 {m.status==="pending"&&<div className="flex gap-3"><button className="primary" disabled={busy} onClick={()=>act("approve")}>{w[21]}</button><button disabled={busy} className="chip" onClick={()=>act("reject")}>{w[22]}</button></div>}
 {!m.identity_user_id&&["approved","active","suspended"].includes(m.status)&&<Feedback key={"feedback"+m.id} member={m.id} branch={d.branch} locale={locale}/>}
 {!m.identity_user_id&&["approved","active"].includes(m.status)&&<Telegram key={m.id} member={m.id} locale={locale}/>}
 {canLink(m)&&<details><summary className="cursor-pointer">{w[27]}</summary><form className="mt-4 space-y-4" onSubmit={e=>{e.preventDefault();void act("link",new FormData(e.currentTarget))}}>
 <label><input required type="checkbox" name="verified"/> {w[26]}</label>
 <label className="block">{w[15]}<input required minLength={10} type="password" autoComplete="new-password" name="password" className={field}/></label>
 <button disabled={busy} className="primary">{w[27]}</button></form></details>}
 </div>:<>
 <div className="flex flex-wrap items-end gap-3"><input aria-label={w[24]} type="search" value={q} onChange={e=>search(e.target.value)} placeholder={w[24]} className={field+" max-w-sm"}/>
 <select className="chip" aria-label={w[0]} value={key} onChange={e=>filter(e.target.value)}>{Object.entries(options).map(([k,label])=><option key={k} value={k}>{label}</option>)}</select>
 <button className="chip" aria-pressed={key==="pending"} onClick={()=>filter(key==="pending"?"all":"pending")}>{w[18]} ({data.rows.filter(x=>x.status==="pending").length})</button>
 <button disabled={busy} className="primary" onClick={()=>{say("");add(true)}}>{w[2]}</button></div>
 {key==="inactive"&&<p>{c[23]}</p>}{key==="soon"&&<p>{c[24]}</p>}
 {dir.error&&<button onClick={dir.reload}>{c[21]} · {c[22]}</button>}
 {key!=="all"&&!dir.data&&!dir.error&&<p>…</p>}
 <Cards rows={rows} locale={locale}/>
 {!rows.length&&(key==='all'||dir.data)&&<p className="hint">{w[25]}</p>}
 {rows.map(row=><button key={row.id} disabled={busy} onClick={()=>view(row)} className="flex w-full flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] py-4 text-left hover:text-[var(--brand-accent-text)]"><span className="min-w-0 wrap-anywhere">{row.full_name}<small>{row.phone_e164} · {row.member_code}</small></span><span>{index.has(row.id)?options[index.get(row.id)!.soon?"soon":index.get(row.id)!.status]:w[statusIndex[row.status]]} →</span></button>)}</>}
 </section>
}
