import {it,expect,vi,afterEach} from "vitest";
import {renderToStaticMarkup} from "react-dom/server";
import Join from "../../src/app/join/page";
import {plans} from "../../src/lib/plan-store";
vi.mock("next/headers",()=>({cookies:()=>({get:()=>undefined})}));
vi.mock("@/components/auth/AuthHeader",()=>({AuthHeader:()=>null}));
vi.mock("@/lib/plan-store",()=>({plans:vi.fn()}));
afterEach(()=>vi.unstubAllEnvs());
it("never shows a disabled preview form on /join",async()=>{
 vi.stubEnv("NODE_ENV","development");
 vi.mocked(plans).mockResolvedValue({items:[],branches:[]});
 const emptyHtml=renderToStaticMarkup(await Join({searchParams:Promise.resolve({})}));
 expect(emptyHtml).not.toContain("Preview only");
 expect(emptyHtml).not.toContain("Bole · Demo");
 expect(emptyHtml).toContain("Registration needs an active branch and published plan.");

 const branchId=crypto.randomUUID(),planId=crypto.randomUUID();
 vi.mocked(plans).mockResolvedValue({
  branches:[{id:branchId,name:"Bole"}],
  items:[{id:planId,name:"Morning",santim:120000,unit:"days",amount:30,branches:[],daily:1,window:["06:00","11:00"],published:true}]
 });
 const liveHtml=renderToStaticMarkup(await Join({searchParams:Promise.resolve({plan:planId})}));
 expect(liveHtml).not.toContain("Preview only");
 expect(liveHtml).not.toContain("Continue to payment");
 expect(liveHtml).toContain("Morning");
 expect(liveHtml).toContain("Bole");
 expect(liveHtml).not.toContain("<fieldset disabled");
});
