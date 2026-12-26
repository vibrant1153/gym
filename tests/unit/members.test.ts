import {it,expect} from "vitest";
import {registration,canLink,type Member} from "../../src/lib/members";
const fields={name:"Test Person",phone:"0912345678",branch:crypto.randomUUID(),plan:crypto.randomUUID(),birth:"",address:"",emergency:"",gender:""};
it("normalizes registration phones and validates optional dates",()=>{
 expect(registration.parse(fields).phone).toBe("+251912345678");
 for(const value of [{phone:"012"},{birth:"2025-02-29"},{birth:"2099-12-31"},{branch:"demo"},{plan:""},{name:" "}])expect(registration.safeParse({...fields,...value}).success).toBe(false);
});
it("only permits linking an approved offline profile",()=>{
 const m:Member={id:"a",member_code:"b",phone_e164:"",joined_addis_date:"",full_name:"",identity_user_id:null,status:"approved"};
 expect(canLink(m)).toBe(true);
 expect(canLink({...m,identity_user_id:"other"})).toBe(false);
 expect(canLink({...m,status:"rejected"})).toBe(false);
 expect(canLink({...m,status:"pending"})).toBe(false);
});
