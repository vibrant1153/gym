import {it,expect} from "vitest";
import {activity,matches} from "../../src/lib/operations";
import type {Payment} from "../../src/lib/payments";
import type {Visit} from "../../src/lib/attendance";
import {getAddisCanonicalDate} from "../../src/lib/ethiopia/calendar";
const today=getAddisCanonicalDate(new Date("2026-12-26T21:30:00Z"));
const member={id:"a",full_name:"Selam",member_code:"001",status:"approved" as const};
const payment=(end:string|null,visits:number|null=null)=>({number:"1",pass:{end,visits}} as Payment);
it("distinguishes unpaid, pending and suspended accounts",()=>{
 expect(activity(member,[],[],today).status).toBe("unpaid");
 expect(activity({...member,status:"pending"},[],[],today).status).toBe("pending");
 expect(matches(activity({...member,status:"suspended"},[payment("2027-01-04")],[],today),"inactive")).toBe(true);
});
it("counts Addis days, includes soon in active and keeps expired receipts",()=>{
 const soon=activity(member,[payment("2026-12-30")],[],today);
 expect(soon.soon).toBe(true);
 expect(matches(soon,"active")).toBe(true);
 expect(activity(member,[payment("2026-12-31")],[],today).soon).toBe(false);
 const expired=activity(member,[payment(today)],[],today);
 expect(expired.status).toBe("expired");
 expect(expired.payments).toHaveLength(1);
});
it("counts only confirmed visits against a visit pack",()=>{
 const visits=[{accepted:false,receipt:"1"} as Visit];
 expect(activity(member,[payment(null,1)],visits,today).status).toBe("active");
 visits.push({accepted:true,receipt:"1"} as Visit);
 const used=activity(member,[payment(null,1)],visits,today);
 expect(used.entries).toHaveLength(1);
 expect(used.status).toBe("expired");
});
