"use client";
import {SiteHeader} from "./SiteHeader";
import {words as memberWords} from "@/lib/members";
import {words,local,destination,type Site} from "@/lib/website";
import {useGym} from "@/components/GymProvider";
import {labels} from "@/lib/gym";

import { useMemo, useState, useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import {ArrowRight,ArrowUpRight,ChevronLeft,ChevronRight} from "lucide-react";
import { formatClockForDisplay, formatDateForDisplay } from "@/lib/ethiopia/format";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { SiteMediaAsset } from "@/lib/media/gallery";
import type {UserPreferences} from "@/lib/preferences";

import {equipmentWords} from "@/lib/equipment";
import {labels as planLabels} from "@/lib/plan-labels";
import {examples,copy as priceCopy} from "@/lib/plan-examples";
import {type Plan} from "@/lib/plans";

import {PlanCards} from "./PlanCards";

interface GymLandingProps {
  pricing: Plan[];
  samplePrices: boolean;
  site:Site; preview:boolean;
  initialPrefs: UserPreferences;
  initialAddisDate: string;
  heroSlides: readonly SiteMediaAsset[];
  sessionRole?: "admin" | "customer" | null;
}

export function GymLanding({site,preview,pricing,samplePrices,
  initialPrefs,
  initialAddisDate,
  heroSlides,
  sessionRole = null,
}: GymLandingProps) {
  const gym=useGym();
  const [prefs, setPrefs] = useState<UserPreferences>(initialPrefs);
  const dict = useMemo(() => {
    const base=getDictionary(prefs.locale);
    return {...base,landing:{...base.landing,...site.home.copy[prefs.locale]}};
  }, [prefs.locale,site]);
  const w=words[prefs.locale];
  const target=destination(site);
  const visibleSections=site.home.sections.filter(part=>part.visible);
  const accountHref =
    sessionRole === "admin" ? "/admin" : sessionRole === "customer" ? "/portal" : "/login";
  const accountLabel =
    sessionRole === "admin"
      ? dict.auth.adminLink
      : sessionRole === "customer"
        ? dict.auth.portalLink
        : dict.auth.loginLink;

  const [selected,choose]=useState("");
  const branch=gym?.branches.find(b=>b.id===selected)??gym?.branches[0];
  const t=labels[prefs.locale];
  const todayFormatted = useMemo(
    () => formatDateForDisplay(initialAddisDate, prefs.calendar, prefs.locale),
    [initialAddisDate, prefs.calendar, prefs.locale],
  );

  const openHoursFormatted = useMemo(() => {
    const openStr = formatClockForDisplay({ hour24: 6, minute: 0 }, prefs.clock, prefs.locale);
    const closeStr = formatClockForDisplay({ hour24: 21, minute: 30 }, prefs.clock, prefs.locale);
    return `${openStr} — ${closeStr}`;
  }, [prefs.clock, prefs.locale]);

  // Editorial training pillars backed by replaceable hero/studio photos (no equipment catalog on Home)
  const trainingPhoto = heroSlides[0]?.imageUrl ?? "/images/gym/hero-training.jpg";
  const coachingPhoto = heroSlides[1]?.imageUrl ?? "/images/gym/hero-coaching.jpg";
  const groupPhoto = heroSlides[2]?.imageUrl ?? "/images/gym/hero-group.jpg";
  const interiorPhoto = heroSlides[3]?.imageUrl ?? "/images/gym/hero-interior.jpg";

  const pillars = [
    {
      index: "strength",
      imageUrl: trainingPhoto,
      alt: heroSlides[0]?.alt[prefs.locale] ?? dict.landing.pillarStrengthTitle,
      title: dict.landing.pillarStrengthTitle,
      body: dict.landing.pillarStrengthBody,
    },
    {
      index: "coaching",
      imageUrl: coachingPhoto,
      alt: heroSlides[1]?.alt[prefs.locale] ?? dict.landing.pillarCoachingTitle,
      title: dict.landing.pillarCoachingTitle,
      body: dict.landing.pillarCoachingBody,
    },
    {
      index: "group",
      imageUrl: groupPhoto,
      alt: heroSlides[2]?.alt[prefs.locale] ?? dict.landing.pillarGroupTitle,
      title: dict.landing.pillarGroupTitle,
      body: dict.landing.pillarGroupBody,
    },
  ];

  const lang=prefs.locale;
  const en=lang==="en";
  const copy=dict.landing;
  const name=gym?.name??copy.brandName;
  const join=sessionRole?accountLabel:memberWords[lang][1];
  const href=sessionRole?accountHref:"/join";
  const [coach,setCoach]=useState(0);
  const [room,setRoom]=useState(0);
  const [paused,setPaused]=useState(false);
  const video=useRef<HTMLVideoElement>(null);
  useEffect(()=>{
    const player=video.current!;
    const motion=window.matchMedia("(prefers-reduced-motion: reduce)");
    function update(){
      if(motion.matches||paused)player.pause();
      else void player.play().catch(()=>{});
    }
    update();
    motion.addEventListener("change",update);
    return ()=>motion.removeEventListener("change",update);
  },[paused]);
  const photos=(slug:"gallery"|"trainers")=>site.pages.find(p=>p.slug===slug&&p.visible)?.blocks
    .filter(b=>b.visible&&b.image).map(b=>({src:b.image,label:local(b.texts,lang).title}))??[];
  const gallery=photos("gallery");
  const rooms=gallery.length>1?gallery:[
    {src:interiorPhoto,label:equipmentWords[lang][0]},
    ...pillars.map(p=>({src:p.imageUrl,label:p.title}))
  ];
  const staff=photos("trainers");
  const coaches=staff.length>1?staff:[
    ...staff,{src:coachingPhoto,label:copy.navCoaching},
    {src:"/images/gym/login-studio.jpg",label:copy.pillarStrengthTitle},
    {src:groupPhoto,label:copy.pillarGroupTitle}
  ];
  const current=coaches[coach%coaches.length]!;
  const planWords=planLabels[lang];
  const offers=samplePrices?examples(lang).slice(0,3).map((p,i)=>({...p,id:String(i)})):pricing;
  const detailLinks: Record<string,string>={about:"programs",trainers:"coaching",gallery:"facilities",contact:"contact",location:"location"};
  const details=(section:string)=>site.pages.filter(p=>detailLinks[p.slug]===section).map(p=>
    <Link className="club-detail" key={p.slug} href={"/"+p.slug+(preview?"?preview=1":"")}>{local(p.texts,lang).title} ↗</Link>);
  const show=(id:string)=>visibleSections.some(s=>s.id===id);
  const arrows=(index:number,total:number,change:(i:number)=>void)=>(
    <div className="club-arrows">
      <button aria-label={w[31]} onClick={()=>change((index+total-1)%total)}><ChevronLeft/></button>
      <button aria-label={w[32]} onClick={()=>change((index+1)%total)}><ChevronRight/></button>
    </div>
  );
  const programLink=(id:string)=>"/programs/"+id+(preview?"?preview=1":"");
  return <div className="club" data-night={prefs.theme==="dark"}>
    <SiteHeader initialPrefs={initialPrefs} onPreferences={setPrefs} role={sessionRole}
      preview={preview} navigation={{sections:site.home.sections,copy:site.home.copy,pages:site.pages}}/>
    <main id="main-content">
      <section className="club-film">
        <video ref={video} muted playsInline loop preload="auto" poster="/images/gym/row.jpg" src="/images/gym/row.mp4"
          aria-hidden="true" onClick={()=>setPaused(v=>!v)}/>
        <button className="club-pause" aria-pressed={paused} onClick={()=>setPaused(v=>!v)}
          aria-label={en?"Pause motion":lang==="am"?"እንቅስቃሴ አቁም":"Sochii dhaabi"}>{paused?"▶":"Ⅱ"}</button>
        <span className="club-note">{copy.heroEyebrow}</span>
        <Link className="club-note right-note" href="#membership">{planWords[0]} ↗</Link>
        <h1>{en?<>The gym built for<br/>real <em>progress</em></>:name}</h1>
        <Link className="club-badge" href={show("programs")?"#programs":target}>
          <span>{show("programs")?String(pillars.length).padStart(2,"0"):name}</span>
          <span>{show("programs")?copy.navPrograms:copy.ctaPrimary} ↗</span>
          <Image src={trainingPhoto} alt="" width={220} height={260} unoptimized/>
        </Link>
      </section>
      {preview&&<p className="text-center">{w[24]}</p>}
      {show("programs")&&<section id="programs" className="club-panel club-about">
        <div className="club-photo"><Image src={groupPhoto} fill alt={pillars[2]!.alt} sizes="40vw" unoptimized/>
          <span>{name}</span></div>
        <div><h2>{copy.programsHeading} <span>{copy.programsSubheading}</span></h2>
          {pillars.map((p,i)=><Link className="club-row" key={p.index} href={programLink(p.index)}>
            <strong>0{i+1}</strong><div><h3>{p.title}</h3><p>{p.body}</p></div><ArrowUpRight/></Link>)}
        </div>
      </section>}
      {show("coaching")&&<section id="coaching" className="club-coaches">
        <div className="club-facts"><div><small>{copy.navCoaching}</small><br/>{copy.coachingPoint1}</div>
          <aside><strong>#0{coach+1}</strong><div>{copy.coachingPoint2}<p>{copy.coachingBody}</p></div></aside></div>
        <h2>{en&&!site.home.copy.en.coachingHeading?"Strength & Conditioning Coaches":copy.coachingHeading}</h2>
        <button className="club-portrait" key={coach} aria-label={w[32]} onClick={()=>setCoach((coach+1)%coaches.length)}>
          <Image src={current.src} fill sizes="35vw" unoptimized alt={current.label}/><span>{current.label}</span>
        </button>
        {arrows(coach,coaches.length,setCoach)}{details("coaching")}
      </section>}
      <section id="facilities" className="club-panel club-tour">
        <div><h2>{en?<>Take A Tour Of<br/>Our Facilities</>:equipmentWords[lang][0]}</h2>
          <Link href="/equipment">{equipmentWords[lang][0]} ↗</Link>
          {details("facilities")}{arrows(room,rooms.length,setRoom)}</div>
        <div className="club-rail" key={room}>{[0,1].map(i=>{
          const item=rooms[(room+i)%rooms.length]!;
          return <Link href="/equipment" className="club-photo" key={i}>
            <Image src={item.src} alt="" fill sizes="40vw" unoptimized/><span>{item.label}</span></Link>;
        })}</div>
      </section>
      {show("hours")&&<section id="hours" className="club-block">
        <small>{copy.navHours}</small><h2>{copy.hoursHeading}</h2>
        <div className="club-list">
          <div><span>{copy.todayLabel}</span><b data-testid="landing-today-date">{todayFormatted}</b></div>
          <div><span>{copy.openWindowLabel}</span><b data-testid="landing-open-hours">{branch?.hours??openHoursFormatted}</b></div>
          <div><span>{branch?t[22]:copy.weeklyHoursLabel}</span><b>{branch?.name??copy.weeklyHoursValue}</b></div>
        </div>
      </section>}
      <section className="club-block" id="membership">
        <small>{planWords[0]}</small><h2>{en?"Pick A Plan, Start Today":planWords[1]}</h2>
        {samplePrices&&<p>{priceCopy[lang][0]}</p>}
        <PlanCards offers={offers} lang={lang} branches={gym?.branches??[]}/>
        {!offers.length&&<Link href="/plans">{priceCopy[lang][5]} ↗</Link>}
      </section>
      {show("hours")&&branch&&<section id="location" className="club-block">
        <small>{t[22]}</small><h2>{name}</h2>
        <div className="club-locations"><div className="club-list">
          {gym?.branches.map(b=><button key={b.id} onClick={()=>choose(b.id)} aria-pressed={branch.id===b.id}>
            <span>{b.name}<br/>{b.address}</span><ArrowRight/></button>)}</div>
          <div className="club-map"><iframe loading="lazy" title={branch.name} src={"https://www.google.com/maps?q="+branch.lat+","+branch.lng+"&z=15&output=embed"}/>
            <a target="_blank" rel="noopener noreferrer" href={"https://www.google.com/maps/dir/?api=1&destination="+branch.lat+","+branch.lng}>{t[18]} ↗</a>
            <a href={"tel:"+branch.phone}>{branch.phone}</a></div></div>
      </section>}
      {site.pages.some(p=>["faq","announcements","promotions"].includes(p.slug))&&
        <div className="club-block club-list club-updates">
          {site.pages.filter(p=>["faq","announcements","promotions"].includes(p.slug)).map(p=>
            <section key={p.slug} id={p.slug}>
              <Link href={"/"+p.slug+(preview?"?preview=1":"")}>{local(p.texts,lang).title} ↗</Link>
              {p.blocks.length>0&&<div>{p.blocks.map(block=>{
                const text=local(block.texts,lang);
                return <details key={block.id}><summary>{text.title}</summary><p>{text.body}</p></details>;
              })}</div>}
            </section>)}
        </div>}
      <section className="club-end"><h2>{en?"Start training today":join}</h2><Link href={href}>{join} ↗</Link></section>
    </main>
    <footer id="contact">{details("contact")}{details("location")}<strong>{name}</strong><Link href={accountHref}>{accountLabel}</Link>
      {gym&&<><a href={"tel:"+gym.phone}>{gym.phone}</a>
        {Object.entries({Facebook:gym.facebook,Instagram:gym.instagram,Telegram:gym.telegram}).map(([label,url])=>url&&<a key={label} href={url}>{label}</a>)}</>}
      <Link href={target}>{copy.ctaPrimary} ↗</Link>
    </footer>
  </div>;
}
