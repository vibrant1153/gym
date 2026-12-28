"use client";
import {useEffect,useState} from "react";
import {ScanLine,UserPlus,ArrowUpRight} from "lucide-react";
import {matches,type Directory} from "@/lib/operations";
import type {Locale} from "@/lib/i18n/types";
import {words} from "@/lib/members";
import {reception} from "./Reception";
import {reportWords} from "@/lib/report-copy";
import {labels} from "@/lib/transfers";
import {payWords} from "@/lib/payments";

export const copy={
 en:"Dashboard|Scan QR|Payments|Settings|Menu|All members|Inactive|Today’s revenue|Paid customers|Today|Manual check-in|Peak hours|Member growth|Website management|Finance|Analytics|All dates|Attendance history|Operations|All methods|Payment accounts|Could not load records|Retry|Members with expired, suspended or unpaid memberships|Last 3 days of membership",
 am:"ዳሽቦርድ|QR ይቃኙ|ክፍያዎች|ቅንብሮች|ምናሌ|ሁሉም አባላት|ንቁ ያልሆኑ|የዛሬ ገቢ|የከፈሉ አባላት|ዛሬ|በእጅ መመዝገብ|የበዛበት ሰዓት|የአባላት እድገት|ድረ ገጽ|ፋይናንስ|ትንታኔ|ሁሉም ቀናት|የመገኘት ታሪክ|ስራዎች|ሁሉም ዘዴዎች|የክፍያ መለያዎች|መረጃ አልተገኘም|እንደገና|ያለቀ፣ የታገደ ወይም ያልተከፈለ|የመጨረሻ 3 ቀናት",
 om:"Cuunfaa|QR dubbisi|Kaffaltii|Qindaa’ina|Filannoo|Miseensota hunda|Hojii irra hin jirre|Galii har’aa|Kan kaffalan|Har’a|Galmee harkaa|Sa’aatii baay’inaa|Guddina miseensotaa|Marsariitii|Faayinaansii|Xiinxala|Guyyoota hunda|Seenaa argamaa|Hojii|Malawwan hunda|Herrega kaffaltii|Hin fe’amne|Irra deebi’i|Kan dhume, dhaabame ykn hin kaffalamne|Guyyoota 3 dhumaa"
};
export function filters(locale:Locale){
 const c=copy[locale].split("|"),r=reception[locale],w=words[locale];
 return {all:c[5],active:r[0],inactive:c[6],soon:r[1],expired:r[2],unpaid:reportWords[locale][34],suspended:r[4],pending:w[18],rejected:w[20]};
}
export function useDirectory(enabled:boolean){
 const [data,set]=useState<Directory>(),[error,fail]=useState(false),[version,retry]=useState(0);
 useEffect(()=>{
 if(!enabled)return;
 const ctrl=new AbortController();
 fetch("/api/operations",{signal:ctrl.signal}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(x=>{if(!ctrl.signal.aborted)set(x)}).catch(()=>{if(!ctrl.signal.aborted)fail(true)});
 return ()=>ctrl.abort();
 },[enabled,version]);
 return {data,error,reload:()=>{set(undefined);fail(false);retry(v=>v+1)}};
}
export type Go=(page:number,mode?:string)=>void;
export function Operations({locale,page,mode,go,profile}:{locale:Locale;page:number;mode:string;go:Go;profile:(id:string)=>void}){
 const {data,error,reload}=useDirectory(true);
 const c=copy[locale].split("|"),w=words[locale],t=labels[locale],r=reportWords[locale];
 const [date,setDate]=useState(""),[method,choose]=useState(mode==="cash"?"cash":""),[q,search]=useState("");
 const money=(n:number)=>(n/100).toLocaleString("en-US")+" ETB";
 const day=mode==="today"&&!date?data?.today:date==="all"?"":date;
 const payments=data?.rows.flatMap(m=>m.payments.map(p=>({...p,m})))??[];
 const entries=data?.rows.flatMap(m=>m.entries.map(e=>({...e,m})))??[];
 const list=page===14?entries.filter(e=>!day||e.date===day):payments.filter(p=>(!day||day===p.paid)&&(!method||method===p.method));
 const shown=list.filter(({m})=>(m.name+" "+m.code).toLowerCase().includes(q.trim().toLowerCase())).sort((a,b)=>b.instant.localeCompare(a.instant));
 const quick=<div className="ops-actions"><button className="primary" onClick={()=>go(6)}><ScanLine/>{c[1]}</button><button className="chip" onClick={()=>go(4,"add")}><UserPlus/>{w[2]}</button></div>;
 if(!data)return <>{page===12&&quick}<p role="status">{error?<>{c[21]} <button className="chip" onClick={reload}>{c[22]}</button></>:"…"}</p></>;
 if(page===12){
 const cards=Object.entries(filters(locale)).slice(0,8);
 return <>{quick}<div className="ops-grid">
 {cards.map(([key,title])=><button key={key} onClick={()=>go(4,key)}>{title}<ArrowUpRight/><strong>{data.rows.filter(m=>matches(m,key)).length}</strong></button>)}
 <button onClick={()=>go(14,"today")}>{r[30]}<ArrowUpRight/><strong>{entries.filter(e=>e.date===data.today).length}</strong></button>
 <button onClick={()=>go(13,"today")}>{c[7]}<ArrowUpRight/><strong>{money(payments.reduce((n,p)=>p.paid===data.today?n+p.santim:n,0))}</strong></button>
 </div></>;
 }
 return <section className="panel space-y-4">
 {page===13&&<h2>{c[8]}</h2>}
 <div className="ops-actions"><input type="search" placeholder={w[3]+" / ID"} aria-label={w[3]+" / ID"} value={q} onChange={e=>search(e.target.value)}/>
 <input type="date" aria-label={r[15]} value={day} max={data.today} onChange={e=>setDate(e.target.value||"all")}/>
 <button className="chip" onClick={()=>setDate("all")}>{c[16]}</button>
 {page===13&&<select value={method} aria-label={r[39]} onChange={e=>choose(e.target.value)}><option value="">{c[19]}</option><option value="cash">{payWords[locale][11]}</option><option value="transfer">{t[0]}</option></select>}</div>
 {page===13&&<strong>{money(shown.reduce((n,p)=>n+("santim" in p?p.santim:0),0))}</strong>}
 {!shown.length&&<p>{r[40]}</p>}
 {shown.map((p,i)=><button className="ops-row" key={i} onClick={()=>profile(p.m.id)}><span>{p.m.name} · {p.m.code}<small>{new Date(p.instant).toLocaleString(locale,{timeZone:"Africa/Addis_Ababa"})}</small></span><span>{"method" in p?(p.method==="cash"?payWords[locale][11]:t[0])+" · "+money(p.santim):p.location} →</span></button>)}
 </section>
}
