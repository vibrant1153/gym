import type {Locale} from "./i18n/types";
import type {Plan} from "./plans";
import {copy} from "./plan-examples";
import {labels} from "./plan-labels";
import {localToEthiopianClock,parseLocalTime} from "./ethiopia/clock";
export const price=(santim:number)=>(santim/100).toLocaleString("en",{maximumFractionDigits:2})+" ETB";
export const featured=(name:string)=>Object.values(copy).some(words=>words[3].toLowerCase()===name.trim().toLowerCase());
export function hours(plan:Plan,l:Locale){
 if(!plan.window)return labels[l][30];
 const times=plan.window.map(parseLocalTime);
 const local=times.map(t=>localToEthiopianClock(t).hour12+":"+String(t.minute).padStart(2,"0"));
 const period=times.map(t=>t.hour24>=12?"PM":"AM");
 const standard=times.map((t,i)=>(t.hour24%12||12)+":"+String(t.minute).padStart(2,"0")+(i||period[0]!==period[1]?" "+period[i]:""));
 return local.join("–")+" "+{en:"local time",am:"የአገር ውስጥ ሰዓት",om:"saʼaatii biyya keessaa"}[l]+" ("+standard.join("–")+")";
}
