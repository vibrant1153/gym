import {getAuthenticatedIdentity} from "@/lib/auth/session";
import {putSite,readSite} from "@/lib/website-store";
import {siteSchema} from "@/lib/website";
import {loadGym} from "@/lib/gym-store";
export async function GET(){
 if((await getAuthenticatedIdentity())?.role!=="admin")return new Response(null,{status:403});
 return Response.json(await readSite(true),{headers:{"Cache-Control":"private,no-store"}});
}
export async function POST(req:Request){
 if((await getAuthenticatedIdentity())?.role!=="admin")return new Response(null,{status:403});
 if(!req.headers.get("content-type")?.startsWith("application/json")||Number(req.headers.get("content-length"))>500000)return new Response(null,{status:400});
 const input=await req.json().catch(()=>null);
 const result=siteSchema.safeParse(input?.site);
 const publish=input?.publish===true;
 if(!result.success||publish&&result.data.pages.some(p=>p.visible&&(!p.texts.en.title||p.blocks.some(b=>b.visible&&!b.texts.en.title))))return new Response(null,{status:422});
 try{
  if(publish&&!await loadGym())return new Response(null,{status:409});
  await putSite(result.data,publish);
  return new Response(null,{status:204});
 }catch{return new Response(null,{status:503})}
}
