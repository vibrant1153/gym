import {createSupabaseAdminClient as db} from "./supabase/admin";
import type {Plan} from "./plans";
import {plans} from "./plan-store";
import {Conflict,makePayment,replay,type Input,type Payment} from "./payments";
const storage=()=>db().storage.from("gym-settings");
const folder=(id:string)=>"cash/"+id;
const filename=(version:number)=>String(version+1).padStart(10,"0")+".json";
export async function paymentHistory(id:string){
 const store=storage(),path=folder(id);
 const history:Payment[]=[];
 for(let offset=0;;offset+=100){
 const list=await store.list(path,{limit:100,offset,sortBy:{column:"name",order:"asc"}});
 if(list.error)throw list.error;
 const rows=await Promise.all(list.data.map(async(f,i)=>{
 const index=offset+i;
 if(f.name!==filename(index))throw Error("Receipt sequence mismatch");
 const result=await store.download(path+"/"+f.name);
 if(result.error)throw result.error;
 const row:Payment=JSON.parse(await result.data.text());
 if(row.member!==id||row.version!==index)throw Error("Receipt mismatch");
 return row;
 }));
 history.push(...rows);
 if(rows.length<100)return history;
 }
}
// One immutable object is both the receipt and the grant. The unique member/version
// path is the commit point. Never overwrite a winner or retry with a newer version.
export function recordCash(input:Input,operator:string){return commit(input,operator)}
export type TransferTerms={terms:Plan;location:string;provider:string;reference:string};
export async function commit(input:Input,operator:string,transfer?:TransferTerms){
 const m=await db().from("member_profiles").select("id,full_name,member_code,status").eq("id",input.member).single();
 if(m.error||!["approved","active"].includes(m.data.status))throw new Conflict();
 const history=await paymentHistory(input.member);
 if(transfer){const saved=history.find(r=>r.request===input.request&&r.method==="transfer");if(saved)return saved;input={...input,version:history.length}}
 const prior=replay(history,input,operator);
 if(prior){if(transfer||prior.method!=="cash")throw new Conflict();return prior;}
 const {items,branches}=transfer?{items:[transfer.terms],branches:[{id:input.branch,name:transfer.location}]}:await plans(true);
 const branch=branches.find(b=>b.id===input.branch),plan=items.find(p=>p.id===input.plan);
 if(!branch||!plan)throw new Conflict();
 const receipt=makePayment(history,input,plan,{operator,location:branch.name,name:m.data.full_name,code:m.data.member_code});
 if(transfer){receipt.method="transfer";receipt.provider=transfer.provider;receipt.reference=transfer.reference}
 const path=folder(input.member)+"/"+filename(input.version);
 const result=await storage().upload(path,JSON.stringify(receipt),{upsert:false,cacheControl:"0",contentType:"application/json"});
 if(!result.error)return receipt;
 const winner=replay(await paymentHistory(input.member),input,operator);
 if(winner)return winner;
 throw result.error;
}
