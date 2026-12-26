import {it,expect,vi} from "vitest";
import {sign,valid,fingerprint,cutoff} from "../../src/lib/offline";
import {newPlan,purchase} from "../../src/lib/plans";
it("binds an offline event to one card, branch, operator, device and validity window",()=>{
 vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY","test-only");
 try{
 const grant={operator:crypto.randomUUID(),branch:crypto.randomUUID(),device:crypto.randomUUID(),hash:fingerprint("test"),issued:100,until:200,receipt:"one",base:1};
 const e={at:105,grant,signature:sign(grant)};
 expect(valid(e,grant.operator,grant.branch,"test",300)).toBe(true);
 expect(valid(e,grant.operator,"other","test",300)).toBe(false);
 expect(valid({...e,at:200},grant.operator,grant.branch,"test",300)).toBe(false);
 expect(valid({...e,grant:{...grant,device:crypto.randomUUID()}},grant.operator,grant.branch,"test",300)).toBe(false);
 expect(valid(e,grant.operator,grant.branch,"replacement",300)).toBe(false);
 }finally{vi.unstubAllEnvs()}
});
it("closes sessions at the earliest of four hours, plan closing and Addis midnight",()=>{
 const pass=purchase({...newPlan(),name:"Sample",santim:100},"2026-12-01");
 const time=(hour:string)=>Date.parse("2026-12-01T"+hour+":00Z");
 expect(cutoff(time("06:00"),pass)).toBe(time("10:00"));
 expect(cutoff(time("20:30"),pass)).toBe(time("21:00"));
 pass.terms.window=["06:00","10:00"];
 expect(cutoff(time("06:00"),pass)).toBe(time("07:00"));
});
