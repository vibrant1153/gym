import {test,expect} from "@playwright/test";
test("anonymous visitors cannot read proofs or approve transfers",async({request})=>{
 const response=await request.get("/api/transfers?preview="+"a".repeat(64)+"-1");
 expect(response.status()).toBe(403);
 expect(response.headers()["cache-control"]).toContain("no-store");
 expect((await request.post("/api/transfers",{data:{approve:true,verified:true}})).status()).toBe(403);
});
