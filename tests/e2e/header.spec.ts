import {test,expect} from "@playwright/test";
test("shared header routes, keyboard drawer and selected link",async({page})=>{
 await page.goto("/equipment");
 const header=page.locator("header.site-header");
 await expect(header).toHaveCount(1);
 await expect(header).toHaveAttribute("data-compact",/true|false/);
 await expect(header.locator(".site-join")).toHaveAttribute("href","/join");
 const menu=header.locator(".site-menu");
 const drawer=page.locator("#mobile-nav-drawer");
 const mobile=await page.evaluate(()=>matchMedia("(max-width:1199px)").matches);
 if(mobile)await expect(menu).toBeVisible();
 else await expect(header.locator(".wide-nav")).toBeVisible();
 if(mobile){
  await menu.click();
  await expect(drawer).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(drawer).toBeHidden();
  await expect(menu).toBeFocused();
  await menu.click();
  await expect(drawer).toBeVisible();
 }
 const nav=mobile?drawer:header.locator(".wide-nav");
 await expect(nav.locator('[aria-current="page"]')).toHaveAttribute("href","/equipment");
 await nav.locator('a[href="/plans"]').click();
 await expect(page).toHaveURL(/\/plans$/);
 await expect(drawer).toBeHidden();
 await header.locator(".site-join").click();
 await expect(page).toHaveURL(/\/join$/);
 await expect(header.locator(".site-join")).toHaveAttribute("aria-current","page");
 if(mobile)await menu.click();
 await header.locator(".site-account:visible").click();
 await expect(page).toHaveURL(/\/login$/);
 await expect(header).toHaveCount(1);
});
test("375px navigation fits and has 44px targets",async({page})=>{
 await page.setViewportSize({width:375,height:812});
 await page.goto("/");
 const header=page.locator("header.site-header");
 await header.locator(".site-menu").click();
 await expect(page.locator("#mobile-nav-drawer")).toBeVisible();
 expect(await header.locator("a:visible,button:visible,select:visible").evaluateAll(els=>els.every(el=>{
 const r=el.getBoundingClientRect();return r.height>=44&&r.width>=44&&r.left>=0&&r.right<=innerWidth+1;
 }))).toBe(true);
 await page.keyboard.press("Escape");
 await page.evaluate(()=>window.scrollTo({top:120,behavior:"instant"}));
 await expect(header).toHaveAttribute("data-compact","true");
});
