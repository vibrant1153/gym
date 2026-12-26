"use client";
import {useEffect,useRef,useState} from "react";
import {feedbackWords,type Ticket} from "@/lib/feedback";
type Props={locale:keyof typeof feedbackWords};
const field="block w-full mt-1 border border-[var(--border)] bg-[var(--surface-alt)] p-3 rounded-lg";
const button="rounded-lg px-4 py-2 border border-[var(--border)] font-semibold cursor-pointer disabled:opacity-50";
const primary=button+" bg-[var(--brand-accent)] text-[var(--brand-accent-fg)]";
const send=(body:unknown)=>fetch("/api/feedback",{method:"POST",headers:{"Content-Type":"application/json","x-gym-action":"feedback"},body:JSON.stringify(body)});
export function Feedback({locale,member,branch}:Props&{member?:string;branch?:string}){
 const w=feedbackWords[locale],request=useRef("");
 const [busy,wait]=useState(false),[msg,say]=useState("");
 return <details className="panel border border-[var(--border)] rounded-xl p-5">
 <summary className="font-bold cursor-pointer">{w[0]} / {w[1]}</summary>
 <form className="mt-4 space-y-4" onChange={()=>{request.current="";say("")}} onSubmit={async e=>{
 e.preventDefault();if(busy)return;
 const form=e.currentTarget,values=Object.fromEntries(new FormData(form));
 if(!String(values.message).trim()){say(w[6]!);return}
 request.current ||= crypto.randomUUID();
 wait(true);say("");
 try{
 const res=await send({...values,member,request:request.current});
 if(!res.ok){say(w[res.status===429?21:6]!);return}
 form.reset();request.current="";say(w[5]!);
 }catch{say(w[6]!)}finally{wait(false)}
 }}>
 <p className="text-sm">{w[17]}</p>
 <fieldset disabled={busy} className="grid gap-4 sm:grid-cols-2">
 <label>{w[19]}<select name="kind" className={field}><option value="feedback">{w[0]}</option><option value="complaint">{w[1]}</option></select></label>
 <label>{w[18]}<select name="scope" className={field}><option value="gym">{w[2]}</option>{branch&&<option value="branch">{branch}</option>}</select></label>
 <label className="sm:col-span-2">{w[3]}<textarea className={field} required name="message" maxLength={1500} rows={4}/></label>
 </fieldset>
 <button className={primary} disabled={busy}>{busy?"…":w[4]}</button>
 <p role="status">{msg}</p>
 </form></details>;
}
const states=["unread","read","resolved"] as const;
export function Inbox({locale}:Props){
 const w=feedbackWords[locale];
 const [rows,set]=useState<Ticket[]>(),[version,reload]=useState(0),[filter,choose]=useState(""),[error,fail]=useState(""),[busy,wait]=useState(false);
 useEffect(()=>{
 const c=new AbortController();
 fetch("/api/feedback",{cache:"no-store",signal:c.signal}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(data=>{if(!c.signal.aborted)set(data)}).catch(()=>{if(!c.signal.aborted)fail(w[16]!)});
 return ()=>c.abort();
 },[version,w]);
 async function change(id:string,action:"read"|"resolved"){
 wait(true);fail("");
 try{
 if(!(await send({id,action})).ok)throw Error();
 set(old=>old?.map(r=>r.id===id?{...r,status:action}:r));
 }catch{fail(w[6]!)}finally{wait(false)}
 }
 const visible=rows?.filter(t=>!filter||filter===t.status);
 return <section className="space-y-4" aria-busy={busy}>
 <div className="flex gap-3 items-center flex-wrap">
 <select className={button+" bg-[var(--surface)]"} aria-label={w[20]} value={filter} onChange={e=>choose(e.target.value)}>
 <option value="">{w[13]} ({rows?.length??0})</option>
 {states.map((s,i)=><option key={s} value={s}>{w[i+8]} ({rows?.filter(r=>r.status===s).length??0})</option>)}
 </select>
 <button disabled={busy} className={button} onClick={()=>{fail("");set(undefined);reload(n=>n+1)}}>{w[15]}</button></div>
 <p role="status">{error||(!rows?"…":!visible?.length?w[14]:"")}</p>
 {visible?.map(t=><article key={t.id} className="panel space-y-3 wrap-anywhere">
 <header className="flex flex-wrap items-center gap-2">
 <strong>{w[t.kind==="complaint"?1:0]} · {t.branch||w[2]}</strong>
 <span className="text-sm rounded-full bg-[var(--surface-alt)] px-3 py-1">{w[8+states.indexOf(t.status)]}</span>
 <time className="sm:ml-auto text-sm" dateTime={t.at}>{new Date(t.at).toLocaleString(locale,{timeZone:"Africa/Addis_Ababa",dateStyle:"medium",timeStyle:"short"})}</time></header>
 <p className="text-sm">{t.name} · {t.code}{t.assisted?" · "+w[7]:""}</p>
 <p className="whitespace-pre-wrap">{t.message}</p>
 <div className="flex gap-2 flex-wrap">
 {t.status==="unread"&&<button className={button} disabled={busy} onClick={()=>change(t.id,"read")}>{w[11]}</button>}
 {t.status!=="resolved"&&<button className={primary} disabled={busy} onClick={()=>change(t.id,"resolved")}>{w[12]}</button>}
 </div></article>)}
 </section>
}
