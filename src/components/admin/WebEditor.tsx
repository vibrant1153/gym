"use client";
import {EquipmentEditor} from "./EquipmentEditor";
import {equipmentWords} from "@/lib/equipment";
import {useState,useEffect,type ReactNode} from "react";
import {useRouter} from "next/navigation";
import Image from "next/image";
import {getDictionary} from "@/lib/i18n/dictionaries";
import type {Locale} from "@/lib/i18n/types";
import {copyKeys,newEntry,local,words,siteSchema,type Site,type Entry,type SectionPage} from "@/lib/website";

export function WebEditor({locale,media}:{locale:Locale;media:ReactNode}){
 const [tab,select]=useState(0),[visited,visit]=useState(false),w=words[locale];
 return <><div className="mb-5 flex flex-wrap gap-2">{[w[1],w[2],equipmentWords[locale][0]].map((name,i)=><button key={i} type="button" className="chip" aria-pressed={tab===i} onClick={()=>{select(i);if(i===2)visit(true)}}>{name}</button>)}</div>
 <div hidden={tab!==1}>{media}</div><div hidden={tab!==0}><Pages locale={locale}/></div>
 <div hidden={tab!==2}>{visited&&<EquipmentEditor locale={locale}/>}</div></>
}

function Pages({locale}:{locale:Locale}){
 const [site,set]=useState<Site>(),[slug,choose]=useState("home"),[lang,translate]=useState(locale);
 const [expanded,expand]=useState("");
 const [message,say]=useState(""),[busy,lock]=useState(false),[part,focus]=useState(0);
 const w=words[locale],router=useRouter();
 useEffect(()=>{
 let active=true;
 fetch("/api/admin/website",{cache:"no-store"}).then(async r=>{
  if(!r.ok)throw Error();
  const data=siteSchema.parse(await r.json());if(active)set(data);
 }).catch(()=>{if(active)say(w[17])});
 return ()=>{active=false}
 },[w]);
 if(!site)return <p role="status">{message||"…"}</p>;
 const model=site;
 const index=model.pages.findIndex(p=>p.slug===slug),page=model.pages[index];
 const base=getDictionary(lang).landing;
 function update(fn:(draft:Site)=>void){
  set(prev=>{const copy=structuredClone(prev!);fn(copy);return copy});say("");
 }
 function patch(fn:(page:SectionPage)=>void){update(d=>fn(d.pages[index]!))}
 function shift<T>(items:T[],i:number,delta:number){items.splice(i+delta,0,...items.splice(i,1))}
 function arrows(i:number,n:number,move:(delta:number)=>void){
  return <span className="inline-flex gap-1"><button className="chip" aria-label={w[33]} disabled={!i} onClick={()=>move(-1)}>↑</button><button className="chip" aria-label={w[34]} disabled={i===n-1} onClick={()=>move(1)}>↓</button></span>
 }
 async function save(publish=false,preview=false){
  lock(true);say("");
  try{
   const response=await fetch("/api/admin/website",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({site:model,publish})});
   if(!response.ok){say(response.status===409?w[37]:response.status===422?w[30]:w[17]);return}
   say(publish?w[19]:w[16]);
   if(preview)router.push((page?.visible?"/"+slug:"/")+"?preview=1");
   if(publish)router.refresh();
  }catch{say(w[17])}finally{lock(false)}
 }
 function fields(item:SectionPage|Entry,i?:number){
  const change=(f:(obj:SectionPage|Entry)=>void)=>patch(p=>f(i===undefined?p:p.blocks[i]!));
  return <div className="space-y-4">
  <label>{w[9]}<input maxLength={120} value={item.texts[lang].title} placeholder={item.texts.en.title} onChange={e=>{const value=e.target.value;change(x=>x.texts[lang].title=value)}}/></label>
  <label>{w[10]}<textarea rows={3} maxLength={2500} placeholder={item.texts.en.body} value={item.texts[lang].body} onChange={e=>{const value=e.target.value;change(x=>x.texts[lang].body=value)}}/></label>
  {(slug!=="faq"||i===undefined)&&<div className="flex flex-wrap items-center gap-3">
  {item.image&&<Image unoptimized width={118} height={72} src={item.image} alt={local(item.texts,lang).title} className="h-20 object-cover"/>}
  <label>{w[25]}<input className="block max-w-full py-2" type="file" accept="image/png,image/jpeg,image/webp" onChange={async e=>{
   const file=e.target.files?.[0];if(!file)return;
   const data=new FormData();data.append("file",file);lock(true);
   try{const res=await fetch("/api/admin/media/upload",{method:"POST",body:data});if(!res.ok)throw Error();
    const {imageUrl}=await res.json();change(x=>x.image=imageUrl);
   }catch{say(w[17])}finally{lock(false)}
  }}/></label>
  {item.image&&<button className="underline" onClick={()=>change(x=>x.image="")}>{w[13]}</button>}</div>}
  </div>
 }
 const groups=[["heroEyebrow","ctaPrimary"],copyKeys.slice(2,11),copyKeys.slice(11,17),copyKeys.slice(17)] as const;
 return <fieldset className="owner panel space-y-5" disabled={busy}>
 <div className="flex flex-wrap gap-4">
 <label>{w[18]}<select value={slug} onChange={e=>{choose(e.target.value);say("")}}>
 <option value="home">{w[3]}</option>{model.pages.map(p=><option key={p.slug} value={p.slug}>{local(p.texts,locale).title||p.slug}</option>)}</select></label>
 <label>{w[28]}<select value={lang} onChange={e=>translate(e.target.value as Locale)}><option value="en">English</option><option value="am">አማርኛ</option><option value="om">Afaan Oromoo</option></select></label>
 </div>
 {page?<div key={page.slug} className="space-y-5">
 <div className="flex flex-wrap gap-4 items-center"><label><input type="checkbox" checked={page.visible} onChange={()=>patch(p=>p.visible=!p.visible)}/> {w[8]}</label>
 {arrows(index,model.pages.length,d=>update(s=>shift(s.pages,index,d)))}</div>
 {fields(page)}
 {page.blocks.map((b,i)=><details key={b.id} className="rounded-lg border border-[var(--border)] p-4" open={expanded===b.id} onToggle={e=>{if(e.currentTarget.open)expand(b.id);else expand(old=>old===b.id?"":old)}}>
 <summary className="cursor-pointer font-bold">{i+1}. {local(b.texts,lang).title||w[11]}</summary>
 <div className="my-4 flex flex-wrap gap-4 items-center">
 {arrows(i,page.blocks.length,d=>patch(p=>shift(p.blocks,i,d)))}
 <label><input type="checkbox" checked={b.visible} onChange={()=>patch(p=>p.blocks[i]!.visible=!b.visible)}/> {w[12]}</label>
 <button className="underline" onClick={()=>{if(confirm(w[13]+"?"))patch(p=>p.blocks.splice(i,1))}}>{w[13]}</button>
 </div>{fields(b,i)}
 {["announcements","promotions"].includes(slug)&&<div className="mt-3 flex flex-wrap gap-4">{(["start","end"] as const).map((k,j)=><label key={k}>{w[14+j]}<input type="date" value={b[k]} onChange={e=>{const v=e.target.value;patch(p=>p.blocks[i]![k]=v)}}/></label>)}</div>}
 </details>)}
 <button className="chip" onClick={()=>{const entry=newEntry();expand(entry.id);patch(p=>p.blocks.push(entry))}}>+ {w[11]}</button>
 </div>:<>
 <label>{w[26]}<select value={part} onChange={e=>focus(Number(e.target.value))}>{[base.heroEyebrow,base.navPrograms,base.navCoaching,base.navHours].map((name,i)=><option key={i} value={i}>{name}</option>)}</select></label>
 {part===0&&<label>{w[23]}<select value={model.home.target} onChange={e=>{const key=e.target.value;update(d=>d.home.target=key as Site["home"]["target"])}}>
 {model.home.sections.filter(s=>s.visible).map(s=><option key={s.id} value={s.id}>{s.id}</option>)}
 <option value="login">{getDictionary(locale).auth.loginLink}</option>
 {model.pages.filter(p=>p.visible).map(p=><option key={p.slug} value={p.slug}>{local(p.texts,locale).title}</option>)}</select></label>}
 {groups[part]?.map(k=><label key={k} className="mb-3">{base[k]}<input value={model.home.copy[lang][k]??base[k]} onChange={e=>{const v=e.target.value;update(s=>{if(v)s.home.copy[lang][k]=v;else delete s.home.copy[lang][k]})}}/></label>)}
 {model.home.sections.map((s,i)=><div key={s.id} className="flex gap-4 items-center">{arrows(i,3,d=>update(m=>shift(m.home.sections,i,d)))}<label><input type="checkbox" checked={s.visible} onChange={()=>update(m=>m.home.sections[i]!.visible=!s.visible)}/> {base[s.id==="hours"?"navHours":s.id==="programs"?"navPrograms":"navCoaching"]}</label></div>)}
 </>}
 <div className="sticky bottom-0 flex flex-wrap items-center gap-2 border-t border-[var(--border)] bg-[var(--surface)] py-3">
 <button className="chip" onClick={()=>save()}>{w[5]}</button>
 <button className="chip" onClick={()=>save(false,true)}>{w[6]}</button>
 <button className="primary" onClick={()=>{if(confirm(w[29]))void save(true)}}>{w[7]}</button>
 <span role="status">{busy?"…":message}</span></div>
 </fieldset>
}
