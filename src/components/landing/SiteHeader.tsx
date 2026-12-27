"use client";

import Image from "next/image";
import Link from "next/link";
import {usePathname,useRouter} from "next/navigation";
import {useEffect,useRef,useState} from "react";
import {ChevronDown,Menu,Moon,SlidersHorizontal,Sun,X} from "lucide-react";
import {useGym} from "@/components/GymProvider";
import {resolveThemeTokens} from "@/lib/branding/tokens";
import {getDictionary,SUPPORTED_LOCALES} from "@/lib/i18n/dictionaries";
import {words as memberWords} from "@/lib/members";
import {labels as planLabels} from "@/lib/plan-labels";
import {equipmentWords} from "@/lib/equipment";
import {local,words,type Site} from "@/lib/website";
import {PREFERENCES_COOKIE_NAME,serializePreferencesCookie,type UserPreferences} from "@/lib/preferences";
import "./site-header.css";

export type Navigation={
 sections:Site["home"]["sections"];
 copy:Site["home"]["copy"];
 pages:Pick<Site["pages"][number],"slug"|"texts">[];
};
type Props={
 initialPrefs:UserPreferences;
 navigation:Navigation;
 preview?:boolean;
 role?:"admin"|"customer"|null;
 onPreferences?:(next:UserPreferences)=>void;
};

function applyPreferences(next:UserPreferences,accent?:string){
  document.cookie=PREFERENCES_COOKIE_NAME+"="+serializePreferencesCookie(next)+"; Path=/; Max-Age=31536000; SameSite=Lax";
  const root=document.documentElement;
  root.lang=next.locale;root.dataset.theme=next.theme;
  const tokens=resolveThemeTokens(next.theme,accent??next.accentColor);
  for(const [key,value] of Object.entries(tokens.cssVariables))root.style.setProperty(key,value);
}

