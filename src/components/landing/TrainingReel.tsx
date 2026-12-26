"use client";
import Image from "next/image";
import {useRef,useState} from "react";
import {motion,useReducedMotion,useScroll,useTransform} from "motion/react";
import type {SiteMediaAsset} from "@/lib/media/gallery";
import type {Locale} from "@/lib/i18n/types";
import "./training-reel.css";

type Props={slides:readonly SiteMediaAsset[];locale:Locale;label:string};

export function TrainingReel({slides,locale,label}:Props){
 const target=useRef<HTMLDivElement>(null);
 const reduced=useReducedMotion();
 const [paused,pause]=useState(false);
 const {scrollYProgress}=useScroll({target,offset:["start end","end start"]});
 const shift=useTransform(scrollYProgress,[0,1],["7vw","-7vw"]);
 if(slides.length<2)return null;
 // Repeat whole sequences so the two halves meet without a visible jump.
 const sequence=Array.from({length:Math.ceil(6/slides.length)},()=>slides).flat();
 return <div ref={target} className="training-reel" role="group" aria-label={label}
  tabIndex={reduced?undefined:0} data-paused={paused}
  onKeyDown={e=>{if(e.key===" "){e.preventDefault();pause(v=>!v)}}}
  onClick={()=>pause(v=>!v)}
  aria-keyshortcuts="Space">
  <motion.div style={{x:reduced?0:shift}} aria-hidden>
   <div className="reel-track" style={{animationDuration:sequence.length*3.4+"s"}}>
    {[0,1].map(n=><div className="reel-run" key={n}>
     {sequence.map((slide,i)=><figure className="reel-frame" key={i}>
      <Image src={slide.imageUrl} alt="" fill sizes="(max-width:700px) 48vw,24vw"
       unoptimized={!slide.imageUrl.startsWith("/images/")} draggable={false} className="object-cover"/>
      <figcaption>{slide.title[locale]}</figcaption>
     </figure>)}
    </div>)}
   </div>
  </motion.div>
 </div>;
}

export function SplitPhotos({primary,secondary,description}:{primary:string;secondary:string;description:string}){
 const target=useRef<HTMLDivElement>(null);
 const reduced=useReducedMotion();
 const {scrollYProgress}=useScroll({target,offset:["start end","end start"]});
 const front=useTransform(scrollYProgress,[0,1],["-9%","9%"]);
 const back=useTransform(scrollYProgress,[0,1],["16%","-16%"]);
 return <div className="split-photos lg:col-span-7" ref={target}>
  {[secondary,primary].map((src,i)=><motion.div key={i} className="split-panel" style={{y:reduced?0:i?front:back}}>
   <Image src={src} fill alt={i?description:""} unoptimized={!src.startsWith("/images/")} sizes={i?"(min-width:1024px) 40vw,68vw":"(min-width:1024px) 20vw,32vw"} className="object-cover"/>
  </motion.div>)}
 </div>;
}
