"use client";
import {useEffect,useState} from "react";
import Image from "next/image";
import {blankItem,categories,equipmentWords,itemSchema,localized,youtube,type Item} from "@/lib/equipment";
import {demoItems} from "@/lib/equipment-demo";
import type {Locale} from "@/lib/i18n/types";

type Branch={id:string;name:string;active:boolean};
export function EquipmentEditor({locale}:{locale:Locale}){
 const w=equipmentWords[locale];
 const [data,set]=useState<{items:Item[];branches:Branch[]}>(),[templates]=useState(demoItems);
 const [item,edit]=useState<Item>(),[sample,samples]=useState(false),[q,search]=useState("");
 const [lang,translate]=useState<Locale>("en"),[busy,lock]=useState(false),[message,say]=useState("");
 useEffect(()=>{
 let active=true;
 fetch("/api/admin/equipment",{cache:"no-store"}).then(async r=>{
 if(!r.ok)throw Error();const result=await r.json();if(active)set(result);
 }).catch(()=>{if(active)say(w[30])});
 return ()=>{active=false}
 },[w]);
 if(!data)return <p role="status">{message||"…"}</p>;
 const {items,branches}=data;
 const demo=sample;
 const rows=(demo?templates:items).filter(x=>[localized(x,locale).name,x.category,x.text.en.name].join(" ").toLowerCase().includes(q.trim().toLowerCase()));
 function start(x:Item){translate("en");say("");edit(x)}
 function patch(value:Partial<Item>){edit(prev=>prev&&{...prev,...value});say("")}
 async function save(x:Item){
 const parsed=itemSchema.safeParse(x);
 if(!parsed.success){say(x.video&&!youtube(x.video)?w[54]:w[55]);return}
 lock(true);
 try{
 const res=await fetch("/api/admin/equipment",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify(parsed.data)});
 if(!res.ok){say(res.status===409?w[43]:w[30]);return}
 set({items:await res.json(),branches});edit(undefined);say(w[29]);samples(false);search("");
 }catch{say(w[30])}finally{lock(false)}
 }
 async function upload(file:File,replace?:number){
 if(!item)return;
 lock(true);
 try{
 const form=new FormData();form.append("file",file);
 const r=await fetch("/api/admin/media/upload",{method:"POST",body:form});
 if(!r.ok)throw Error();
 const photos=item.photos.slice();photos[replace??photos.length]=(await r.json()).imageUrl;patch({photos});
 }catch{say(w[47])}finally{lock(false)}
 }
 function picker(i?:number){
 return <label className="relative inline-block cursor-pointer overflow-hidden rounded border border-[var(--border)] px-3 py-2 focus-within:ring-2">{i===undefined?"+ "+w[35]:w[53]+" ↻"}
 <input className="absolute inset-0 cursor-pointer opacity-0" type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{const file=e.target.files?.[0];if(file)void upload(file,i);e.target.value=""}}/></label>
 }
 const status=<p role="status" className="text-sm">{busy?"…":message}</p>;
 return <fieldset className="owner panel space-y-5" disabled={busy}>
 {!item?<><div className="flex flex-wrap items-center gap-2">
 <button className="primary" onClick={()=>start(blankItem())}>+ {w[16]}</button>
 <button className="chip" aria-pressed={demo} onClick={()=>{samples(!demo);search("")}}>{demo?w[46]:w[45]}</button>
 <a className="ml-auto underline" href="/equipment" target="_blank" rel="noopener">{w[0]} ↗</a>
 </div>
 <input type="search" placeholder={w[1]} aria-label={w[1]} value={q} onChange={e=>search(e.target.value)}/>
 {status}
 {!rows.length&&<p>{q?w[58]:w[42]}</p>}
 {rows.map(x=><div className="flex flex-wrap items-center gap-3 border-b border-[var(--border)] pb-4" key={x.slug}>
 <Image unoptimized src={x.photos[0]!} width={74} height={65} className="h-16 rounded object-cover" alt=""/>
 <div className="min-w-0 flex-1 break-words"><strong>{localized(x,locale).name}</strong>
 <small>{x.category} · {demo?w[45]:x.archived?w[32]:x.maintenance?w[24]:x.published?w[38]:w[39]}</small></div>
 <button className="chip" onClick={()=>start(demo?{...x,slug:crypto.randomUUID(),quantity:1}:x)}>{demo?w[34]:w[17]}</button></div>)}
 </>:<>
 <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-bold">{item.text.en.name||w[16]}</h2>
 <button className="underline" onClick={()=>{edit(undefined);say("")}}>{w[28]}</button></div>
 <div className="flex flex-wrap items-center gap-4">
 {item.photos.map((src,i)=><div key={i} className="max-w-full space-y-2">
 <Image src={src} unoptimized width={160} height={135} alt={w[53]+" "+(i+1)} className="h-32 rounded object-contain"/>
 <div className="flex gap-2 text-sm">{picker(i)}<button onClick={()=>patch({photos:item.photos.filter((_,j)=>i!==j)})}>{w[36]}</button></div>
 {i>0&&<button className="underline" onClick={()=>patch({photos:[src,...item.photos.filter((_,j)=>j!==i)]})}>{w[37]}</button>}
 </div>)}
 {item.photos.length<6&&picker()}</div>
 <div className="flex flex-wrap gap-2">{(["en","am","om"] as const).map((l,j)=><button className="chip" key={l} aria-pressed={lang===l} onClick={()=>translate(l)}>{["English","አማርኛ","Afaan Oromoo"][j]}</button>)}</div>
 <div className="grid gap-4 md:grid-cols-2">
 {(["name","muscles","description","instructions"] as const).map((key,i)=>{
 const props={value:item.text[lang][key],placeholder:item.text.en[key]|| (key==="muscles"?"Back, Arms":""),onChange:(e:React.ChangeEvent<HTMLInputElement|HTMLTextAreaElement>)=>patch({text:{...item.text,[lang]:{...item.text[lang],[key]:e.target.value}}})};
 return <label key={key}>{w[[18,40,19,13][i]!]}{i<2?<input maxLength={90} {...props}/>:<textarea rows={3} maxLength={1200} {...props}/>}</label>})}
 <label>{w[2]}<input maxLength={90} list="gear-categories" value={item.category} onChange={e=>patch({category:e.target.value})}/></label>
 <datalist id="gear-categories">{[...new Set([...categories,...items.map(x=>x.category)])].map(c=><option key={c}>{c}</option>)}</datalist>
 <label>{w[12]}<input type="number" min={0} max={9999} value={Number.isNaN(item.quantity)?"":item.quantity} onChange={e=>patch({quantity:e.target.valueAsNumber})}/></label>
 <label>{w[4]}<select value={item.branch} onChange={e=>patch({branch:e.target.value})}><option value="">{w[31]}</option>{branches.map(b=><option key={b.id} value={b.id} disabled={!b.active}>{b.name}</option>)}</select></label>
 <label>{w[21]}<input type="url" placeholder="https://youtu.be/…" value={item.video} onChange={e=>patch({video:e.target.value})}/></label>
 </div>
 <details><summary className="cursor-pointer">{w[51]} · {w[52]}</summary>
 {(["safety","secondary"] as const).map((k,i)=><label key={k}>{w[51+i]}<textarea rows={2} maxLength={i?90:1200} value={item.text[lang][k]} onChange={e=>patch({text:{...item.text,[lang]:{...item.text[lang],[k]:e.target.value}}})}/></label>)}</details>
 <details><summary className="cursor-pointer">{w[23]}</summary>
 <label className="my-3"><input type="checkbox" checked={item.maintenance} onChange={e=>patch({maintenance:e.target.checked})}/> {w[24]}</label>
 <label>{w[56]}<textarea maxLength={1200} value={item.notes} onChange={e=>patch({notes:e.target.value})}/></label></details>
 <div className="flex flex-wrap gap-5">
 <label><input type="checkbox" checked={item.available} onChange={e=>patch({available:e.target.checked})}/> {w[6]}</label>
 <label><input type="checkbox" disabled={item.archived} checked={item.published} onChange={e=>patch({published:e.target.checked})}/> {w[22]}</label></div>
 <div className="sticky bottom-0 flex flex-wrap items-center gap-3 bg-[var(--surface)] py-3">
 <button className="primary" onClick={()=>save(item)}>{w[27]}</button>
 {items.some(i=>i.slug===item.slug)&&<button className="chip" onClick={()=>{if(confirm(w[item.archived?26:25]+"?"))void save({...item,archived:!item.archived,published:false})}}>{w[item.archived?26:25]}</button>}{status}</div>
 </>}
 </fieldset>
}
