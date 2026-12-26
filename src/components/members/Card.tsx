"use client";
import {useState,useEffect} from "react";
import {createPortal} from "react-dom";
import Image from "next/image";
import QRCode from "qrcode";
import {useGym} from "@/components/GymProvider";
import type {Locale} from "@/lib/i18n/types";
import type {Member} from "@/lib/members";
import {receiptPdf} from "@/lib/receipt-pdf";
import {payWords} from "@/lib/payments";
const labels={
 en:["Member card","QR only","Wallet card","Replace lost card","Revoke card","The old QR will stop working. Continue?","Card revoked","Print cards · A4","Select up to 8 members","Card unavailable. Refresh and try again."],
 am:["የአባልነት ካርድ","QR ብቻ","የኪስ ካርድ","የጠፋ ካርድ ቀይር","ካርድ ሰርዝ","የቀድሞው QR አይሰራም። ይቀጥሉ?","ካርዱ ተሰርዟል","ካርዶች አትም · A4","እስከ 8 አባላት ይምረጡ","ካርዱ አልተገኘም። ደግመው ይሞክሩ።"],
 om:["Kaardii miseensaa","QR qofa","Kaardii kiishaa","Kaardii bade bakka buusi","Kaardii haqi","QR duraanii ni dhaabbata. Itti fufuu?","Kaardiin haqame","Kaardii maxxansi · A4","Miseensota hanga 8 filadhu","Kaardiin hin argamne. Irra deebi’i."]
};
type Card={id:string;name:string;photo:string;code:string;token:string;version:number};
async function fetchCard(id:string,action="get",version?:number):Promise<Card>{
 const r=await fetch("/api/cards",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id,action,version})});
 if(!r.ok)throw Error();
 return r.json();
}
const options={margin:5,scale:12,errorCorrectionLevel:"Q" as const};
async function page(cards:Card[],qrOnly:boolean,gym:{name:string;logo:string}|null){
 const c=document.createElement("canvas");c.width=2520;c.height=3564;
 const ctx=c.getContext("2d")!;
 ctx.fillStyle="white";ctx.fillRect(0,0,c.width,c.height);
 const font=getComputedStyle(document.body).fontFamily;
 await document.fonts.load("bold 44px "+font,"አባል");
 async function photo(src:string,x:number,y:number,size:number){
 const img=new window.Image();img.src=src;await img.decode();
 const a=Math.min(img.width,img.height);
 ctx.drawImage(img,(img.width-a)/2,(img.height-a)/2,a,a,x,y,size,size);
 }
 for(const [i,item] of cards.entries()){
 if(!item.token)throw Error();
 ctx.save();ctx.translate(162+i%2*1170,162+Math.floor(i/2)*840);
 ctx.strokeStyle="#979797";ctx.lineWidth=2;ctx.strokeRect(0,0,qrOnly?600:1020,qrOnly?600:648);
 if(!qrOnly){
 ctx.fillStyle="#101713";ctx.fillRect(0,0,1020,132);
 if(gym?.logo)await photo(gym.logo,29,17,98);
 ctx.fillStyle="white";ctx.font="bold 48px "+font;ctx.fillText(gym?.name??"Gym",146,84,830);
 await photo(item.photo,36,158,263);
 ctx.fillStyle="#101713";ctx.font="bold 43px "+font;ctx.fillText(item.name,36,503,478);ctx.font="36px "+font;ctx.fillText(item.code,36,580,478);
 }
 const code=await QRCode.toCanvas(item.token,options);
 ctx.imageSmoothingEnabled=false;
 ctx.drawImage(code,qrOnly?30:534,qrOnly?30:150,qrOnly?540:468,qrOnly?540:468);
 ctx.restore();
 }
 return c;
}
export function Cards({locale,id,admin=false,rows,defaultOpen=false}:{locale:Locale;id?:string;admin?:boolean;rows?:Member[];defaultOpen?:boolean}){
 const gym=useGym(),w=labels[locale],p=payWords[locale];
 const [card,set]=useState<Card>(),[qr,show]=useState(""),[selected,pick]=useState<string[]>([]),[only,toggle]=useState(false),[busy,wait]=useState(false),[error,fail]=useState(false),[sheet,preview]=useState<HTMLCanvasElement>();
 useEffect(()=>{
  if(!defaultOpen||!id)return;
  let live=true;
  void fetchCard(id,"get").then(async value=>{
   if(!live)return;
   const dataUrl=value.token?await QRCode.toDataURL(value.token,options):"";
   if(!live)return;
   set(value);show(dataUrl);fail(false);
  }).catch(()=>{if(live)fail(true)});
  return ()=>{live=false};
 },[defaultOpen,id]);
 async function run(task:()=>Promise<void>){
 wait(true);fail(false);try{await task()}catch{fail(true)}finally{wait(false)}
 }
 function load(action="get"){
 if(!id||action!=="get"&&!confirm(w[5]))return;
 void run(async()=>{const value=await fetchCard(id,action,card?.version);set(value);show(value.token?await QRCode.toDataURL(value.token,options):"")});
 }
 function output(print:boolean){
 void run(async()=>{
 const list=await Promise.all((id?[id]:selected).map(i=>fetchCard(i)));
 const c=await page(list,only,gym);
 if(print)return preview(c);
 const url=URL.createObjectURL(receiptPdf(c)),a=document.createElement("a");a.href=url;a.download=(card?.code??"cards")+".pdf";a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);
 });
 }
 const btn="rounded-lg border border-[var(--border)] px-4 py-2 text-sm font-semibold";
 return <details open={defaultOpen||undefined} className="my-3 rounded-xl border border-[var(--border)] p-4" onToggle={e=>{if(e.currentTarget.open&&id&&!card&&!busy)load()}}>
 <summary className="cursor-pointer font-bold text-[var(--brand-accent-text)]">{rows?w[7]:w[0]}</summary>
 <fieldset disabled={busy} className="mt-3 space-y-3">
 {rows&&<><p>{w[8]} · {selected.length}/8</p><div className="max-h-56 overflow-auto">{rows.filter(r=>["active","approved"].includes(r.status)).map(r=><label key={r.id} className="block py-2"><input type="checkbox" checked={selected.includes(r.id)} disabled={selected.length>=8&&!selected.includes(r.id)} onChange={e=>pick(e.target.checked?[...selected,r.id]:selected.filter(i=>i!==r.id))}/> {r.full_name} · {r.member_code}</label>)}</div></>}
 {card&&(!card.token?<p>{w[6]}</p>:<div className="max-w-sm rounded-xl bg-white p-3 text-center text-black">
 <strong>{gym?.name}</strong><Image alt="QR" unoptimized src={qr} width={320} height={320} className="mx-auto w-full max-w-80"/>
 <p>{card.name} · {card.code}</p></div>)}
 {(card?.token||selected.length>0)&&<div className="flex flex-wrap gap-2">
 <select className="rounded border bg-[var(--surface)] p-2" aria-label={w[0]} value={only?"qr":"wallet"} onChange={e=>toggle(e.target.value==="qr")}><option value="wallet">{w[2]}</option><option value="qr">{w[1]}</option></select>
 <button className={btn} onClick={()=>output(true)}>{p[9]}</button><button className={btn} onClick={()=>output(false)}>{p[10]}</button></div>}
 {admin&&card&&<div className="flex flex-wrap gap-4 text-sm underline"><button onClick={()=>load("replace")}>{w[3]}</button>{card.token&&<button onClick={()=>load("revoke")}>{w[4]}</button>}</div>}
 {busy&&<p>…</p>}{error&&<p role="alert">{w[9]}</p>}</fieldset>
 {sheet&&createPortal(<dialog className="card-sheet m-auto max-h-[95vh] w-[min(95vw,650px)] bg-white text-black" ref={el=>{if(el&&!el.open)el.showModal()}} onCancel={()=>preview(undefined)}>
 <style>{'@media print{@page{size:A4;margin:0}body > :not(.card-sheet){display:none!important}.card-sheet{position:static!important;width:100%!important;max-width:none!important;max-height:none!important;overflow:visible!important}.card-sheet::backdrop{background:white}.card-sheet canvas{height:296mm;width:209mm}}'}</style>
 <div className="flex justify-between p-4 print:hidden"><button onClick={()=>preview(undefined)}>{p[19]}</button><button onClick={()=>window.print()}>{p[9]}</button></div>
 <canvas width={sheet.width} height={sheet.height} className="w-full" ref={el=>{el?.getContext("2d")?.drawImage(sheet,0,0)}}/></dialog>,document.body)}
 </details>
}
