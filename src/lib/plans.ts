import {z} from "zod";
import * as cal from "./ethiopia/calendar";
import {getAddisLocalTime,formatTime24} from "./ethiopia/clock";

export const units=["days","weeks","months","ethMonths","years","ethYears","visits"] as const;
const time=z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
export const planSchema=z.object({
 id:z.string().uuid(),name:z.string().trim().min(1).max(80),
 santim:z.number().int().positive().max(9999999999),
 unit:z.enum(units),amount:z.number().int().positive().max(9999),
 branches:z.array(z.string().uuid()).max(100),daily:z.number().int().positive().max(999).nullable(),
 window:z.tuple([time,time]).nullable(),published:z.boolean()
}).refine(p=>!p.window||p.window[0]!==p.window[1])
.refine(p=>p.amount<=[3650,520,120,130,10,10,9999][units.indexOf(p.unit)]!);
export type Plan=z.infer<typeof planSchema>;
export function price(value:string){
 if(!/^\d{1,8}(\.\d{1,2})?$/.test(value))return 0;
 const [whole,fraction=""]=value.split(".");
 return Number(whole)*100+Number(fraction.padEnd(2,"0"));
}
export function newPlan():Plan{
 return {id:crypto.randomUUID(),name:"",santim:0,unit:"days",amount:30,branches:[],daily:null,window:null,published:false};
}
const day=(date:string)=>cal.gregorianToJdn(cal.parseCanonicalDate(date));
export function remaining(end:string,today=cal.getAddisCanonicalDate()){
 return Math.max(0,day(end)-day(today));
}
// All dates represent Addis Ababa civil days. The end date is excluded.
function expiry(start:string,{unit,amount}:Plan){
 if(unit==="visits")return null;
 if(unit==="days"||unit==="weeks")return cal.formatCanonicalDate(cal.jdnToGregorian(day(start)+amount*(unit==="days"?1:7)));
 const eth=unit==="ethMonths"||unit==="ethYears",size=eth?13:12;
 const date=eth?cal.canonicalToEthiopian(start):cal.parseCanonicalDate(start);
 const offset=date.month-1+amount*(unit==="years"||unit==="ethYears"?size:1);
 const year=date.year+Math.floor(offset/size),month=offset%size+1;
 const last=eth?cal.daysInEthiopianMonth(year,month):cal.daysInGregorianMonth(year,month);
 return (eth?cal.ethiopianToCanonical:cal.formatCanonicalDate)({year,month,day:Math.min(date.day,last)});
}
export function purchase(plan:Plan,activation=cal.getAddisCanonicalDate(),previousEnd?:string){
 const terms=planSchema.parse(plan);
 const start=terms.unit!=="visits"&&previousEnd&&remaining(previousEnd,activation)>0?previousEnd:activation;
 return {terms,start,end:expiry(start,terms),visits:terms.unit==="visits"?terms.amount:null};
}
export function eligible(pass:ReturnType<typeof purchase>,branch:string,usedToday:number,instant=new Date()){
 const date=cal.getAddisCanonicalDate(instant),t=formatTime24(getAddisLocalTime(instant)).slice(0,5);
 const {branches,daily,window:w}=pass.terms;
 return date>=pass.start&&(!pass.end||date<pass.end)&&(pass.visits===null||pass.visits>0)
 &&(!branches.length||branches.includes(branch))&&(daily===null||usedToday<daily)
 &&(!w||(w[0]<w[1]?t>=w[0]&&t<w[1]:t>=w[0]||t<w[1]));
}
