import {expect,it} from "vitest";
import {makePayment,summary,Conflict} from "../../src/lib/payments";
import {newPlan} from "../../src/lib/plans";
const plan={...newPlan(),name:"Monthly",santim:200000,published:true};
const input={request:crypto.randomUUID(),member:crypto.randomUUID(),branch:crypto.randomUUID(),version:0,plan:plan.id,santim:200000};
const who={operator:"admin",name:"ሰላም",code:"M-1",location:"Bole"};
const first=makePayment([],input,plan,who,new Date("2026-11-30T21:00Z"));
const next={...input,request:crypto.randomUUID(),version:1};
it("records one cash receipt for a retry, including the original terms",()=>{
 expect(first.paid).toBe("2026-12-01");
 expect(first.pass.end).toBe("2026-12-31");
 expect(makePayment([first],input,{...plan,name:"Changed"},who)).toEqual(first);
 expect(()=>makePayment([first],{...input,request:crypto.randomUUID()},plan,who)).toThrow(Conflict);
 expect(()=>makePayment([first],input,plan,{...who,operator:"other"})).toThrow(Conflict);
});
it("rejects partial, excessive, hidden or out-of-branch sales",()=>{
 for(const santim of [0,199999,200001])expect(()=>makePayment([],{...input,santim},plan,who)).toThrow(Conflict);
 for(const change of [{published:false},{branches:[crypto.randomUUID()]}])expect(()=>makePayment([],input,{...plan,...change},who)).toThrow(Conflict);
});
it("adds early renewals and restarts expired plans",()=>{
 const early=makePayment([first],next,plan,who,new Date("2026-12-21T09:00Z"));
 expect(summary([first,early],"2026-12-21").days).toBe(40);
 const late=makePayment([first],next,plan,who,new Date("2027-01-04T09:00Z"));
 expect(late.pass.start).toBe("2027-01-04");
 expect(summary([first,late],"2027-01-04").days).toBe(30);
 expect(summary([first],"2026-12-31").active).toBe(false);
});
