import {test,expect} from "@playwright/test";
test("join page and private members API",async({page,request})=>{
 await page.goto("/join");
 await expect(page.getByRole("heading",{name:"Join now"})).toBeVisible();
 await expect(page.locator("main")).not.toContainText("Preview only");
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 expect((await request.get("/api/members?id="+crypto.randomUUID())).status()).toBe(403);
 for(const url of ["/api/members","/api/members?staff"])expect((await request.post(url,{headers:{"x-gym-form":"1"},data:{action:"link",verified:true}})).status()).toBe(403);
});
