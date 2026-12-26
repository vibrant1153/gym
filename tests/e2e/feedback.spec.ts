import {test,expect} from "@playwright/test";
test("feedback is private even with a known message ID",async({request})=>{
 const path="/api/feedback";
 const r=await request.get(path);
 expect(r.status()).toBe(403);
 expect(r.headers()["cache-control"]).toContain("no-store");
 for(const data of [{action:"resolved",id:"a".repeat(64)},{message:"Hello",scope:"gym",kind:"feedback"}]){
 expect((await request.post(path,{data,headers:{"x-gym-action":"feedback"}})).status()).toBe(403);
 }
});
