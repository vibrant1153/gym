import {test,expect} from "@playwright/test";
test("receipt history and cash require authorization",async({request})=>{
 const r=await request.get("/api/cash?member="+crypto.randomUUID());
 expect(r.status()).toBe(403);
 expect(r.headers()["cache-control"]).toContain("no-store");
 expect((await request.post("/api/cash",{data:{}})).status()).toBe(403);
});
