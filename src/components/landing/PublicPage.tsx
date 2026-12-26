"use client";
import Image from "next/image";
import {useRef,useState} from "react";
import {useGym} from "@/components/GymProvider";
import type {Locale} from "@/lib/i18n/types";
import {local,words,type SectionPage} from "@/lib/website";
import {ScrollReveal} from "./ScrollReveal";

export function PublicPage({locale,page,preview}:{locale:Locale;page:SectionPage;preview:boolean}){
 const gym=useGym(),w=words[locale],intro=local(page.texts,locale);
 const [branchId,setBranch]=useState(""),[zoom,setZoom]=useState(0);
 const dialog=useRef<HTMLDialogElement>(null);
 const b=gym?.branches.find(x=>x.id===branchId)??gym?.branches[0];
 const contact=page.slug==="contact"||page.slug==="location";
 const gallery=page.slug==="gallery",chosen=page.blocks[zoom];
 return <main id="main-content" className="site-container min-w-0 pb-16">
 {preview&&<p className="bg-amber-300 p-2 text-center text-black">{w[24]}</p>}

 <section className="relative isolate flex min-h-60 items-end overflow-hidden bg-black p-6 text-white md:min-h-80 md:p-12">
 {page.image&&<Image unoptimized priority fill src={page.image} alt="" className="-z-20 object-cover"/>}
 <div className="absolute inset-0 -z-10 bg-gradient-to-r from-black/95 to-black/30"/>
 <div className="min-w-0"><div className="mb-4 h-1.5 w-16 bg-[var(--brand-accent)]"/>
 <h1 className="font-display text-5xl uppercase leading-tight break-words sm:text-7xl">{intro.title}</h1>
 {intro.body&&<p className="site-lead mt-4 max-w-2xl whitespace-pre-line break-words">{intro.body}</p>}</div></section>
 {contact&&<section className="my-8 grid gap-6 md:grid-cols-2">
 <div className="space-y-4"><h2 className="text-2xl font-bold">{gym?.name??w[27]}</h2>
 {gym&&<a className="underline" href={"tel:"+gym.phone}>{gym.phone}</a>}
 {b&&<><label className="block">{w[22]} <select className="rounded border bg-[var(--surface)] p-2" value={b.id} onChange={e=>setBranch(e.target.value)}>{gym?.branches.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
 <p>{b.address}</p><p>{b.hours}</p><a className="block underline" href={"tel:"+b.phone}>{b.phone}</a>
 <a className="inline-block bg-[var(--brand-accent)] px-5 py-3 font-bold text-[var(--brand-accent-fg)]" rel="noreferrer" target="_blank" href={"https://www.google.com/maps/dir/?api=1&destination="+b.lat+","+b.lng}>{w[21]} ↗</a></>}
 <div className="flex flex-wrap gap-4">{gym&&Object.entries({Telegram:gym.telegram,Facebook:gym.facebook,Instagram:gym.instagram}).map(([k,v])=>v&&<a className="underline" key={k} href={v}>{k} ↗</a>)}</div></div>
 {b&&<iframe loading="lazy" title={intro.title+" "+b.name} className="min-h-80 w-full" src={"https://www.google.com/maps?q="+b.lat+","+b.lng+"&z=16&output=embed"}/>}
 </section>}
 <ScrollReveal><div className={"mt-8 grid gap-6 "+(gallery?"sm:grid-cols-2 lg:grid-cols-3":page.slug==="faq"?"":"md:grid-cols-2")}>
 {!contact&&!page.blocks.length&&<p>{w[20]}</p>}
 {page.blocks.map((item,i)=>{
 const text=local(item.texts,locale);
 if(page.slug==="faq")return <details key={item.id} className="border-b border-[var(--border)] pb-5"><summary className="cursor-pointer text-lg font-bold">{text.title}</summary><p className="mt-3 whitespace-pre-line">{text.body}</p></details>;
 const photo=item.image&&<Image unoptimized width={820} height={480} src={item.image} alt={text.title} className="aspect-video w-full object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-105"/>;
 return <article key={item.id} className="group min-w-0 break-words">
 {gallery&&photo?<button type="button" className="block w-full cursor-zoom-in overflow-hidden" onClick={()=>{setZoom(i);dialog.current?.showModal()}}>{photo}</button>:<div className="overflow-hidden">{photo}</div>}
 <h2 className="mt-4 text-2xl font-bold">{text.title}</h2>
 {(item.start||item.end)&&<p className="mt-2 font-semibold text-[var(--brand-accent-text)]">{item.start&&w[14]+" "+item.start} {item.end&&w[15]+" "+item.end}</p>}
 <p className="mt-2 whitespace-pre-line leading-relaxed text-[var(--muted)]">{text.body}</p></article>
 })}
 </div></ScrollReveal>
 {gallery&&<dialog ref={dialog} className="m-auto max-w-[92vw] bg-black p-3 text-white backdrop:bg-black/85">
 <button className="mb-3 cursor-pointer p-2" onClick={()=>dialog.current?.close()}>× {w[36]}</button>
 {chosen?.image&&<Image unoptimized width={1200} height={800} src={chosen.image} alt={local(chosen.texts,locale).title} className="max-h-[72vh] object-contain"/>}
 </dialog>}
 </main>
}
