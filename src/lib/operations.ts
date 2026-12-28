import {adjusted,type Visit} from "./attendance";
import {summary,type Payment} from "./payments";
import type {Member} from "./members";
import {getAddisCanonicalDate} from "./ethiopia/calendar";

export function activity(m:Pick<Member,'status'|'id'|'full_name'|'member_code'>,payments:Payment[],events:Visit[],today=getAddisCanonicalDate()){
 const s=summary(adjusted(payments,events),today);
 const status:'active'|'pending'|'suspended'|'rejected'|'expired'|'unpaid'=m.status==="pending"||m.status==="rejected"||m.status==="suspended"?m.status:
 !s.last?"unpaid":s.active?"active":"expired";
 return {id:m.id,name:m.full_name,code:m.member_code,status,soon:status==="active"&&s.days>0&&s.days<=3&&!s.visits,
 payments:payments.map(({paid,instant,method,santim})=>({paid,instant,method,santim})),
 entries:events.filter(e=>e.accepted).map(({date,instant,location})=>({date,instant,location}))};
}
export type Activity=ReturnType<typeof activity>;
export type Directory={today:string;rows:Activity[]};
export function matches(row:Activity,key:string){
 if(key==="all")return true;
 if(key==="inactive")return row.status==="expired"||row.status==="suspended"||row.status==="unpaid";
 return key==="soon"?row.soon:row.status===key;
}