export function SiteHeader({initialPrefs,navigation,preview,role,onPreferences}:Props){
 const gym=useGym(),path=usePathname(),router=useRouter();
 const [prefs,setPrefs]=useState(initialPrefs);
 const [panel,setPanel]=useState<"more"|"display"|null>(null);
 const [current,activate]=useState("");
 const header=useRef<HTMLElement>(null),drawer=useRef<HTMLDialogElement>(null);
 const more=useRef<HTMLButtonElement>(null),display=useRef<HTMLButtonElement>(null);
 const locale=prefs.locale,dict=getDictionary(locale),c=dict.controls;
 const copy={...dict.landing,...navigation.copy[locale]};
 const home=preview?"/?preview=1":"/";
 const account=role==="admin"?"/admin":role==="customer"?"/portal":"/login";
 const accountLabel=role==="admin"?dict.auth.adminLink:role==="customer"?dict.auth.portalLink:dict.auth.loginLink;
 const admin=path==="/admin";
 const candidates:[string,string][]=[
  ["programs",copy.navPrograms],["equipment",equipmentWords[locale][0]!],["plans",planLabels[locale][0]!],
  ["coaching",copy.navCoaching],["hours",copy.navHours]
 ];
 const visible=(id:string)=>navigation.sections.some(section=>section.visible&&section.id===id);
 const destinations: Record<string,string>={
   plans:"membership",equipment:"facilities",gallery:"facilities",
   trainers:"coaching",about:"programs",contact:"contact"
 };
 if(gym?.branches.length&&visible("hours"))destinations.location="location";
 function menuItem(key:string,label:string){
   const id=destinations[key]??key;
   const active=path==="/"?current===id:path.split("/")[1]===key;
   return {href:home+"#"+id,label,active};
 }
 const links=candidates.filter(([key])=>key==="plans"||key==="equipment"||visible(key))
   .map(([key,label])=>menuItem(key,label));
 const pages=navigation.pages.map(p=>{
   const label=local(p.texts,locale).title;
   const id=destinations[p.slug];
   if(p.slug==="location"&&!id||id==="programs"&&!visible(id)||id==="coaching"&&!visible(id)){
     return {href:"/"+p.slug+(preview?"?preview=1":""),label,active:path==="/"+p.slug};
   }
   return menuItem(p.slug,label);
 });
 function update(patch:Partial<UserPreferences>){
  const next={...prefs,...patch};
  setPrefs(next);
  applyPreferences(next,gym?.color);
  if(onPreferences)onPreferences(next);else if(patch.locale||patch.clock||patch.calendar)router.refresh();
 }
 function close(){setPanel(null);drawer.current?.close()}
 useEffect(()=>{
  const el=header.current!;
  function track(){
   el.dataset.compact=String(window.scrollY>40);
   if(path!=="/")return;
   const line=Math.max(100,window.innerHeight*.32);
   const sections=["programs","coaching","facilities","hours","membership","location","faq","announcements","promotions","contact"].map(id=>document.getElementById(id)).filter(n=>n!==null);
   const last=window.scrollY+window.innerHeight>=document.documentElement.scrollHeight-2;
   const visible=sections.find(n=>{const rect=n.getBoundingClientRect();return rect.top<=line&&rect.bottom>line});
   activate((last?sections.sort((a,b)=>b.offsetTop-a.offsetTop)[0]:visible)?.id??"");
  }
  function outside(e:Event){if(!(e.target as Element).closest?.(".site-popup"))setPanel(null)}
  function resize(){if(getComputedStyle(el.querySelector(".site-menu")!).display==="none")drawer.current?.close();track()}
  track();
  window.addEventListener("scroll",track,{passive:true});window.addEventListener("resize",resize);
  document.addEventListener("pointerdown",outside);document.addEventListener("focusin",outside);
  return ()=>{window.removeEventListener("scroll",track);window.removeEventListener("resize",resize);document.removeEventListener("pointerdown",outside);document.removeEventListener("focusin",outside)};
 },[path]);
 const language=(mobile:boolean)=><select data-testid={mobile?"mobile-locale-select":"header-locale-select"} aria-label={c.languageLabel} value={locale} onChange={e=>update({locale:e.target.value as UserPreferences["locale"]})}>
 {SUPPORTED_LOCALES.map(l=><option key={l} value={l}>{getDictionary(l).meta.nativeName}</option>)}</select>;
 const theme=(mobile:boolean)=>{
  const dark=prefs.theme==="dark",Icon=dark?Moon:Sun;
  return <button className="theme-switch" type="button" data-testid={mobile?"mobile-theme-toggle":"header-theme-toggle"} aria-label={dark?c.lightMode:c.darkMode} title={dark?c.lightMode:c.darkMode} onClick={()=>update({theme:dark?"light":"dark"})}><Icon size={19} aria-hidden/>{mobile&&(dark?c.lightMode:c.darkMode)}</button>;
 };
 const nav=(items:typeof links)=>items.map(item=>{
   const hash=item.href.split("#")[1];
   const active=item.active?(hash?"location":"page"):undefined;
   if(path==="/"&&hash){
     return <a key={item.label} className="site-link" href={"#"+hash} onClick={close} aria-current={active}>{item.label}</a>;
   }
   return <Link key={item.label} className="site-link" href={item.href} onClick={close} aria-current={active}>{item.label}</Link>;
 });
 const accountLink=<Link className="site-account" href={account} aria-current={path===account?"page":undefined} onClick={close}>{accountLabel}</Link>;
 return <header className="site-header" ref={header} data-admin={admin} data-inner={!admin&&path!=="/"} onKeyDown={e=>{
  if(e.key==="Escape"&&panel){(panel==="more"?more:display).current?.focus();setPanel(null)}
 }}>
 <div className="site-container site-bar">
 <Link className="site-brand" href={home} aria-current={path==="/"&&!current?"page":undefined}>
 <span className="font-display site-mark" aria-hidden>{gym?<Image unoptimized src={gym.logo} width={36} height={36} alt=""/>:"AI"}</span>
 <span className="font-display truncate">{gym?.name??copy.brandName}</span></Link>
 <nav className="wide-nav" aria-label={dict.nav.navigationLabel}>
 {nav(links)}
 {!!pages.length&&<div className="site-popup">
 <button type="button" className="site-link" data-active={pages.some(p=>p.active)} ref={more} aria-expanded={panel==="more"} aria-controls="site-more" onClick={()=>setPanel(panel==="more"?null:"more")}>{words[locale][4]}<ChevronDown size={15}/></button>
 <div className="site-pop" id="site-more" hidden={panel!=="more"}>{nav(pages)}</div>
 </div>}
 </nav>
 <div className="site-tools">
 {language(false)}{theme(false)}
 <div className="site-popup">
 <button ref={display} type="button" aria-label={copy.displayPrefsButton} title={copy.displayPrefsButton} data-testid="display-prefs-toggle" aria-expanded={panel==="display"} aria-controls="site-display" onClick={()=>setPanel(panel==="display"?null:"display")}><SlidersHorizontal size={18}/></button>
 <div id="site-display" className="site-pop" hidden={panel!=="display"}>
 <strong>{c.calendarLabel}</strong>
 {(["gregorian","ethiopian"] as const).map(calendar=><button key={calendar} data-testid={"calendar-"+calendar} aria-pressed={prefs.calendar===calendar} onClick={()=>update({calendar})}>{calendar==="gregorian"?c.gregorianCalendar:c.ethiopianCalendar}</button>)}
 <strong>{c.clockLabel}</strong>
 {(["international","ethiopian"] as const).map(clock=><button key={clock} data-testid={"clock-"+clock} aria-pressed={prefs.clock===clock} onClick={()=>update({clock})}>{clock==="international"?c.internationalClock:c.ethiopianClock}</button>)}
 </div></div>
 </div>
 {!admin&&accountLink}
 {!role&&<Link className="site-join" href="/join" aria-current={path==="/join"?"page":undefined}>{memberWords[locale][1]}</Link>}
 <button type="button" aria-label={dict.nav.openMenu} aria-haspopup="dialog" aria-controls="mobile-nav-drawer" className="site-menu" onClick={()=>{setPanel(null);drawer.current?.showModal()}}><Menu/></button>
 </div>
 <dialog id="mobile-nav-drawer" ref={drawer} aria-label={dict.nav.navigationLabel} onClick={e=>{if(e.target===drawer.current)close()}}>
 <div className="site-drawer">
 <div className="flex items-center justify-between"><strong>{dict.nav.navigationLabel}</strong><button aria-label={dict.nav.closeMenu} onClick={close}><X/></button></div>
 <nav aria-label={dict.nav.navigationLabel}>{nav(links)}{nav(pages)}</nav>
 {accountLink}
 {language(true)}{theme(true)}
 <button data-testid="mobile-calendar-toggle" onClick={()=>update({calendar:prefs.calendar==="gregorian"?"ethiopian":"gregorian"})}>{prefs.calendar==="gregorian"?c.gregorianCalendar:c.ethiopianCalendar}</button>
 <button data-testid="mobile-clock-toggle" onClick={()=>update({clock:prefs.clock==="international"?"ethiopian":"international"})}>{prefs.clock==="international"?c.internationalClock:c.ethiopianClock}</button>
 </div></dialog>
 </header>;
}
