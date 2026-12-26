import {randomBytes,createHash} from "node:crypto";
import {createSupabaseAdminClient} from "./supabase/admin";
const storage=()=>createSupabaseAdminClient().storage.from("gym-settings");
const pointer=(token:string)=>"card-index/"+createHash("sha256").update(token).digest("hex")+".json";
export const validToken=(s:string)=>/^G1-[A-Za-z0-9_-]{32}$/.test(s);
export async function latest(member:string){
 const folder="cards/"+member;
 const result=await storage().list(folder,{limit:1,sortBy:{column:"name",order:"desc"}});
 if(result.error)throw result.error;
 const name=result.data[0]?.name;
 if(!name)return {version:0,token:""};
 const r=await storage().download(folder+"/"+name);
 if(r.error)throw r.error;
 return JSON.parse(await r.data.text()) as {version:number;token:string};
}
const options={upsert:false,cacheControl:"0",contentType:"application/json"};
export async function card(member:string,action:"get"|"replace"|"revoke",expected?:number){
 const old=await latest(member);
 if(action==="get"&&old.version)return old;
 if(action!=="get"&&old.version!==expected)return null;
 const version=old.version+1;
 const token=action==="revoke"?"":"G1-"+randomBytes(24).toString("base64url");
 if(token){
 const index=await storage().upload(pointer(token),JSON.stringify({member}),options);
 if(index.error)throw index.error;
 }
 // The unique version path serializes concurrent replacements.
 const path="cards/"+member+"/"+String(version).padStart(10,"0")+".json";
 const saved=await storage().upload(path,JSON.stringify({version,token}),options);
 if(saved.error){
 const winner=await latest(member);
 if(winner.version<=old.version)throw saved.error;
 if(token&&winner.token!==token)await storage().remove([pointer(token)]);
 return action==="get"?winner:null;
 }
 return {version,token};
}
export async function resolveCard(token:string){
 if(!validToken(token))return null;
 const index=await storage().download(pointer(token));
 if(index.error)return null;
 const {member}=JSON.parse(await index.data.text());
 return (await latest(member)).token===token?member:null;
}
