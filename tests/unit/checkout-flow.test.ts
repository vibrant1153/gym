import {it,expect,vi} from "vitest";
import {renderToStaticMarkup} from "react-dom/server";
import Pricing from "../../src/app/plans/page";
import {plans} from "../../src/lib/plan-store";
import {accounts} from "../../src/lib/transfer-store";

vi.mock("next/headers",()=>({cookies:()=>({get:()=>undefined})}));
vi.mock("@/components/auth/AuthHeader",()=>({AuthHeader:()=>null}));
vi.mock("@/lib/auth/session",()=>({getAuthenticatedIdentity:()=>null}));
vi.mock("@/lib/gym-store",()=>({publicGym:()=>null}));
vi.mock("@/lib/plan-store",()=>({plans:vi.fn()}));
vi.mock("@/lib/transfer-store",()=>({accounts:vi.fn()}));

it("renders unified registration, Telebirr/CBE details, and proof upload when buying a plan",async()=>{
 const branchId=crypto.randomUUID(),planId=crypto.randomUUID(),accId=crypto.randomUUID();
 vi.mocked(plans).mockResolvedValue({
  branches:[{id:branchId,name:"Bole"}],
  items:[{id:planId,name:"Full access",santim:180000,unit:"days",amount:30,branches:[],daily:null,window:null,published:true}]
 });
 vi.mocked(accounts).mockResolvedValue([
  {revision:crypto.randomUUID(),id:accId,provider:"Telebirr",holder:"Addis Iron Club",number:"0911001122",instructions:"Send via Telebirr",logo:"",qr:"",enabled:true}
 ]);
 const html=renderToStaticMarkup(await Pricing({searchParams:Promise.resolve({pay:planId})}));
 expect(html).toContain("Full access");
 expect(html).toContain("1,800 ETB");
 expect(html).toContain("Telebirr");
 expect(html).toContain("0911001122");
 expect(html).toContain("Transfer reference");
 expect(html).toContain("Receipt images");
 expect(html).toContain("Register &amp; submit payment");
});
