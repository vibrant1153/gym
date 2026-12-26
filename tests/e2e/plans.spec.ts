import {test,expect} from "@playwright/test";
test("public pricing and protected plan editor",async({page,request})=>{
 for(const method of ["GET","PUT"])expect((await request.fetch("/api/admin/plans",{method})).status()).toBe(403);
 await page.goto("/plans");
 await expect(page.getByRole("heading",{level:1})).toHaveText("Membership plans & prices");
 await expect(page.locator("main")).not.toContainText("Could not load");
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
