import {test,expect} from "@playwright/test";
test("report exports, private receipts and expense writes require admin",async({request})=>{
 for(const path of ["","?format=xlsx","?format=pdf","?receipt=abc"])expect((await request.get("/api/reports"+path)).status()).toBe(403);
 expect((await request.post("/api/reports")).status()).toBe(403);
});
