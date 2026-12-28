"use client";
import {Operations,copy} from "./Operations";
import {LayoutDashboard,Menu,X,History,Coins,Landmark} from "lucide-react";
import {useRef} from "react";
import {Reception,reception} from "./Reception";
import {Telegram} from "../members/Telegram";
import {Reports} from "./Reports";
import {reportWords} from "@/lib/report-copy";
import {Inbox} from "../members/Feedback";
import {feedbackWords} from "@/lib/feedback";
import {MessageSquare,ChartColumn,Send,ScanLine} from "lucide-react";
import {Transfers,useTransferCount} from "../members/Transfers";
import {labels as transfers} from "@/lib/transfers";
import {Wallet} from "lucide-react";
import {Members} from "../members/Members";
import {words as memberWords} from "@/lib/members";
import {Users} from "lucide-react";
import {Plans} from "./Plans";
import {labels} from "@/lib/plan-labels";
import { WebEditor } from "./WebEditor";
import {useState,type ReactNode} from "react";
import {Building2,MapPin,Images,KeyRound,UserRoundCog,ExternalLink,Tags} from "lucide-react";
import type {Locale} from "@/lib/i18n/types";
import type {Gym} from "@/lib/gym";
import {GymSettings} from "./GymSettings";
import "./workspace.css";

export const words={
 en:["Gym profile","Branches","Website","My login","Customer help","View website","Account","Gym","Next: branches","Social links (optional)","Preview","Change your login phone or password. Leave any unchanged field blank.","Verify the customer’s identity before resetting their password or phone number.","Use the phone number visitors should call.","Add your address, opening hours and map location.","Choose logo","Add a logo before publishing.","Map coordinates","Copy the two numbers from Google Maps, e.g. 9.01, 38.76.","Check this field","Save and publish","Back to profile"],
 am:["የጂም መረጃ","ቅርንጫፎች","ድረ ገጽ","የእኔ መግቢያ","የደንበኛ እርዳታ","ድረ ገጹን ይመልከቱ","መለያ","ጂም","ቀጥሎ ቅርንጫፎች","ማኅበራዊ ሚዲያ (አማራጭ)","ቅድመ እይታ","የመግቢያ ስልክ ወይም የይለፍ ቃል ይቀይሩ።","መጀመሪያ የደንበኛውን ማንነት ያረጋግጡ።","ለጎብኚዎች የሚታይ ስልክ ያስገቡ።","አድራሻ፣ የሥራ ሰዓትና ቦታ ያስገቡ።","አርማ ይምረጡ","አርማ ያክሉ።","የካርታ መጋጠሚያ","ከGoogle Maps ይቅዱ። 9.01, 38.76","ያረጋግጡ","አስቀምጥና አትም","ወደ ጂም መረጃ"],
 om:["Ibsa jiimii","Dameewwan","Marsariitii","Seensa koo","Gargaarsa maamilaa","Marsariitii ilaali","Herrega","Jiimii","Itti aanee dameewwan","Miidiyaa hawaasaa (filannoo)","Dursee ilaali","Bilbila ykn jecha iccitii jijjiiri.","Eenyummaa maamilaa mirkaneessi.","Bilbila daawwattoonni itti bilbilan galchi.","Teessoo, sa’aatii hojii fi bakka galchi.","Asxaa filadhu","Asxaa dabali.","Bakka kaartaa","Google Maps irraa garagalchi. 9.01, 38.76","Mirkaneessi","Olkaa’iitii maxxansi","Ibsa jiimiitti deebi’i"]
} as const;

