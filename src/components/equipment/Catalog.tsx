"use client";
import Image from "next/image";
import Link from "next/link";
import {motion,useReducedMotion} from "motion/react";
import {useState} from "react";
import {ArrowUpRight,Search} from "lucide-react";
import {equipmentWords,localized,type PublicItem} from "@/lib/equipment";
import {useGym} from "@/components/GymProvider";
import type {Locale} from "@/lib/i18n/types";
import {words} from "@/lib/website";

const split=(s:string)=>s.split(",").map(t=>t.trim()).filter(Boolean);
export function Catalog({items,demo,locale,slug}:{items:PublicItem[],demo:boolean,locale:Locale,slug?:string|undefined}){
 const reduced=useReducedMotion();
 const w=equipmentWords[locale],gym=useGym();
 const [filters,set]=useState(["","","","",""]),[photo,show]=useState(0);
 const [q,category,muscle,branch,status]=filters;
 const focused=items.find(x=>x.slug===slug);
 const text=(x:PublicItem)=>localized(x,locale);
 const groups=(x:PublicItem)=>split(text(x).muscles+","+text(x).secondary);
 const location=(x:PublicItem)=>gym?.branches.find(b=>b.id===x.branch)?.name||w[31];
 const change=(n:number,v:string)=>set(filters.map((s,i)=>i===n?v:s));
 const results=items.filter(x=>(!category||x.category===category)&&(!muscle||groups(x).includes(muscle))&&(!branch||!x.branch||branch===location(x))&&(!status||w[x.available?6:7]===status)&&
 [text(x).name,x.text.en.name,x.category,...groups(x)].join(" ").toLowerCase().includes(q!.trim().toLowerCase()));
 const related=focused?items.filter(x=>x.slug!==slug&&(focused.category===x.category||groups(x).some(s=>groups(focused).includes(s)))).slice(0,4):[];
 const field="w-full min-w-0 border border-[var(--border)] bg-[var(--surface)] px-3 py-3 text-sm rounded-md";
 function cards(rows:PublicItem[]){return <div className="grid grid-cols-1 gap-x-5 gap-y-9 min-[480px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
 {rows.map(x=><motion.div key={x.slug} className="min-w-0" layout={reduced?false:"position"} transition={{duration:.25,ease:[.22,1,.36,1]}}><Link data-testid="equipment-card" href={"/equipment/"+x.slug} className="group block min-w-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--brand-accent-text)]">
 <div className="relative aspect-[1.13] overflow-hidden rounded-lg bg-[#dfdcd9]">
 <Image unoptimized={!x.photos[0]!.startsWith("/images/")} sizes="(min-width:1280px) 290px,(min-width:768px) 33vw,100vw" src={x.photos[0]!} alt={text(x).name} fill className="object-contain motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-[1.035]"/>
 <span className="absolute bottom-2 left-2 rounded bg-black/85 px-2 py-1 text-xs font-semibold text-white">{w[12]} · {x.quantity}</span></div>
 <div className="mt-4 flex items-center justify-between gap-2 text-xs font-semibold"><span className="break-words uppercase tracking-wider text-[var(--muted)]">{x.category}</span>
 <span className={x.available?"text-[var(--brand-accent-text)]":"text-[var(--muted)]"}>{w[x.available?6:7]}</span></div>
 <div className="mt-2 flex items-start justify-between gap-2"><h2 className="font-condensed text-2xl font-bold break-words">{text(x).name}</h2><ArrowUpRight className="shrink-0 motion-safe:transition-transform motion-safe:group-hover:rotate-12"/></div>
 <p className="mt-1 break-words text-sm text-[var(--muted)]">{text(x).muscles}</p></Link></motion.div>)}</div>}
 return <main id="main-content" className="site-container pb-20">
 <nav className="flex flex-wrap items-center gap-4 py-6 text-sm"><Link className="underline" href={focused?"/equipment":"/"}>← {focused?w[0]:words[locale][3]}</Link>
 {demo&&<span className="rounded border border-[var(--border)] px-3 py-1 text-xs text-[var(--muted)]">{w[10]}</span>}</nav>
 {focused?<><div className="mb-12 grid gap-8 lg:grid-cols-2">
 <div><div className="relative aspect-[1.13] max-h-[580px] overflow-hidden rounded-lg bg-[#dfdcd9]"><Image priority unoptimized fill className="object-contain" src={focused.photos[photo]!} alt={text(focused).name}/></div>
 {focused.photos.length>1&&<div className="mt-3 flex flex-wrap gap-2">{focused.photos.map((src,i)=><button key={i} aria-label={w[53]+" "+(i+1)} aria-pressed={i===photo} className="border-2 border-transparent aria-pressed:border-[var(--brand-accent-text)]" onClick={()=>show(i)}><Image unoptimized width={72} height={64} alt="" src={src}/></button>)}</div>}</div>
 <article className="min-w-0 space-y-5 break-words lg:py-6">
 <p className="text-sm font-bold uppercase tracking-widest text-[var(--brand-accent-text)]">{focused.category} · {w[focused.available?6:7]}</p>
 <h1 className="font-display text-5xl uppercase leading-tight lg:text-7xl">{text(focused).name}</h1>
 <p className="whitespace-pre-line text-lg">{text(focused).description}</p>
 <dl className="grid grid-cols-2 gap-4 border-y border-[var(--border)] py-5">{[[w[40],text(focused).muscles],[w[52],text(focused).secondary],[w[12],String(focused.quantity)],[w[4],location(focused)]].map(([k,v])=>v&&<div key={k}><dt className="text-sm text-[var(--muted)]">{k}</dt><dd className="font-semibold">{v}</dd></div>)}</dl>
 <h2 className="text-xl font-bold">{w[13]}</h2><p className="whitespace-pre-line">{text(focused).instructions}</p>
 <p className="border-l-2 border-[var(--brand-accent-text)] pl-4 text-sm">{text(focused).safety||w[41]}</p>
 {focused.video&&<a href={focused.video} rel="noopener noreferrer" target="_blank" className="inline-block underline">{w[14]} ↗</a>}
 </article></div>
 {related.length>0&&<><h2 className="mb-5 text-2xl font-bold">{w[15]}</h2>{cards(related)}</>}</>:<>
 <header className="relative isolate flex min-h-52 items-end overflow-hidden rounded-md bg-black p-6 text-white sm:min-h-72 sm:p-10">
 <Image priority sizes="100vw" fill src="/images/gym/hero-interior.jpg" alt="" className="-z-20 object-cover"/>
 <div className="absolute inset-0 -z-10 bg-gradient-to-r from-black via-black/60 to-black/10"/>
 <h1 className="font-display max-w-full text-5xl uppercase leading-tight break-words md:text-8xl">{w[0]}<span className="text-[var(--brand-accent)]">.</span></h1></header>
 <div className="equipment-filters grid grid-cols-2 items-end gap-3 lg:grid-cols-[2fr_repeat(4,1fr)]">
 <label className="relative col-span-2 lg:col-span-1"><Search size={18} className="absolute top-3.5 left-3"/><input type="search" value={q} placeholder={w[1]} aria-label={w[1]} className={field+" pl-10"} onChange={e=>change(0,e.target.value)}/></label>
 {[items.map(x=>x.category),items.flatMap(groups),gym?.branches.map(b=>b.name)??[],[w[6],w[7]]].map((values,i)=><label className="min-w-0 text-xs font-semibold" key={i}>{w[i+2]}<select className={field+" mt-1"} value={filters[i]} onChange={e=>change(i+1,e.target.value)}><option value="">{w[8]}</option>{[...new Set(values)].sort().map(v=><option key={v}>{v}</option>)}</select></label>)}
 </div>
 <div className="mb-5 flex items-center justify-between text-sm"><span aria-live="polite">{results.length} {locale==="en"?(results.length===1?"item":"items"):locale==="am"?"መሣሪያዎች":"meeshaalee"}</span>{results.length>0&&<button className="min-h-11 underline" onClick={()=>set(["","","","",""])}>{w[9]}</button>}</div>
 {!results.length?<div className="site-card border border-[var(--border)] p-8 text-center"><p className="mx-auto mb-4">{items.length?w[11]:w[42]}</p>{items.length>0&&<button className="gym-action" onClick={()=>set(["","","","",""])}>{w[9]}</button>}</div>:cards(results)}
 </>}
 </main>
}
