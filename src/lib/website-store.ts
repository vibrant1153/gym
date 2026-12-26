import {createSupabaseAdminClient} from "@/lib/supabase/admin";
import {defaultSite,siteSchema,visibleSite,type Site} from "@/lib/website";
import {getAddisCanonicalDate} from "@/lib/ethiopia/calendar";
import {getAuthenticatedIdentity} from "@/lib/auth/session";
import {publicGym} from "@/lib/gym-store";

export async function readSite(draft=false):Promise<Site>{
 const store=createSupabaseAdminClient().storage.from("gym-settings");
 const list=await store.list("",{search:"pages-"});
 if(list.error)throw list.error;
 const read=async(file:string)=>{
  if(!list.data.some(row=>row.name===file))return null;
  const r=await store.download(file);
  if(r.error)throw r.error;
  return siteSchema.parse(JSON.parse(await r.data.text()));
 };
 return (draft?await read("pages-draft.json"):null)??await read("pages-public.json")??defaultSite();
}
export async function loadPublicSite(requestPreview:boolean){
 const preview=requestPreview&&(await getAuthenticatedIdentity())?.role==="admin";
 let content:Site;
 try{content=await readSite(preview)}catch{
  if(preview||await publicGym())throw Error("Website content is unavailable. Please retry.");
  content=defaultSite();
 }
 return {site:visibleSite(content,getAddisCanonicalDate(new Date())),preview};
}
export async function putSite(site:Site,publish:boolean){
 const store=createSupabaseAdminClient().storage.from("gym-settings");
 const body=JSON.stringify(site);
 if(Buffer.byteLength(body)>490000)throw Error("Content too large");
 for(const name of publish?["pages-draft.json","pages-public.json"]:["pages-draft.json"]){
  const result=await store.upload(name,body,{contentType:"application/json",upsert:true,cacheControl:"0"});
  if(result.error)throw result.error;
 }
}
