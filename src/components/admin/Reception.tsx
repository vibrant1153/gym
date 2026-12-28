"use client";
import {useEffect,useRef,useState} from "react";
import Image from "next/image";
import type {Locale} from "@/lib/i18n/types";
import {words} from "@/lib/members";
import type {assess} from "@/lib/attendance";
import {useGym} from "@/components/GymProvider";
import {dates} from "../members/Receipt";
export const reception={
en:["Active","Expiring soon","Expired","Pending payment","Suspended","Frozen","Wrong branch","Daily limit reached","Outside plan hours","Reception","Start camera","Stop camera","Scan or paste QR code","Check","Invalid or replaced card","Camera unavailable. Use the scanner field.","Confirm entry","Deny","View profile","Renew","Entry confirmed","Entry denied","Last entry","Visits today","At this branch","Balance","Sound","Check the photo before confirming","Transfer pending","Scan again","Visits left","No active branch","Muted","Scan failed. Check connection and retry."],
am:["ንቁ","ሊያበቃ ነው","አብቅቷል","ክፍያ በመጠባበቅ","ታግዷል","ቆሟል","የተለየ ቅርንጫፍ","የቀን ገደብ ሞልቷል","ከሰዓት ውጭ","መቀበያ","ካሜራ ክፈት","ካሜራ ዝጋ","QR አንብብ","ፈትሽ","ልክ ያልሆነ ካርድ","ካሜራ አይሰራም። ኮድ ያስገቡ።","መግቢያ አረጋግጥ","ከልክል","መገለጫ","አድስ","ገብቷል","ተከልክሏል","የመጨረሻ መግቢያ","ዛሬ","በዚህ ቅርንጫፍ","ቀሪ","ድምፅ","ፎቶውን ያረጋግጡ","ዝውውር በመጠባበቅ","እንደገና ያንብቡ","ቀሪ ጉብኝት","ንቁ ቅርንጫፍ የለም","ዝም","እንደገና ይሞክሩ"],
om:["Hojii irra","Xumuramuuf","Yeroon darbe","Kaffaltii eega","Dhaabbate","Cufame","Damee biraa","Daangaa guyyaa","Sa’aatii ala","Simannaa","Kaameraa bani","Kaameraa cufi","QR dubbisi","Ilaali","Kaardii dogoggoraa","Kaameraan hin jiru. Koodii galchi.","Seensa mirkaneessi","Dhoorki","Galmee ilaali","Haaromsi","Seene","Dhoorkame","Seensa darbe","Har’a","Damee kana","Haftee","Sagalee","Suuraa mirkaneessi","Dabarsa eega","Irra deebi’i","Daawwannaa hafan","Dameen hin jiru","Sagalee hin qabu","Irra deebi’i"]
};
type Result=ReturnType<typeof assess>&{id:string;name:string;photo:string;code:string;pending:boolean};
function Manual({locale,scan}:{locale:Locale;scan:(token:string)=>void}){
 const [rows,set]=useState<import("@/lib/members").Member[]>(),[q,search]=useState(""),[error,fail]=useState(""),[busy,wait]=useState(false);
 const w=words[locale];
 async function lookup(id?:string){
 wait(true);fail("");
 try{
 const res=id?await fetch("/api/cards",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id,action:"get"})}):await fetch("/api/members");
 if(!res.ok)throw Error();
 const data=await res.json();
 if(!id)set(data.rows);
 else if(data.token)scan(data.token);
 else fail(reception[locale][14]!);
 }catch{fail(w[39])}finally{wait(false)}
 }
 const found=rows?.filter(m=>[m.full_name,m.phone_e164,"0"+m.phone_e164.slice(4),m.member_code].some(x=>x.toLowerCase().includes(q.trim().toLowerCase()))).slice(0,8);
 return <details onToggle={e=>{if(e.currentTarget.open&&!rows)void lookup()}}>
 <summary className="chip cursor-pointer">{{en:"Manual check-in",am:"በእጅ መመዝገብ",om:"Galmee harkaa"}[locale]}</summary>
 <input className="chip w-full" type="search" placeholder={w[24]} aria-label={w[24]} value={q} onChange={e=>search(e.target.value)}/>
 {error&&<p role="alert">{error}</p>}
 {q.trim()&&found?.map(m=><button className="ops-row" disabled={busy} key={m.id} onClick={()=>lookup(m.id)}>{m.full_name} · {m.member_code}</button>)}
 {q.trim()&&found?.length===0&&<p>{w[25]}</p>}
 </details>
}
export function Reception({locale,open}:{locale:Locale;open:(id:string,renew:boolean)=>void}){
 const branches=useGym()?.branches??[],t=reception[locale],w=words[locale];
 const [branch,select]=useState(branches[0]?.id??""),[r,set]=useState<Result>(),[busy,wait]=useState(false),[msg,say]=useState(0),[camera,show]=useState(false),[sound,enable]=useState(false);
 const [demoCount,count]=useState(0),[demoLast,stamp]=useState<string>();
 const demo=process.env.NODE_ENV==="development"&&!branch;
 const fromCamera=useRef(false);
 const video=useRef<HTMLVideoElement>(null),audio=useRef<HTMLAudioElement>(null),field=useRef<HTMLInputElement>(null),gen=useRef(0),lock=useRef(false),scan=useRef({request:"",token:""});
 function stop(){gen.current++;(video.current?.srcObject as MediaStream|null)?.getTracks().forEach(x=>x.stop());show(false)}
 useEffect(()=>{const v=video.current,session=gen;return ()=>{session.current++;(v?.srcObject as MediaStream|null)?.getTracks().forEach(x=>x.stop())}},[]);
 function warn(){if(sound&&audio.current){audio.current.currentTime=0;void audio.current.play().catch(()=>enable(false))}}
 async function act(action:string,token="",byCamera=false){
 if(lock.current)return;
 if(action==="scan")fromCamera.current=byCamera;
 if(demo){
 if(action==="scan")scan.current.token=token.trim();
 stop();
 if(action==="scan"){
 const state=["ACTIVE","SOON","EXPIRED","PENDING","SUSPENDED"].indexOf(token.trim().toUpperCase());
 if(field.current)field.current.value="";
 if(state<0){say(14);warn();return}
 const allowed=state<2;
 if(!allowed)warn();say(0);
 set({state,allowed,reason:0,id:"demo",name:"Demo Member",code:"DEMO-01",photo:"/images/gym/login-studio.jpg",plan:"Full access",days:state===0?24:state===1?2:0,left:0,today:demoCount,here:demoCount,lastEntry:demoLast,pending:state===3,receipt:"",version:demoCount,amount:state===3?undefined:180000,balance:0,lastPaid:undefined,end:undefined});
 }else{
 if(action==="confirm"&&r?.allowed){count(n=>n+1);stamp(new Date().toISOString())}
 set(undefined);say(action==="confirm"?20:21);
 }
 return;
 }
 lock.current=true;stop();wait(true);say(0);
 if(action==="scan")scan.current={token:token.trim(),request:crypto.randomUUID()};
 try{
 const res=await fetch("/api/reception",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...scan.current,branch,action,version:r?.version})});
 if(!res.ok){set(undefined);say(res.status===404?14:res.status===409?29:33);warn();return}
 if(action==="scan"){const x=await res.json();set(x);if(!x.allowed)warn()}
 else{set(undefined);say(action==="confirm"?20:21)}
 }catch{say(33);warn()}finally{lock.current=false;wait(false);if(field.current)field.current.value="";if(!fromCamera.current)requestAnimationFrame(()=>field.current?.focus())}
 }
 function nextMember(){
 if(lock.current)return;
 const previous=scan.current.token;
 scan.current={token:"",request:""};
 set(undefined);say(0);
 if(fromCamera.current)void start(previous);
 else requestAnimationFrame(()=>field.current?.focus({preventScroll:true}));
 requestAnimationFrame(()=>video.current?.closest("section")?.scrollIntoView({block:"start"}));
 }
 async function start(previous=""){
 const n=++gen.current;show(true);say(0);
 try{
 const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:"environment"}}});
 if(n!==gen.current){stream.getTracks().forEach(x=>x.stop());return}
 const v=video.current!;v.srcObject=stream;await v.play();
 const decode=(await import("jsqr")).default,c=document.createElement("canvas"),ctx=c.getContext("2d",{willReadFrequently:true})!;
 function frame(){
 if(n!==gen.current)return;
 if(v.readyState>=2&&v.videoWidth){c.width=Math.min(800,v.videoWidth);c.height=Math.round(c.width*v.videoHeight/v.videoWidth);ctx.drawImage(v,0,0,c.width,c.height);
 const qr=decode(ctx.getImageData(0,0,c.width,c.height).data,c.width,c.height);
 if(!qr)previous="";
 if(qr&&qr.data.trim()!==previous){void act("scan",qr.data,true);return}}
 setTimeout(frame,220);
 }
 frame();
 }catch{if(n===gen.current){stop();say(15)}}
 }
 if(!branch&&!demo)return <p>{t[31]}</p>;
 const date=(s?:string)=>s?dates(s):"—";
 return <section className="panel space-y-4 scroll-mt-24">
 {!demo&&<a className="chip inline-block" href={"/desk/index.html?branch="+branch+"&lang="+locale}>{({en:"Offline reception",am:"ከመስመር ውጭ መቀበያ",om:"Simannaa interneetii malee"})[locale]}</a>}
 <audio ref={audio} src="/alert.wav" preload="auto"/>
 {demo&&<div className="space-y-2"><b>Demo · Bole</b>{!r&&<div className="flex flex-wrap gap-2">{["ACTIVE","SOON","EXPIRED","PENDING","SUSPENDED","INVALID"].map((token,i)=><button key={token} className="chip" onClick={()=>act("scan",token)}>{t[i===5?14:i]}</button>)}</div>}</div>}
 <div className="flex flex-wrap gap-3"><select hidden={demo} className="chip bg-[var(--surface)]" aria-label={w[5]} disabled={busy||!!r||camera} value={branch} onChange={e=>select(e.target.value)}>{branches.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select>
 <button className="chip" disabled={camera} aria-pressed={sound} onClick={()=>{if(!sound)void audio.current?.play().catch(()=>enable(false));enable(!sound)}}>{sound?t[26]:t[32]}</button></div>
 {!demo&&!r&&!busy&&!camera&&<Manual locale={locale} scan={token=>act("scan",token)}/>}
 {!r&&<form className="flex flex-wrap gap-3" onSubmit={e=>{e.preventDefault();void act("scan",field.current?.value)}}>
 <input autoFocus={!camera&&!fromCamera.current} ref={field} required type="password" autoComplete="off" maxLength={80} placeholder={t[12]} aria-label={t[12]} className="flex-1 basis-56 rounded-lg border border-[var(--border)] p-3" disabled={busy}/>
 <button className="primary" disabled={busy}>{t[13]}</button><button type="button" disabled={busy} className="chip" onClick={camera?stop:()=>start()}>{camera?t[11]:t[10]}</button></form>}
 <video ref={video} muted playsInline hidden={!camera} className="max-h-80 w-full"/>
 {busy&&<p>…</p>}{msg>0&&<p role="alert" className={"rounded-lg p-4 text-lg font-bold text-white "+(msg===20?"bg-green-800":"bg-red-800")}>{t[msg]}</p>}
 {(r||msg===20||msg===21)&&<button type="button" className="primary w-full min-h-12" disabled={busy} onClick={nextMember}>{{en:"Scan next member",am:"ቀጣዩን አባል ይቃኙ",om:"Miseensa itti aanu Iskaanii godhi"}[locale]} →</button>}
 {r&&<div className="grid gap-6 lg:grid-cols-[35%_1fr]"><Image unoptimized src={r.photo} width={480} height={600} alt={r.name} className="max-h-[50vh] w-full rounded-xl object-contain"/>
 <div className="min-w-0 space-y-4 wrap-anywhere">
 <h2 className="text-2xl font-bold">{r.name} · {r.code}</h2>
 <p className={"rounded-lg p-3 font-bold "+["bg-green-800 text-white","bg-yellow-300 text-black","bg-red-800 text-white","bg-orange-700 text-white","bg-zinc-900 text-white","bg-blue-800 text-white"][r.state]}>{t[r.state]} {r.reason? " · "+t[r.reason]:""} · {r.plan}</p>
 {r.pending&&<p>{t[28]}</p>}
 <p><b className="text-7xl">{r.days||(!r.left?0:"—")}</b> {w[28]} {r.left>0&&" · "+t[30]+" "+r.left}</p>
 <p>{t[27]}</p><div className="flex flex-wrap gap-2">
 <button className="primary disabled:opacity-40" disabled={!r.allowed||busy} onClick={()=>act("confirm")}>{t[16]}</button>
 <button className="chip" disabled={busy} onClick={()=>act("deny")}>{t[17]}</button>
 {!demo&&[18,19].map(i=><button key={i} disabled={busy} className="chip" onClick={()=>open(r.id,i===19)}>{t[i]}</button>)}</div>
 <dl className="grid gap-3 sm:grid-cols-2">{[[w[29],(r.amount?(r.amount/100).toFixed(2)+" ETB · ":"")+date(r.lastPaid)],[w[30],date(r.end)],[t[25],r.balance==null?"—":r.balance/100+" ETB"],[t[22],r.lastEntry?new Date(r.lastEntry).toLocaleString("en-GB",{timeZone:"Africa/Addis_Ababa"}):"—"],[t[23],r.today],[t[24],r.here]].map(([k,v])=><div key={k}><dt className="text-sm text-[var(--muted)]">{k}</dt><dd>{v}</dd></div>)}</dl>
 </div></div>}
 </section>
}
