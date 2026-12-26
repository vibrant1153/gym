import {beforeEach,afterEach,vi,expect,it} from "vitest";
import {invite,receive,runJobs,status,settings,expiryNotice,disconnect,saveSettings} from "@/lib/telegram";
import {POST} from "@/app/api/telegram/webhook/route";
import {GET} from "@/app/api/telegram/jobs/route";
const mock=vi.hoisted(()=>({files:new Map<string,string>(),end:"2027-01-08",state:"approved",corrected:false}));
vi.mock("@/lib/supabase/admin",()=>({createSupabaseAdminClient:()=>({
 storage:{from:()=>({
 list:(dir:string)=>({data:Array.from(mock.files.keys()).filter(k=>k.startsWith(dir+"/")).map(k=>({name:k.split("/").pop()}))}),
 download:(k:string)=>({data:{text:()=>mock.files.get(k)}}),
 upload:(k:string,v:string,o:{upsert:boolean})=>{if(!o.upsert&&mock.files.has(k))return {error:true};mock.files.set(k,v);return {}}
 })},
 from:()=>({select:()=>({eq:()=>({maybeSingle:()=>({data:{status:mock.state,updated_at:"2026-11-01"}}),
 gte:()=>({order:()=>({range:()=>({data:[{id:"new",member_code:"A1"}]})})})})})})
})}));
vi.mock("@/lib/payment-store",()=>({paymentHistory:()=>[{number:1,instant:"2026-12-15",pass:{end:mock.end}}]}));
vi.mock("@/lib/transfer-store",()=>({entries:()=>mock.corrected?[{id:"original",member:"member",decision:{approve:false,at:"2027-01-01T07:00Z"}},{id:"fixed",member:"member",previous:"original",decision:{approve:true,at:"2027-01-01T08:00Z"},receipt:"paid"}]:[{id:"proof",code:"A2",submitted:"2027-01-01T07:00Z"}]}));
const now=Date.parse("2027-01-01T06:00Z"),day=86400000;
const send=vi.fn(async()=>({ok:true,json:async()=>({ok:true})}));
beforeEach(()=>{
 mock.corrected=false;mock.files.clear();mock.end="2027-01-08";send.mockClear();
 vi.stubGlobal("fetch",send);
 for(const k of ["TELEGRAM_BOT_TOKEN","TELEGRAM_BOT_USERNAME","CRON_SECRET","TELEGRAM_WEBHOOK_SECRET"])vi.stubEnv(k,"testing");
});
afterEach(()=>{vi.unstubAllGlobals();vi.unstubAllEnvs()});
async function start(owner="member"){
 const url=await invite(owner,"en",now);
 return "/start "+url!.split("=")[1];
}
it("expires and consumes private invitations once",async()=>{
 expect(await receive(1,await start(),now+600000)).toBe(false);
 const t=await start();
 expect(await receive(1,t,now)).toBe(true);
 expect(await receive(2,t,now)).toBe(false);
 await receive(1,"/stop",now);
 expect((await status("member")).linked).toBe(false);
 expect((await runJobs(now)).delivered).toBe(0);
});
it("uses Addis time and sends one notice at each milestone",async()=>{
 await receive(1,await start(),now);
 const s=await settings();
 expect(expiryNotice(mock.end,s,now-1)).toBeUndefined();
 for(const i of [0,4,6,7]){
 expect((await runJobs(now+i*day)).delivered).toBe(1);
 expect((await runJobs(now+i*day)).delivered).toBe(0);
 }
 expect(send).toHaveBeenCalledTimes(5);
});
it("retries timeouts and cancels obsolete or disconnected reminders",async()=>{
 await receive(1,await start(),now);
 send.mockRejectedValueOnce(Error("timeout"));
 expect((await runJobs(now)).failed).toBe(1);
 expect((await runJobs(now+1000)).delivered).toBe(0);
 expect((await runJobs(now+60000)).delivered).toBe(1);
 mock.end="2027-02-07";
 expect((await runJobs(now+4*day)).delivered).toBe(0);
 await disconnect("member");
 expect((await runJobs(now+30*day)).delivered).toBe(0);
});
it("saves custom timing and sends pending admin alerts once",async()=>{
 await saveSettings({...await settings(),hour:11});
 expect((await settings()).hour).toBe(11);
 await receive(11,await start("admin"),now);
 expect((await runJobs(now+day)).delivered).toBe(2);
 expect((await runJobs(now+day)).delivered).toBe(0);
});
it("rejects unauthenticated requests and ignores group chats",async()=>{
 expect((await GET(new Request("https://example.org"))).status).toBe(403);
 expect((await POST(new Request("https://example.org"))).status).toBe(403);
 await POST(new Request("https://example.org",{method:"POST",headers:{"x-telegram-bot-api-secret-token":"testing"},body:JSON.stringify({message:{chat:{id:1,type:"group"},from:{id:1},text:await start()}})}));
 expect(send).not.toHaveBeenCalled();
});
vi.mock("@/lib/auth/session",()=>({getAuthenticatedIdentity:vi.fn()}));
vi.mock("@/lib/member-store",()=>({ownMember:async()=>({id:"member"})}));
it("restricts settings and invitations by identity and consent",async()=>{
 const {GET:read,POST:write}=await import("@/app/api/telegram/route");
 const {getAuthenticatedIdentity}=await import("@/lib/auth/session");
 const identity=vi.mocked(getAuthenticatedIdentity);
 const base="https://example.org/api/telegram";
 const target="?member=312a833a-1ff3-418f-b59d-07032f378312";
 const post=(body:unknown,path="")=>write(new Request(base+path,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}));
 expect((await read(new Request(base))).status).toBe(403);
 identity.mockResolvedValue({role:"customer",userId:"a"} as NonNullable<Awaited<ReturnType<typeof getAuthenticatedIdentity>>>);
 expect((await read(new Request(base+target))).status).toBe(403);
 expect((await post({action:"save",settings:await settings()})).status).toBe(400);
 expect((await post({action:"invite",lang:"am"})).status).toBe(400);
 expect((await post({action:"invite",lang:"am",consent:true})).status).toBe(200);
 identity.mockResolvedValue({role:"admin",userId:"b"} as NonNullable<Awaited<ReturnType<typeof getAuthenticatedIdentity>>>);
 expect((await post({action:"invite",lang:"om",consent:true},target)).status).toBe(200);
 expect((await post({action:"save",settings:{...await settings(),hour:22}})).status).toBe(200);
 expect((await (await read(new Request(base))).json()).settings.hour).toBe(22);
});
it("does not request a correction after a replacement proof was received",async()=>{
 mock.corrected=true;
 await receive(1,await start(),now);
 send.mockClear();
 await runJobs(now+day);
 expect(send).toHaveBeenCalledTimes(1);
 expect(JSON.stringify(send.mock.calls)).toContain("transfer was approved");
});
