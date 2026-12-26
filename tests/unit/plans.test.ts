import {it,expect} from "vitest";
import {newPlan,planSchema,price,purchase,eligible,remaining} from "../../src/lib/plans";
import {ethiopianToCanonical as ec} from "../../src/lib/ethiopia/calendar";
const plan={...newPlan(),name:"VIP",santim:price("999.09"),published:true};
it("uses exact santim and rejects ambiguous rules",()=>{
 expect(plan.santim).toBe(99909);
 expect(price("1.001")).toBe(0);
 for(const bad of [{amount:0},{daily:0},{window:["12:00","12:00"]},{branches:["fake"]},{santim:0}])
 expect(planSchema.safeParse({...plan,...bad}).success).toBe(false);
});
it("renews from exclusive expiry or from activation",()=>{
 const start="2026-12-01";
 expect(purchase(plan,start).end).toBe("2026-12-31");
 expect(remaining(purchase(plan,start,"2026-12-11").end!,start)).toBe(40);
 expect(purchase(plan,start,"2026-11-30").start).toBe(start);
 expect(eligible(purchase(plan,start),"",0,new Date("2026-12-30T21:00Z"))).toBe(false);
 expect(purchase({...plan,amount:2,unit:"weeks"},start).end).toBe("2026-12-15");
});
it("clamps Gregorian and Ethiopian dates",()=>{
 expect(purchase({...plan,unit:"months",amount:1},"2024-01-31").end).toBe("2024-02-29");
 expect(purchase({...plan,unit:"years",amount:1},"2024-02-29").end).toBe("2025-02-28");
 const date=(year:number,month:number,day:number)=>ec({year,month,day});
 expect(purchase({...plan,unit:"ethMonths",amount:1},date(2015,12,30)).end).toBe(date(2015,13,6));
 expect(purchase({...plan,unit:"ethYears",amount:1},date(2015,13,6)).end).toBe(date(2016,13,5));
});
it("checks overnight hours, branch, daily limit, visits and snapshot isolation",()=>{
 const id=crypto.randomUUID(),branches=[id];
 const x={...plan,branches,daily:1};
 const pass=purchase({...x,unit:"visits",window:["22:00","06:00"]},"2026-01-01");
 branches.pop();x.santim=1;
 expect(pass.terms.santim).toBe(99909);
 const time=new Date("2026-12-01T19:00Z");
 expect(eligible(pass,id,0,time)).toBe(true);
 expect(eligible(pass,id,0,new Date("2026-12-02T03:00Z"))).toBe(false);
 expect(eligible(pass,"other",0,time)).toBe(false);
 expect(eligible(pass,id,1,time)).toBe(false);
 expect(eligible({...pass,visits:0},id,0,time)).toBe(false);
});
