import {eligible} from "./plans";
import {summary,type Payment} from "./payments";
import {getAddisCanonicalDate} from "./ethiopia/calendar";
export type Visit={request:string;branch:string;location:string;operator:string;instant:string;date:string;receipt:string;accepted:boolean};
export function adjusted(rows:Payment[],events:Visit[]){
 const used=new Map<string,number>();
 for(const e of events)if(e.accepted)used.set(e.receipt,(used.get(e.receipt)??0)+1);
 return rows.map(r=>r.pass.visits===null?r:{...r,pass:{...r.pass,visits:Math.max(0,r.pass.visits-(used.get(r.number)??0))}});
}
export function assess(rows:Payment[],events:Visit[],status:string,branch:string,now=new Date()){
 const date=getAddisCanonicalDate(now),visits=events.filter(e=>e.accepted),today=visits.filter(e=>e.date===date);
 const paid=adjusted(rows,events);
 const {days,end,last,active,visits:left}=summary(paid,date);
 const current=paid.filter(r=>r.pass.start<=date&&(r.pass.end?date<r.pass.end:!!r.pass.visits)).sort((a,b)=>Number(!a.pass.end)-Number(!b.pass.end));
 const selected=current.find(r=>eligible(r.pass,branch,today.length,now));
 const state=status==="suspended"||status==="rejected"?4:status==="frozen"?5:status==="pending"||!last?3:!active?2:days>0&&days<=3&&!left?1:0;
 const terms=current[0]?.pass.terms;
 const reason=state>1||selected?0:!current.some(r=>!r.pass.terms.branches.length||r.pass.terms.branches.includes(branch))?6:
 current.some(r=>eligible(r.pass,branch,0,now))?7:8;
 return {state,reason,allowed:state<=1&&!!selected,days,end,left,plan:selected?.pass.terms.name??terms?.name??last?.pass.terms.name,receipt:selected?.number??"",lastPaid:last?.paid,amount:last?.santim,balance:last?.balance,lastEntry:visits.at(-1)?.instant,today:today.length,here:today.filter(e=>e.branch===branch).length,version:events.length};
}
