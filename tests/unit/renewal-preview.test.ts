import {it,expect,vi} from "vitest";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import CustomerPortalPage from "../../src/app/portal/page";
import {ownMember,details} from "../../src/lib/member-store";
import {paymentHistory} from "../../src/lib/payment-store";
import {entries,preview} from "../../src/lib/transfer-store";
import {purchase} from "../../src/lib/plans";
import {formatCanonicalDate,getAddisCanonicalDate,gregorianToJdn,jdnToGregorian,parseCanonicalDate} from "../../src/lib/ethiopia/calendar";

vi.mock("next/headers",()=>({cookies:()=>({get:()=>undefined})}));
vi.mock("@/components/auth/AuthHeader",()=>({AuthHeader:()=>null}));
vi.mock("@/components/auth/LogoutButton",()=>({LogoutButton:()=>null}));
vi.mock("@/components/members/Feedback",()=>({Feedback:()=>null}));
vi.mock("@/components/members/Telegram",()=>({Telegram:()=>null}));
vi.mock("@/components/members/Card",()=>({Cards:()=>"[QR_CARD]"}));
vi.mock("@/components/members/Payments",()=>({Payments:({renewSlot}:{renewSlot?:unknown})=>createElement("div",null,"[PAYMENTS_SUMMARY]",renewSlot as never)}));
vi.mock("@/components/members/Transfers",()=>({
 Transfers:({defaultCollapsed}:{defaultCollapsed?:boolean})=>`[TRANSFERS collapsed=${String(!!defaultCollapsed)}]`,
 TransferTrigger:({action,label}:{action:string;label:string})=>`[TRIGGER:${action}:${label}]`
}));
vi.mock("@/lib/auth/session",()=>({requireAuthenticatedPage:()=>({userId:"u1",role:"customer",phoneE164:"+251911001122"})}));
vi.mock("@/lib/visit-store",()=>({visits:()=>[]}));
vi.mock("@/lib/member-store",()=>({ownMember:vi.fn(),details:vi.fn()}));
vi.mock("@/lib/payment-store",()=>({paymentHistory:vi.fn()}));
vi.mock("@/lib/transfer-store",()=>({entries:vi.fn(),preview:vi.fn()}));

