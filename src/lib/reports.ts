import {canonicalToEthiopian,getAddisCanonicalDate} from "./ethiopia/calendar";
import {adjusted,type Visit} from "./attendance";
import {summary,type Payment} from "./payments";
import type {Entry} from "./transfers";

export type Expense={id:string;branch:string;category:string;santim:number;date:string;until:string;image:boolean};
export type Ledger={branch:string;joined:string;status:string;payments:Payment[];events:Visit[]};
export type Filter={from:string;to:string;branch:string;period:"day"|"week"|"month"|"year";ethiopian:boolean};
const iso=(n:number)=>new Date(n).toISOString().slice(0,10);
const day=86400000;
export const weekday=(d:string)=>(new Date(d).getUTCDay()+6)%7;
export function periodKey(d:string,f:Filter){
 if(f.period==="week")return iso(Date.parse(d)-weekday(d)*day);
 if(f.period==="day")return d;
 const e=canonicalToEthiopian(d);
 const date=f.ethiopian?e.year+"-"+String(e.month).padStart(2,"0"):d;
 return date.slice(0,f.period==="month"?7:4);
}
// Derive, never append, one occurrence per schedule and Gregorian month.
export function occurrences(rows:Expense[],from:string,to:string){
 const result=new Map<string,Expense>();
 for(const row of rows){
 const start=new Date(row.date);
 const end=row.until||row.date;
 for(let i=0;i<=600;i++){
 const year=start.getUTCFullYear(),month=start.getUTCMonth()+i;
 const last=new Date(Date.UTC(year,month+1,0)).getUTCDate();
 const date=iso(Date.UTC(year,month,Math.min(last,start.getUTCDate())));
 if(date>end||date>to)break;
 if(date>=from)result.set(row.id+date,{...row,date,image:row.image&&date===row.date});
 }
 }
 return [...result.values()].sort((a,b)=>b.date.localeCompare(a.date));
}
export function report(f:Filter,people:Ledger[],proofs:Entry[],expenses:Expense[],today:string=getAddisCanonicalDate()){
 const scope=(b:string)=>!f.branch||b===f.branch;
 const inside=(date:string)=>date>=f.from&&date<=f.to;
 const prior=iso(Date.parse(f.from)-(Date.parse(f.to)-Date.parse(f.from)+day));
 const previous=(date:string)=>date>=prior&&date<f.from;
 const costs=occurrences(expenses.filter(x=>scope(x.branch)),f.from,f.to);
 const series=new Map<string,{revenue:number;expense:number}>();
 function bucket(date:string){
 const key=periodKey(date,f);
 if(!series.has(key))series.set(key,{revenue:0,expense:0});
 return series.get(key)!;
 }
 const mix=new Map<string,number>(),plans=new Map<string,{sales:number;amount:number}>();
 const heat=Array.from({length:7},()=>Array<number>(24).fill(0));
 const statuses=[0,0,0,0,0,0];
 let revenue=0,expense=0,balance=0,pending=0,pendingCount=0,joined=0,renewals=0,first=0,returning=0,old=0,retained=0,priorRevenue=0,todayCount=0;
 for(const x of costs){expense+=x.santim;bucket(x.date).expense+=x.santim}
 for(const p of proofs)if(scope(p.branch)&&!p.decision&&inside(getAddisCanonicalDate(new Date(p.submitted)))){pending+=p.terms.santim;pendingCount++}
 for(const m of people){
 if(scope(m.branch)){
 if(inside(m.joined))joined++;
 const state=summary(adjusted(m.payments,m.events),today as ReturnType<typeof getAddisCanonicalDate>);
 const i=m.status==="pending"?0:m.status==="rejected"?1:m.status==="suspended"?2:!state.last?3:state.active?4:5;
 statuses[i]=statuses[i]!+1;
 }
 let before=false,current=false,isNew=false;
 for(const p of m.payments){
 if(!scope(p.branch))continue;
 if(previous(p.paid)){priorRevenue+=p.santim;before=true}
 if(!inside(p.paid))continue;
 current=true;
 if(p.version===0)isNew=true;else renewals++;
 revenue+=p.santim;balance+=p.balance;bucket(p.paid).revenue+=p.santim;
 const method=p.provider||p.method;
 mix.set(method,(mix.get(method)??0)+p.santim);
 const name=p.pass.terms.name;
 const plan=plans.get(name)??{sales:0,amount:0};
 plan.sales++;plan.amount+=p.santim;plans.set(name,plan);
 }
 if(before){old++;if(current)retained++}
 if(current){if(isNew)first++;else returning++}
 for(const e of m.events){
 if(!e.accepted||!scope(e.branch))continue;
 const date=getAddisCanonicalDate(new Date(e.instant));
 if(date===today)todayCount++;
 if(inside(date)){
 const row=heat[weekday(date)]!,h=(new Date(e.instant).getUTCHours()+3)%24;
 row[h]=row[h]!+1;
 }
 }
 }
 return {revenue,expense,net:revenue-expense,balance,pending,pendingCount,joined,renewals,first,returning,todayCount,statuses,heat,costs,
 growth:priorRevenue?(revenue-priorRevenue)*100/priorRevenue:null,retention:old?retained*100/old:null,
 series:[...series].sort(([a],[b])=>a.localeCompare(b)),mix:[...mix],plans:[...plans].sort((a,b)=>b[1].sales-a[1].sales)};
}
export type Report=ReturnType<typeof report>;
