"use client";
import {useEffect,useState} from "react";
import {categories,meaning,reportWords} from "@/lib/report-copy";
import {canonicalToEthiopian,getAddisCanonicalDate} from "@/lib/ethiopia/calendar";
import type {Report} from "@/lib/reports";
import type {Rows} from "@/lib/report-export";

type Data={branches:{id:string;name:string;active:boolean}[];categories:string[];result:Report};
const field="block mt-1 w-full bg-[var(--surface-alt)] border border-[var(--border)] p-2 rounded-lg";
const button="border border-[var(--border)] rounded-lg px-4 py-2 font-semibold";
const primary=button+" bg-[var(--brand-accent)] text-black";
const money=(v:number)=>v/100;
const percent=(v:number|null)=>v===null?"—":v.toFixed(1)+"%";
function Table({rows}:{rows:Rows}){
 return <div className="overflow-x-auto"><table className="w-full text-left tabular-nums">{rows.map((row,i)=><tbody key={i}><tr className="border-b border-[var(--border)]">{row.map((cell,j)=><td key={j} className={"py-3 pr-4 "+(j?"text-right":"")}>{cell}</td>)}</tr></tbody>)}</table></div>
}
export function Reports({locale,calendar,clock,initialTab=0}:{initialTab?:number;locale:keyof typeof reportWords;calendar?:string;clock?:string}){
 const w=reportWords[locale] as Record<number,string>&string[];
 const label=(i:number)=>w[i]!;
 const today=getAddisCanonicalDate();
 const [query,filter]=useState({from:today.slice(0,7)+"-01",to:String(today),period:"day",branch:"",ethiopian:String(calendar==="ethiopian")});
 const [data,set]=useState<Data>(),[error,fail]=useState(""),[saving,save]=useState(false),[add,show]=useState(""),[version,refresh]=useState(0),[tab,select]=useState(initialTab);
 const params=new URLSearchParams(query).toString();
 useEffect(()=>{
 const controller=new AbortController();
 fetch("/api/reports?"+params,{cache:"no-store",signal:controller.signal}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(d=>{if(!controller.signal.aborted)set(d)}).catch(()=>{if(!controller.signal.aborted)fail(w[54]!)});
 return ()=>controller.abort();
 },[params,w,version]);
 const reset=()=>{set(undefined);fail("");refresh(v=>v+1)};
 if(!data)return <p role="status">{error||"…"} {error&&<button className={button} onClick={reset}>{w[8]}</button>}</p>;
 const {result:r,branches}=data;
 const branch=(id:string)=>branches.find(b=>b.id===id)?.name||id||label(1);
 const base=categories.en.split("|"),local=categories[locale].split("|");
 const category=(v:string)=>local[base.indexOf(v)]??v;
 const date=(v:string)=>{
 if(calendar!=="ethiopian"||v.length!==10)return v;
 const e=canonicalToEthiopian(v);return e.year+"-"+e.month+"-"+e.day;
 };
 const dayNames=r.heat.map((_,i)=>new Intl.DateTimeFormat(locale,{weekday:"short",timeZone:"UTC"}).format(new Date(Date.UTC(2024,0,i+1))));
 const hours=Array.from({length:24},(_,i)=>clock==="ethiopian"?String((i+6)%12||12)+(i>=6&&i<18?"☀":"☾"):String(i).padStart(2,"0"));
 const max=Math.max(1,...r.heat.flat());
 const totals:Rows=[[label(9),money(r.revenue)],[label(10),money(r.expense)],[label(11),money(r.net)]];
 const finance:Rows=[[label(22),r.pendingCount,money(r.pending)],[label(23),money(r.balance)],[label(29),percent(r.growth)]];
 const series:Rows=[[label(48),label(9),label(10),label(11)],...r.series.map(([d,x])=>[date(d),money(x.revenue),money(x.expense),money(x.revenue-x.expense)])];
 const people:Rows=[[label(24),r.joined],[label(25),r.renewals],[label(26),r.first],[label(27),r.returning],[label(28),percent(r.retention)],...r.statuses.map((n,i)=>[label(i+31),n])];
 const sales:Rows=[[label(39),label(9)],...r.mix.map(([k,v])=>[k,money(v)]),[label(37),label(38),label(9)],...r.plans.map(([k,v])=>[k,v.sales,money(v.amount)])];
 const busy:Rows=[[label(30),r.todayCount],[label(41),label(47)],...r.heat.map((a,i)=>[dayNames[i]!,a.reduce((x,y)=>x+y,0)] as [string,number]).sort((a,b)=>b[1]-a[1])];
 async function download(ext:"xlsx"|"pdf"){
 try{
 const rows:Rows=[[branch(query.branch)+" · "+date(query.from)+" – "+date(query.to)+" · ETB"],...totals,...finance,...series,[label(19)],...people,[label(20)],...sales,[label(21)],...busy,[label(46),...hours],...r.heat.map((a,i)=>[dayNames[i]!,...a]),[label(10)],[label(15),label(45),label(13),label(14)],...r.costs.map(c=>[date(c.date),branch(c.branch),category(c.category),money(c.santim)])];
 const lib=await import("@/lib/report-export");
 const bytes=ext==="xlsx"?lib.excel(rows):await lib.pdf(rows);
 const a=document.createElement("a");
 a.href=URL.createObjectURL(new Blob([new Uint8Array(bytes)],{type:ext==="pdf"?"application/pdf":"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"}));
 a.download="report-"+query.from+"-"+query.to+"."+ext;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
 }catch{fail(label(54))}
 }
 const active=branches.filter(b=>b.active);
 return <div className="space-y-5 text-sm">
 <form className="flex flex-wrap items-end gap-3" onSubmit={e=>{
 e.preventDefault();const f=new FormData(e.currentTarget);
 if(String(f.get("from"))>String(f.get("to"))){fail(label(43));return}
 filter({...query,from:String(f.get("from")),to:String(f.get("to")),period:String(f.get("period")),branch:String(f.get("branch"))});reset();
 }}>
 <label>{w[45]}<select name="branch" className={field} defaultValue={query.branch}><option value="">{w[1]}</option>{branches.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></label>
 {(["from","to"] as const).map((k,i)=><label key={k}>{w[i+2]} · GC<input type="date" className={field} required name={k} min="1950-01-01" max={today} defaultValue={query[k]}/></label>)}
 <label>{w[48]}<select name="period" className={field} defaultValue={query.period}>{["day","week","month","year"].map((p,i)=><option value={p} key={p}>{w[i+4]}</option>)}</select></label>
 <button className={button}>{w[8]}</button>
 <button type="button" className={primary+" sm:ml-auto"} onClick={()=>{show(add||crypto.randomUUID());fail("")}}>+ {w[12]}</button>
 </form>
 {error&&<p role="alert">{error}</p>}
 {add&&<form className="panel grid sm:grid-cols-2 lg:grid-cols-3 gap-4" onSubmit={async e=>{
 e.preventDefault();if(saving)return;
 const f=new FormData(e.currentTarget);f.set("id",add);
 f.set("santim",String(Math.round(Number(f.get("amount"))*100)));
 save(true);
 try{
 const res=await fetch("/api/reports",{method:"POST",headers:{"x-gym-action":"expense"},body:f});
 if(!res.ok)throw Error();
 const d=String(f.get("date")),b=String(f.get("branch"));
 filter({...query,from:d<query.from?d:query.from,to:d>query.to?d:query.to,branch:query.branch?b:""});
 show("");select(1);reset();
 }catch{fail(label(43))}finally{save(false)}
 }}>
 {!active.length&&<p>{w[53]}</p>}
 <label>{w[45]}<select className={field} name="branch" required defaultValue={query.branch||active[0]?.id}>{active.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></label>
 <label>{w[13]}<input name="category" className={field} list="expense-options" required maxLength={60} placeholder={w[50]}/><datalist id="expense-options">{[...new Set([...local,...data.categories.map(category)])].map(k=><option key={k} value={k}/>)}</datalist></label>
 <label>{w[14]}<input name="amount" className={field} type="number" required min=".01" step=".01" max="1000000000"/></label>
 <label>{w[15]} · GC<input name="date" className={field} type="date" required max={today} defaultValue={today}/></label>
 <label>{w[16]} · GC<input name="until" className={field} type="date"/></label>
 <label>{w[17]} · 4 MB<input name="receipt" className={field} type="file" accept="image/jpeg,image/png,image/webp"/></label>
 <div className="flex gap-2"><button disabled={saving||!active.length} className={primary}>{saving?"…":w[18]}</button><button type="button" disabled={saving} className={button} onClick={()=>show("")}>{w[49]}</button></div>
 </form>}
 <div className="grid sm:grid-cols-3 gap-3">{totals.map(([k,v],i)=><div className="panel" key={i}><p>{k} · ETB</p><strong className="block text-2xl mt-2 tabular-nums break-all" style={{color:i===2?"var(--brand-accent-text)":undefined}}>{Number(v).toLocaleString("en-US",{minimumFractionDigits:2})}</strong></div>)}</div>
 <div className="flex flex-wrap gap-2">{[52,10,19,20,21].map((k,i)=><button className={tab===i?primary:button} key={k} onClick={()=>select(i)}>{w[k]}</button>)}</div>
 <section className="panel space-y-4">
 {tab===0&&<><Table rows={finance}/><Table rows={series}/>{!r.series.length&&<p>{w[40]}</p>}</>}
 {tab===1&&(r.costs.length?r.costs.map(c=><div className="flex flex-wrap gap-3 items-center border-b border-[var(--border)] pb-3" key={c.id+c.date}><strong>{category(c.category)}</strong><span>{branch(c.branch)} · {date(c.date)}</span>{c.until&&<span>↻ {w[51]} → {date(c.until)}</span>}{c.image&&<a className="underline" target="_blank" rel="noreferrer" href={"/api/reports?receipt="+c.id}>{w[57]}</a>}<b className="ml-auto">{money(c.santim).toFixed(2)} ETB</b></div>):<p>{w[40]}</p>)}
 {tab===2&&<Table rows={people}/>}
 {tab===3&&<Table rows={sales}/>}
 {tab===4&&<><p>{w[47]} · Addis Ababa</p><div className="overflow-x-auto"><table className="w-full text-center"><thead><tr><th>{w[56]}</th>{hours.map(h=><th className="p-1" key={h}>{h}</th>)}</tr></thead><tbody>{r.heat.map((row,i)=><tr key={i}><th>{dayNames[i]}</th>{row.map((n,j)=><td className="p-2" key={j} style={{backgroundColor:n?"color-mix(in srgb, var(--brand-accent) "+(15+70*n/max)+"%, var(--surface))":undefined,color:n/max>.6?"black":undefined}}>{n||"·"}</td>)}</tr>)}</tbody></table></div><Table rows={busy}/></>}
 </section>
 <div className="flex flex-wrap gap-2 items-center"><span className="mr-auto">{branch(query.branch)} · {date(query.from)} – {date(query.to)}</span><button className={button} onClick={()=>download("xlsx")}>↓ Excel</button><button className={button} onClick={()=>download("pdf")}>↓ PDF</button></div>
 <details><summary className="cursor-pointer">{w[42]}</summary><p className="py-3 leading-6">{meaning[locale]}</p></details>
 </div>
}
