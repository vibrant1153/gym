"use client";
import {useState} from "react";
import {copy,templates,type Language,type Kind} from "@/lib/telegram-copy";

type Settings={hour:number;days:number[];messages:Record<Language,Record<Kind,string>>};
type Info={ready:boolean;linked:boolean;language?:Language;settings?:Settings};
const field="block border rounded-lg p-3 w-full bg-[var(--surface)]";
const button="cursor-pointer rounded-lg border px-4 py-2 disabled:opacity-50";
export function Telegram({locale,admin,member}:{locale:Language;admin?:boolean;member?:string}){
 const w=copy[locale];
 const [info,set]=useState<Info>(),[lang,choose]=useState(locale),[kind,pick]=useState<Kind>("reminder");
 const [url,link]=useState(""),[msg,say]=useState(""),[busy,wait]=useState(false),[days,change]=useState("");
 const path="/api/telegram"+(member?"?member="+member:"");
 const s=info?.settings;
 async function request(action="",consent=false){
 wait(true);say("");
 try{
 if(action){
 const r=await fetch(path,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action,lang,consent,settings:action==="save"?{...s,days:days.trim()?days.trim().split(/[,\s]+/).map(Number):[]}:undefined})});
 if(!r.ok)throw Error();
 link((await r.json()).url??"");
 if(action==="invite")return;
 say(w[action==="unlink"?16:13]!);
 }
 const r=await fetch(path,{cache:"no-store"});
 if(!r.ok)throw Error();
 const data:Info=await r.json();
 set(data);choose(data.language??locale);change(data.settings?.days.join(", ")??"");
 if(data.linked)link("");
 }catch{say(w[11]!)}finally{wait(false)}
 }
 const body=<div className="space-y-4 py-3">
 {info&&!info.ready&&<p>{w[10]}</p>}
 {info&&(info.ready||admin||info.linked)&&<select className="border rounded-lg p-2" aria-label="Telegram" value={lang} onChange={e=>choose(e.target.value as Language)}><option value="en">English</option><option value="am">አማርኛ</option><option value="om">Afaan Oromoo</option></select>}
 {info?.linked?<div className="flex gap-3 items-center flex-wrap"><strong>✓ {w[8]}</strong><button type="button" className={button} disabled={busy} onClick={()=>request("language")}>{w[5]}</button><button type="button" disabled={busy} className={button} onClick={()=>request("unlink")}>{w[2]}</button></div>:
 info?.ready&&(!url?<div className="space-y-3">
 <p>{member?w[14]:w[9]}</p>
 <button type="button" disabled={busy} className={button} onClick={()=>request("invite",true)}>{member?w[7]:w[1]}</button>
 </div>:<div className="space-y-3"><p>{w[6]}</p>{member?<input className={field} readOnly value={url} onFocus={e=>e.target.select()}/>:<a className="underline" href={url} target="_blank" rel="noreferrer">{w[1]}</a>}
 <div className="flex gap-3"><button type="button" className={button} disabled={busy} onClick={()=>request()}>{w[15]}</button><button type="button" className={button} disabled={busy} onClick={()=>request("unlink")}>{w[2]}</button></div></div>)}
 {s&&<details><summary className="cursor-pointer font-bold">{w[3]}</summary>
 <form className="space-y-4 mt-4" onSubmit={e=>{e.preventDefault();void request("save")}}>
 <div className="grid sm:grid-cols-2 gap-4"><label>{w[4]}<input className={field} type="number" required min={0} max={23} value={s.hour} onChange={e=>set({...info!,settings:{...s,hour:Number(e.target.value)}})}/></label>
 <label>{w[12]}<input className={field} value={days} placeholder="7, 3, 1" onChange={e=>change(e.target.value)}/></label></div>
 <select className={field} aria-label={w[3]} value={kind} onChange={e=>pick(e.target.value as Kind)}>{Object.keys(templates.en).map(k=><option key={k} value={k}>{templates[lang][k as Kind]}</option>)}</select>
 <textarea className={field} aria-label={lang} rows={3} required maxLength={700} value={s.messages[lang][kind]} onChange={e=>set({...info!,settings:{...s,messages:{...s.messages,[lang]:{...s.messages[lang],[kind]:e.target.value}}}})}/>
 <button className={button} disabled={busy}>{w[5]}</button></form></details>}
 <p role="status">{busy?"…":msg}</p>
 {msg===w[11]&&<button type="button" className={button} onClick={()=>request()}>{w[15]}</button>}
 </div>;
 return <details open={admin} onToggle={e=>{if(e.currentTarget.open&&!info&&!busy)void request()}} className="panel rounded-xl border border-[var(--border)] p-5"><summary className="cursor-pointer font-bold">{w[0]}</summary>{body}</details>;
}
