import {expect,it,vi} from "vitest";
import {defaultSite,visibleSite,siteSchema,newEntry,destination,local} from "@/lib/website";
import {GET,POST} from "@/app/api/admin/website/route";
const mock=vi.hoisted(()=>({identity:vi.fn(),settings:vi.fn(),write:vi.fn()}));
vi.mock("@/lib/auth/session",()=>({getAuthenticatedIdentity:mock.identity}));
vi.mock("@/lib/gym-store",()=>({loadGym:mock.settings}));
vi.mock("@/lib/website-store",()=>({putSite:mock.write}));
const request=()=>new Request("http://localhost/api/admin/website",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({publish:true,site:defaultSite()})});
it("only lets an admin publish after setup",async()=>{
 mock.identity.mockResolvedValue({role:"customer"});
 expect((await GET()).status).toBe(403);
 expect((await POST(request())).status).toBe(403);
 mock.identity.mockResolvedValue({role:"admin"});
 expect((await POST(request())).status).toBe(409);
 expect(mock.write).not.toHaveBeenCalled();
 mock.settings.mockResolvedValue({});
 expect((await POST(request())).status).toBe(204);
});
it("hides future, expired, unpublished and inactive promotions",()=>{
 const model=defaultSite(),page=model.pages.at(-1)!;
 page.blocks=[{...newEntry(),end:"2026-12-01"},{...newEntry(),visible:false},{...newEntry(),start:"2026-12-03"},{...newEntry(),start:"2026-12-02",end:"2026-12-02"}];
 expect(visibleSite(model,"2026-12-02").pages.at(-1)?.blocks).toEqual([page.blocks[3]]);
 page.visible=false;
 expect(visibleSite(model,"2026-12-02").pages).toHaveLength(7);
});
it("rejects invalid ranges and traversal in image paths",()=>{
 const site=defaultSite();
 expect(siteSchema.safeParse(site).success).toBe(true);
 site.pages[0]!.image="/uploads/media/../../private.jpg";
 expect(siteSchema.safeParse(site).success).toBe(false);
 site.pages[0]!.image="";
 site.pages[0]!.blocks=[{...newEntry(),start:"2026-03-01",end:"2026-02-28"}];
 expect(siteSchema.safeParse(site).success).toBe(false);
});
it("resolves local titles and avoids a hidden CTA target",()=>{
 const model=defaultSite();
 expect(local(model.pages[0]!.texts,"am").title).toBe("ስለ እኛ");
 expect(local(model.pages[0]!.texts,"om").title).toBe("Waa’ee keenya");
 model.home.sections[0]!.visible=false;
 expect(destination(model)).toBe("/login");
});