it("handles active-first ordering, <=5 day expiring soon rule, approved renewal badge, pending strip/card, and rejected banner",async()=>{
 const memberId=crypto.randomUUID(),branchId=crypto.randomUUID(),planId=crypto.randomUUID();
 const plan={id:planId,name:"30 Days",santim:180000,unit:"days" as const,amount:30,branches:[],daily:null,window:null,published:true};
 const today=getAddisCanonicalDate();
 const pass=purchase(plan,today);

 vi.mocked(ownMember).mockResolvedValue({id:memberId,member_code:"M-12345678",full_name:"Active Member",phone_e164:"+251911001122",status:"active",joined_addis_date:today,identity_user_id:"u1"});
 vi.mocked(details).mockResolvedValue({branch:"Bole",plan:"30 Days",planId,branchId,gender:"",birth:"",address:"",emergency:"",photo:"data:image/webp;base64,AA"});
 vi.mocked(paymentHistory).mockResolvedValue([{member:memberId,branch:branchId,plan:planId,santim:180000,request:crypto.randomUUID(),version:0,number:"M-12345678-00001",operator:"admin",name:"Active Member",code:"M-12345678",location:"Bole",paid:today,instant:new Date().toISOString(),method:"transfer",provider:"CBE",reference:"REF1",balance:0,pass}]);
 vi.mocked(entries).mockResolvedValue([]);
 vi.mocked(preview).mockResolvedValue(["data:image/webp;base64,PROOFTHUMB"]);

 // 1. Active with 30 days left -> QR & Payments before Transfers, collapsed by default, compact Renew early button
 const activeHtml=renderToStaticMarkup(await CustomerPortalPage({searchParams:Promise.resolve({})}));
 expect(activeHtml).toContain("PAID · ACTIVE");
 expect(activeHtml).toContain("30 days left");
 expect(activeHtml).toContain("portal-renew-compact");
 expect(activeHtml).toContain("Renew membership");
 expect(activeHtml).not.toContain("portal-renew-soon");
 expect(activeHtml).toContain("[TRANSFERS collapsed=true]");
 expect(activeHtml.indexOf("[QR_CARD]")).toBeLessThan(activeHtml.indexOf("[PAYMENTS_SUMMARY]"));
 expect(activeHtml.indexOf("[PAYMENTS_SUMMARY]")).toBeLessThan(activeHtml.indexOf("[TRANSFERS collapsed=true]"));

 // 2. Expiring soon (<=5 days left) -> visible renewal banner
 const pastStart=formatCanonicalDate(jdnToGregorian(gregorianToJdn(parseCanonicalDate(today))-26));
 const soonPass=purchase(plan,pastStart);
 vi.mocked(paymentHistory).mockResolvedValue([{member:memberId,branch:branchId,plan:planId,santim:180000,request:crypto.randomUUID(),version:0,number:"M-12345678-00001",operator:"admin",name:"Active Member",code:"M-12345678",location:"Bole",paid:pastStart,instant:new Date().toISOString(),method:"transfer",provider:"CBE",reference:"REF1",balance:0,pass:soonPass}]);
 const soonHtml=renderToStaticMarkup(await CustomerPortalPage({searchParams:Promise.resolve({})}));
 expect(soonHtml).toContain("portal-renew-soon");
 expect(soonHtml).toContain("Membership expiring soon");

 // 3. Pending renewal while active -> QR card still first + small pending strip + Fix wrong upload
 vi.mocked(entries).mockResolvedValue([{id:"sub1",member:memberId,name:"Active Member",code:"M-12345678",provider:"Telebirr",number:"0911001122",reference:"REF2",branch:branchId,location:"Bole",terms:plan,submitted:new Date().toISOString(),previous:"",count:1}]);
 const activePendingHtml=renderToStaticMarkup(await CustomerPortalPage({searchParams:Promise.resolve({})}));
 expect(activePendingHtml).toContain("[QR_CARD]");
 expect(activePendingHtml).toContain("portal-payment-pending-strip");
 expect(activePendingHtml).toContain("Renewal submitted, waiting for approval");
 expect(activePendingHtml).toContain("Fix wrong upload");

 // 4. Approved early renewal -> Renewed through <date>
 const stackedPass=purchase(plan,today,pass.end??undefined);
 vi.mocked(entries).mockResolvedValue([]);
 vi.mocked(paymentHistory).mockResolvedValue([
  {member:memberId,branch:branchId,plan:planId,santim:180000,request:crypto.randomUUID(),version:0,number:"M-12345678-00001",operator:"admin",name:"Active Member",code:"M-12345678",location:"Bole",paid:today,instant:new Date().toISOString(),method:"transfer",provider:"CBE",reference:"REF1",balance:0,pass},
  {member:memberId,branch:branchId,plan:planId,santim:180000,request:crypto.randomUUID(),version:1,number:"M-12345678-00002",operator:"admin",name:"Active Member",code:"M-12345678",location:"Bole",paid:today,instant:new Date().toISOString(),method:"transfer",provider:"CBE",reference:"REF2",balance:0,pass:stackedPass}
 ]);
 const renewedHtml=renderToStaticMarkup(await CustomerPortalPage({searchParams:Promise.resolve({})}));
 expect(renewedHtml).toContain(`Renewed through ${stackedPass.end}`);

 // 5. Pending unpaid customer -> Payment submitted, waiting for approval card + thumbnail + hidden form + Fix wrong upload
 vi.mocked(ownMember).mockResolvedValue({id:memberId,member_code:"M-12345678",full_name:"Pending Member",phone_e164:"+251911001122",status:"pending",joined_addis_date:today,identity_user_id:"u1"});
 vi.mocked(paymentHistory).mockResolvedValue([]);
 vi.mocked(entries).mockResolvedValue([{id:"sub-pend",member:memberId,name:"Pending Member",code:"M-12345678",provider:"CBE",number:"1000123456789",reference:"REF-PEND",branch:branchId,location:"Bole",terms:plan,submitted:new Date().toISOString(),previous:"",count:1}]);
 const unpaidPendingHtml=renderToStaticMarkup(await CustomerPortalPage({searchParams:Promise.resolve({})}));
 expect(unpaidPendingHtml).toContain("Payment submitted, waiting for approval");
 expect(unpaidPendingHtml).toContain("REF-PEND");
 expect(unpaidPendingHtml).toContain("PROOFTHUMB");
 expect(unpaidPendingHtml).toContain("[TRANSFERS collapsed=true]");
 expect(unpaidPendingHtml).toContain("Fix wrong upload");

 // 6. Rejected receipt -> PROOF REJECTED status + reason at the top + Fix & resubmit + open form
 vi.mocked(entries).mockResolvedValue([{id:"sub-rej",member:memberId,name:"Pending Member",code:"M-12345678",provider:"CBE",number:"1000123456789",reference:"REF-REJ",branch:branchId,location:"Bole",terms:plan,submitted:new Date().toISOString(),previous:"",count:1,decision:{operator:"admin",at:new Date().toISOString(),approve:false,reason:"Blurry screenshot"}}]);
 const rejectedHtml=renderToStaticMarkup(await CustomerPortalPage({searchParams:Promise.resolve({})}));
 expect(rejectedHtml).toContain("PROOF REJECTED");
 expect(rejectedHtml).toContain("Blurry screenshot");
 expect(rejectedHtml).toContain("[TRIGGER:fix-rejected:Fix &amp; resubmit →]");
 expect(rejectedHtml).toContain("[TRANSFERS collapsed=false]");
});
