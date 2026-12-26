import {expect,it} from "vitest";
import {occurrences,report,type Expense,type Filter,type Ledger} from "@/lib/reports";
import {excel} from "@/lib/report-export";
import {unzipSync,strFromU8} from "fflate";
import {newPlan} from "@/lib/plans";
import type {Entry} from "@/lib/transfers";
import type {Visit} from "@/lib/attendance";
const f:Filter={branch:"",period:"day",from:"2027-01-01",to:"2027-01-31",ethiopian:false};
const cost:Expense={id:"1",date:"2027-01-31",branch:"a",category:"Rent",santim:50000,until:"2027-03-31",image:true};
const people:Ledger[]=["a","b"].map(branch=>({branch,joined:f.from,status:"approved",payments:[{member:branch,request:"mock",plan:"gym",number:"1",operator:"staff",name:"Test",code:"T",location:branch,instant:"2027-01-01T06:00Z",branch,version:0,paid:f.from,balance:0,santim:200000,method:"cash",pass:{start:"2027-01-01",terms:{...newPlan(),name:"Gym"},end:"2027-02-01",visits:null}}],events:[]}));
const pending=[{branch:"b",submitted:"2027-01-03T00:00Z",terms:{santim:200000}} as Entry];
it("separates pending, reconciles branch totals and handles zero data",()=>{
 const run=(branch:string)=>report({...f,branch},people,pending,[cost],f.to);
 const r=run("");
 expect(r).toMatchObject({revenue:400000,pending:200000,net:350000,expense:50000,first:2,joined:2});
 expect(run("a").net+run("b").net).toBe(r.net);
 expect(run("a").pending).toBe(0);
 expect(run("none")).toMatchObject({net:0,growth:null,retention:null,series:[]});
});
it("derives monthly costs idempotently without shifting after February",()=>{
 const run=()=>occurrences([cost,cost],f.from,"2027-04-30");
 expect(run()).toEqual(run());
 expect(run().map(c=>c.date)).toEqual(["2027-03-31","2027-02-28","2027-01-31"]);
 expect(run().filter(c=>c.image)).toHaveLength(1);
});
it("bins accepted entries on either side of Addis midnight",()=>{
 const events=["20:59","21:00","21:10"].map((time,i)=>({branch:"a",instant:"2027-01-01T"+time+"Z",accepted:i!==2} as Visit));
 const r=report(f,[{...people[0]!,events}],[],[],"2027-01-02");
 expect(r.todayCount).toBe(1);expect(r.heat[4]![23]).toBe(1);expect(r.heat[5]![0]).toBe(1);
});
it("computes repeat buyers and equal-period growth",()=>{
 const m=people[0]!,p=m.payments[0]!;
 const rows=[{...m,payments:[{...p,paid:"2026-12-31",santim:100000},{...p,version:1}]}];
 for(const period of ["day","week","month","year"] as const){
 expect(report({...f,period},rows,[],[])).toMatchObject({returning:1,retention:100,growth:100,renewals:1,first:0});
 }
});
it("exports numeric ETB cells and literal custom labels",()=>{
 const sheet=strFromU8(unzipSync(excel([["=2+2 & <cost>",3500]]))["xl/worksheets/sheet1.xml"]!);
 expect(sheet).toContain("=2+2 &amp; &lt;cost&gt;");expect(sheet).toContain("<v>3500</v>");expect(sheet).not.toContain("<f>");
});
