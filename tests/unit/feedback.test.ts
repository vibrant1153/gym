import {beforeEach,expect,it,vi} from "vitest";
import {GET,POST} from "@/app/api/feedback/route";
import {feedbackWords} from "@/lib/feedback";
const mock=vi.hoisted(()=>({role:"customer",rows:new Map<string,string>()}));
vi.mock("@/lib/auth/session",()=>({getAuthenticatedIdentity:()=>({role:mock.role,userId:"member1"})}));
vi.mock("@/lib/member-store",()=>({ownMember:()=>({id:"member1",full_name:"Sample",member_code:"M1",status:"active"}),details:()=>({branch:"Bole",branchId:"b"})}));
vi.mock("@/lib/supabase/admin",()=>({createSupabaseAdminClient:()=>({storage:{from:()=>({
 list:(dir:string)=>({data:[...mock.rows.keys()].filter(k=>k.startsWith(dir+"/")).map(k=>({name:k.split("/")[1]}))}),
 upload:(k:string,v:string)=>{if(mock.rows.has(k))return {error:true};mock.rows.set(k,v);return {}},
 download:(k:string)=>({data:{text:()=>mock.rows.get(k)}})
})}})}));
const post=(data:unknown)=>POST(new Request("https://gym.invalid/api/feedback",{method:"POST",headers:{"x-gym-action":"feedback","content-type":"application/json"},body:JSON.stringify(data)}));
const ticket={request:crypto.randomUUID(),message:"  Private  ",kind:"complaint",scope:"branch"};
beforeEach(()=>{mock.role="customer";mock.rows.clear()});
it("rejects spoofed members, invalid scope and empty text",async()=>{
 expect((await post({...ticket,member:crypto.randomUUID()})).status).toBe(403);
 expect((await post({...ticket,scope:"other"})).status).toBe(400);
 expect((await post({...ticket,message:"   "})).status).toBe(400);
 expect(mock.rows.size).toBe(0);
});
it("deduplicates retries, restricts the inbox and never reopens resolved items",async()=>{
 for(let i=0;i<2;i++)expect((await post(ticket)).status).toBe(200);
 expect((await post({...ticket,message:"different"})).status).toBe(409);
 expect((await GET()).status).toBe(403);
 mock.role="admin";
 const list=async()=>await (await GET()).json();
 const rows=await list();
 expect(rows).toHaveLength(1);
 expect(rows[0]).toMatchObject({branch:"Bole",message:"Private",status:"unread"});
 for(const action of ["read","resolved","read"]){
 expect((await post({id:rows[0].id,action})).status).toBe(200);
 }
 expect((await list())[0].status).toBe("resolved");
});
it("has all feedback labels for every supported language",()=>{
 for(const labels of Object.values(feedbackWords)){
 expect(labels).toHaveLength(22);expect(labels.every(x=>x.trim())).toBe(true);
 }
});
