"use client";
import {useState} from "react";
import {useRouter} from "next/navigation";
import {gymSchema,newBranch,labels,type Gym} from "@/lib/gym";
import type {Locale} from "@/lib/i18n/types";
import Image from "next/image";

export function GymSettings({initial,locale,page,go,w}:{page:number;go:(n:number)=>void;w:readonly string[];initial:Gym|null;locale:Locale}){
 const t=labels[locale], router=useRouter();
 const [gym,set]=useState<Gym>(()=>initial??{name:"",color:"#39ff14",phone:"",logo:"",facebook:"",instagram:"",telegram:"",branches:[newBranch()]});
 const [message,notify]=useState(""),[busy,lock]=useState(false);
 const [index,select]=useState(0);
 const b=gym.branches[index]!;
 const patch=(p:Partial<Gym>)=>{set(prev=>({...prev,...p}));notify("")};
 async function logo(file:File){
  lock(true);
  try{
   if(file.size>2097152||!["image/png","image/jpeg","image/webp"].includes(file.type)) throw Error();
   const img=await createImageBitmap(file);
   const canvas=document.createElement("canvas");
   const scale=Math.min(1,256/Math.max(img.width,img.height));
   canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));
   canvas.getContext("2d")!.drawImage(img,0,0,canvas.width,canvas.height);
   img.close();
   patch({logo:canvas.toDataURL("image/webp",0.92)});
  }catch{notify(t[20])}finally{lock(false)}
 }

 function validate(next=false){
  const result=gymSchema.safeParse(gym);
  const issue=result.error?.issues.find(i=>!next||i.path[0]!=="branches");
  if(issue){
   const [key,n,field]=issue.path;
   if(key==="branches"&&typeof n==="number")select(n);
   go(key==="branches"||!key?1:0);
   const names:Record<string,string>={name:t[1],phone:t[2],color:t[3],facebook:"Facebook",instagram:"Instagram",telegram:"Telegram",address:t[8],hours:t[9],lat:t[10],lng:t[11]};
   notify(key==="logo"?w[16]!:!key?t[16]:w[19]+" · "+(names[String(field??key)]??t[5]));
   return null;
  }
  if(next){notify("");go(1)}
  return result.data;
 }
 async function publish(){
  const data=validate();
  if(!data)return;
  lock(true);
  try{
   const res=await fetch("/api/admin/settings",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});
   if(!res.ok)throw Error();
   set(data);notify(t[15]);router.refresh();
  }catch{notify(t[17])}finally{lock(false)}
 }
 const change=(p:Partial<typeof b>)=>patch({branches:gym.branches.map((x,i)=>i===index?{...x,...p}:x)});
 const next=page===0&&!initial;
 return <form className="owner" noValidate onSubmit={e=>{e.preventDefault();if(next)validate(true);else void publish()}}>
 <fieldset disabled={busy}>
 {page===0?<div className="profile">
 <div className="panel space-y-5">
 <label>{t[1]}<input placeholder="Addis Iron Club" value={gym.name} onChange={e=>patch({name:e.target.value})}/></label>
 <label>{t[2]}<input type="tel" placeholder="09… / +251…" value={gym.phone} onChange={e=>patch({phone:e.target.value})}/><small>{w[13]}</small></label>
 <div className="flex flex-wrap items-center gap-5">
 <label className="relative cursor-pointer rounded-lg border px-4 py-3 focus-within:ring-2">{w[15]}<input className="absolute inset-0 size-full cursor-pointer opacity-0" type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{const f=e.target.files?.[0];if(f)void logo(f);e.target.value=""}}/></label>
 <small>PNG / JPEG / WebP · 2 MB</small></div>
 <label className="flex items-center gap-4">{t[3]}<input className="size-10 cursor-pointer" type="color" value={gym.color} onChange={e=>patch({color:e.target.value})}/>{gym.color.toUpperCase()}</label>
 <details open={!!message&&/Facebook|Instagram|Telegram/.test(message)||undefined}><summary className="cursor-pointer">{w[9]}</summary>
 {(["facebook","instagram","telegram"] as const).map((key,i)=><label className="mt-3" key={key}>{["Facebook","Instagram","Telegram"][i]}<input type="url" placeholder="https://…" value={gym[key]} onChange={e=>patch({[key]:e.target.value})}/></label>)}</details>
 </div>
 <div className="panel self-start"><p className="mb-4 text-sm font-semibold">{w[10]}</p>
 <div className="overflow-hidden rounded-xl bg-black text-white">
 <div className="flex gap-3 items-center p-4">
 {gym.logo?<Image src={gym.logo} width={50} height={50} unoptimized alt={t[4]}/>:<span className="rounded p-3 font-bold text-black" style={{background:gym.color}}>{gym.name.slice(0,2).toUpperCase()||"AI"}</span>}
 <div className="min-w-0 break-words"><strong className="font-display text-xl uppercase tracking-wide">{gym.name||"Addis Iron Club"}</strong><p>{gym.phone}</p></div></div>
 <div className="preview-photo" style={{borderBottom:"5px solid "+gym.color}}/></div></div></div>:
 <div className="panel space-y-5">
 <div className="flex gap-2 flex-wrap">{gym.branches.map((x,i)=><button type="button" key={x.id} aria-pressed={i===index} className="chip" onClick={()=>select(i)}>{x.name||t[5]+" "+(i+1)}</button>)}
 <button type="button" className="chip" onClick={()=>{select(gym.branches.length);patch({branches:[...gym.branches,{...newBranch(),phone:gym.phone}]})}}>+ {t[13]}</button></div>
 <div className="grid gap-5 sm:grid-cols-2">{(["name","phone","address","hours","lat","lng"] as const).map((key,j)=>
 <div className={j===4?"contents":""} key={key}>{j===4&&<div className="sm:col-span-2"><strong>{w[17]}</strong><small>{w[18]}</small></div>}
 <label>{t[6+j]}<input placeholder={["Bole","+251…","Bole Road","Mon–Sat 06:00–21:30","8.99","38.78"][j]} value={b[key]} onChange={e=>change({[key]:e.target.value})}/></label></div>)}</div>
 <label><input type="checkbox" checked={b.active} onChange={e=>change({active:e.target.checked})}/> {t[12]}</label>
 {!initial?.branches.some(x=>x.id===b.id)&&gym.branches.length>1&&<button type="button" className="underline" onClick={()=>{select(0);patch({branches:gym.branches.filter(x=>x.id!==b.id)})}}>{t[19]}</button>}
 </div>}
 <div className="mt-5 flex flex-wrap items-center gap-4">
 {page===1&&<button type="button" className="chip" onClick={()=>go(0)}>{w[21]}</button>}
 <button className="primary">{busy?"…":next?w[8]:w[20]}</button><span role="status">{message}</span></div>
 </fieldset></form>
}
