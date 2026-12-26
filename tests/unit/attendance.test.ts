import {it,expect} from "vitest";
import {assess,type Visit} from "../../src/lib/attendance";
import {makePayment} from "../../src/lib/payments";
import {newPlan} from "../../src/lib/plans";
const plan={...newPlan(),name:"Regular",santim:10000,published:true};
const branch=crypto.randomUUID(),now=new Date("2026-12-01T05:00:00Z");
const paid=makePayment([],{branch,plan:plan.id,member:crypto.randomUUID(),request:crypto.randomUUID(),version:0,santim:10000},plan,{name:"Demo",operator:"test",code:"TEST",location:"Bole"},now);
const event:Visit={request:"one",instant:now.toISOString(),date:"2026-12-01",accepted:true,branch,receipt:paid.number,operator:"demo",location:"Bole"};
it("shows pending, suspended, expiring and expired statuses",()=>{
 expect(assess([],[],"pending",branch,now).state).toBe(3);
 expect(assess([paid],[],"suspended",branch,now).allowed).toBe(false);
 expect(assess([paid],[],"approved",branch,new Date("2026-12-28")).state).toBe(1);
 expect(assess([paid],[],"approved",branch,new Date("2026-12-31")).state).toBe(2);
});
it("counts confirmed visits across branches and enforces daily limits",()=>{
 const events=[event,{...event,accepted:false},{...event,branch:"other"}];
 expect(assess([paid],events,"approved",branch,now)).toMatchObject({allowed:true,today:2,here:1});
 const capped={...paid,pass:{...paid.pass,terms:{...plan,daily:2}}};
 expect(assess([capped],events,"approved",branch,now).allowed).toBe(false);
 expect(assess([capped],events,"approved",branch,new Date("2026-12-01T21:00Z")).allowed).toBe(true);
});
it("only spends a visit on confirmation",()=>{
 const pack={...paid,pass:{...paid.pass,visits:1,end:null}};
 expect(assess([pack],[{...event,accepted:false}],"approved",branch,now).left).toBe(1);
 expect(assess([pack],[event],"approved",branch,now)).toMatchObject({allowed:false,left:0});
});
