import {expect,it,vi} from "vitest";
import {gymSchema,newBranch} from "@/lib/gym";
import {POST} from "@/app/api/admin/settings/route";
import sharp from "sharp";
const mock=vi.hoisted(()=>({identity:vi.fn(),save:vi.fn()}));
vi.mock("@/lib/auth/session",()=>({getAuthenticatedIdentity:mock.identity}));
vi.mock("@/lib/gym-store",()=>({saveGym:mock.save}));
const branch={...newBranch(),name:"Bole",hours:"06–20",address:"Bole Road",lat:"9",lng:"38",phone:"0111234567"};
const data={name:"Club",color:"#ff00ff",phone:"0912345678",facebook:"",instagram:"",telegram:"",logo:"data:image/webp;base64,AAAA",branches:[branch,{...branch,id:crypto.randomUUID(),name:"CMC"}]};
const req=()=>new Request("http://localhost/api/admin/settings",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(data)});
it("blocks visitors and customers",async()=>{
 mock.identity.mockResolvedValueOnce(null).mockResolvedValueOnce({role:"customer"});
 expect((await POST(req())).status).toBe(401);
 expect((await POST(req())).status).toBe(403);
 expect(mock.save).not.toHaveBeenCalled();
});
it("validates logo bytes and normalizes public phones independently",async()=>{
 mock.identity.mockResolvedValue({role:"admin"});
 expect((await POST(req())).status).toBe(422);
 const logo=await sharp({create:{width:32,height:32,channels:3,background:"green"}}).webp().toBuffer();
 data.logo="data:image/webp;base64,"+logo.toString("base64");
 expect((await POST(req())).status).toBe(204);
 expect(mock.save).toHaveBeenCalledWith(expect.objectContaining({phone:"+251912345678",branches:expect.arrayContaining([expect.objectContaining({name:"CMC",phone:"+251111234567"})])}));
});
it.each([{branches:[{...branch,lat:"91"}]},{branches:[{...branch,lng:""}]},{branches:[{...branch,active:false}]},{branches:[branch,branch]},{facebook:"https://facebook.com.evil.com"},{name:""},{phone:"123"},{logo:""}])("rejects bad settings %#",fields=>{
 expect(gymSchema.safeParse({...data,...fields}).success).toBe(false);
});
