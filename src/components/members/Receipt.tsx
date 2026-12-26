"use client";
import {useGym} from "@/components/GymProvider";
import {payWords,type Payment} from "@/lib/payments";
import {words} from "@/lib/members";
import {receiptPdf} from "@/lib/receipt-pdf";
import {canonicalToEthiopian} from "@/lib/ethiopia/calendar";
import type {Locale} from "@/lib/i18n/types";
import {useRef,useState} from "react";
import {createPortal} from "react-dom";

export function dates(iso:string){
 const {year,month,day}=canonicalToEthiopian(iso);
 return iso+"  /  "+year+"-"+String(month).padStart(2,"0")+"-"+String(day).padStart(2,"0")+" EC";
}
export function Receipt({row,locale}:{row:Payment;locale:Locale}){
 const gym=useGym(),t=payWords[locale],w=words[locale];
 const ref=useRef<HTMLCanvasElement>(null),[open,set]=useState(false),[error,fail]=useState(false);
 async function draw(){
 const canvas=ref.current!;
 const ctx=canvas.getContext("2d")!;
 const font=getComputedStyle(document.body).fontFamily+", "+getComputedStyle(document.documentElement).getPropertyValue("--font-ethiopic").trim().replace(/^$/,"sans-serif");
 await document.fonts.load("36px "+font,"ክፍያ ደረሰኝ "+row.name);
 ctx.fillStyle="#fff";ctx.fillRect(0,0,1500,2123);
 if(gym?.logo){const img=new Image();img.src=gym.logo;await img.decode();ctx.drawImage(img,90,85,130,130)}
 ctx.fillStyle="#101713";ctx.font="bold 56px "+font;ctx.fillText(gym?.name??"",255,150,1120);
 ctx.font="34px "+font;ctx.fillText(gym?.phone??"",255,207);
 ctx.fillStyle=gym?.color??"#35ef32";ctx.fillRect(90,270,1320,14);
 ctx.fillStyle="#101713";ctx.font="bold 52px "+font;ctx.fillText(t[3]+"  #"+row.number,90,385,1300);
 const rows=[
 [t[18],row.name+" · "+row.code],[w[5],row.location],[w[6],row.pass.terms.name],
 [row.provider??t[11],(row.santim/100).toFixed(2)+" ETB"],[t[4],dates(row.paid)],[t[5],dates(row.pass.start)],
 [t[6],row.pass.end?dates(row.pass.end):t[17]+" · "+row.pass.visits+" "+t[13]],
 [t[7],"0.00 ETB"],[t[8],row.operator]
 ] as const;
 rows.forEach(([label,value],i)=>{
 const y=540+i*155;
 ctx.font="36px "+font;ctx.fillStyle="#44524a";ctx.fillText(label,90,y,365);
 ctx.fillStyle="#101713";ctx.font="bold 38px "+font;ctx.fillText(value,480,y,920);
 ctx.fillStyle="#dbe2de";ctx.fillRect(90,y+55,1320,2);
 });
 if(row.reference){ctx.fillStyle="#101713";ctx.font="32px "+font;ctx.fillText("Ref. "+row.reference,90,1990,1300)}
 }
 async function action(print:boolean){
 try{
 await draw();
 if(print){set(true);return}
 const url=URL.createObjectURL(receiptPdf(ref.current!));
 const a=document.createElement("a");a.download=row.number+".pdf";a.href=url;a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);
 }catch{fail(true)}
 }
 return <div className="mt-2 flex flex-wrap gap-4 text-sm">
 <button type="button" className="underline" onClick={()=>action(false)}>{t[10]}</button>
 <button type="button" className="underline" onClick={()=>action(true)}>{t[9]}</button>
 <canvas ref={ref} hidden width={1500} height={2123}/>
 {error&&<p role="alert">{w[39]}</p>}
 {open&&createPortal(<dialog ref={el=>{if(el&&!el.open)el.showModal()}} onCancel={()=>set(false)} className="receipt-sheet m-auto max-h-[95vh] w-[min(95vw,600px)] bg-white text-black">
 <style>{'@media print{@page{size:A4;margin:0}body > :not(.receipt-sheet){display:none!important}.receipt-sheet{position:static!important;width:100%!important;max-width:none!important;max-height:none!important;overflow:visible!important}.receipt-sheet::backdrop{background:white}.receipt-sheet canvas{height:296mm;width:209mm}}'}</style>
 <div className="flex justify-between p-4 print:hidden"><button onClick={()=>set(false)}>{t[19]}</button><button onClick={()=>window.print()}>{t[9]}</button></div>
 <canvas className="w-full" width={1500} height={2123} ref={el=>{if(el)el.getContext("2d")?.drawImage(ref.current!,0,0)}}/>
 </dialog>,document.body)}
 </div>
}