export function AdminWorkspace({calendar,clock,locale,initial,phone,media,logout,security,recovery}:{
 calendar?:string;clock?:string;locale:Locale;initial:Gym|null;phone:string;media:ReactNode;logout:ReactNode;security:ReactNode;recovery:ReactNode
}){
 const [page,setPage]=useState(12);
 const [mode,setMode]=useState("");
 const drawer=useRef<HTMLDialogElement>(null);
 const c=copy[locale].split("|"),r=reportWords[locale];
 const [opened,open]=useState(false);
 const w=words[locale];
 const [target,jump]=useState<{id:string;renew:boolean}>();
 const go=(n:number,view="")=>{drawer.current?.close();setMode(view);jump(undefined);setPage(n);if(n===2)open(true);window.scrollTo(0,0)};
 const groups=[
 {label:c[18],items:[12,6,4,14]},
 {label:c[14],items:[13,5,15,10]},
 {label:c[13],items:[0,1,2,3]},
 {label:c[3],items:[16,9,7,8,11]}
 ];
 const icons=[Building2,MapPin,Images,Tags,Users,Wallet,ScanLine,KeyRound,UserRoundCog,Send,ChartColumn,MessageSquare,LayoutDashboard,Wallet,History,Coins,Landmark];
 const count=useTransferCount();
 const titles=[...w.slice(0,3),labels[locale][0],memberWords[locale][0],transfers[locale][0],reception[locale][9],...w.slice(3,5),"Telegram",c[15],feedbackWords[locale][0],c[0],c[2],c[17],r[10],c[20]];
 const navigation=<nav aria-label="Admin">
   {groups.map(group=><div key={group.label}>
     <p>{group.label}</p>
     {group.items.map(i=>{
       const Icon=icons[i]!;
       return <button key={i} type="button" aria-current={page===i?"page":undefined} onClick={()=>go(i)}>
         <Icon aria-hidden size={18}/>{titles[i]}{i===5&&count}
       </button>;
     })}
   </div>)}
 </nav>;
 const profile=(id:string)=>{go(4);jump({id,renew:false})};
 return <div className="workspace">
 <aside>
 <button className="ops-menu chip" onClick={()=>drawer.current?.showModal()}><Menu/>{c[4]}</button>
 {navigation}
 <dialog className="ops-drawer" ref={drawer} aria-label={c[4]}>
 <button className="chip" onClick={()=>drawer.current?.close()}><X/>{c[4]}</button>
 {navigation}
 </dialog>
 <div className="ops-dock">{[12,6,4,13].map(i=>{
 const Icon=icons[i]!;
 return <button key={i} aria-current={page===i?"page":undefined} onClick={()=>go(i)}><Icon size={21}/>{i===6?c[1]:titles[i]}</button>
 })}</div>
 <div className="exit"><a href="/" target="_blank" rel="noopener"><ExternalLink size={16}/>{w[5]}</a>{logout}</div>
 </aside>
 <main id="main-content">
 <h1>{titles[page]}</h1>
 {page===13&&<div className="ops-actions"><button className="chip" onClick={()=>go(5)}>{r[22]}{count}</button><button className="chip" onClick={()=>go(5,"rejected")}>{transfers[locale][19]}</button><button className="chip" onClick={()=>go(15)}>{r[10]}</button></div>}
 {[12,13,14].includes(page)&&<Operations key={page+mode} locale={locale} page={page} mode={mode} go={go} profile={profile}/>}
 {page===10&&<div className="ops-actions">{[r[9],c[11],c[12],r[20]].map((title,i)=><button key={i} className="chip" onClick={()=>go(10,String([0,4,2,3][i]))}>{title}</button>)}</div>}
 <div hidden={page>1}><GymSettings initial={initial} locale={locale} page={page} go={go} w={w}/></div>
 <div hidden={page!==2}>{opened&&<WebEditor locale={locale} media={media}/>}</div>
 {page===3&&<Plans locale={locale}/>}
 {page===4&&<Members mode={mode} key={target?.id??mode} target={target} locale={locale}/>}
 {(page===5||page===16)&&<Transfers key={page+mode} initialTab={page===16?1:mode==="rejected"?19:17} locale={locale}/>}
 {page===6&&<Reception locale={locale} open={(id,renew)=>{go(4);jump({id,renew})}}/>}
 {page===7&&<section className="panel"><p data-testid="admin-phone">{phone}</p><p className="hint">{w[11]}</p>{security}</section>}
 {page===11&&<Inbox locale={locale}/>}
 {(page===10||page===15)&&<Reports key={page+mode} initialTab={page===15?1:Number(mode)} locale={locale} calendar={calendar} clock={clock}/>}
 {page===9&&<Telegram admin locale={locale}/>}
 {page===8&&<section className="panel"><p className="hint">{w[12]}</p>{recovery}</section>}
 </main></div>
}
