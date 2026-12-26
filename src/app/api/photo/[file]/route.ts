import {catalog} from "@/lib/equipment-store";
import {getAuthenticatedIdentity} from "@/lib/auth/session";
import {createSupabaseAdminClient} from "@/lib/supabase/admin";
import {getSiteMediaConfig} from "@/lib/media/store";
import {loadPublicSite} from "@/lib/website-store";

export async function GET(_req:Request,{params}:{params:Promise<{file:string}>}){
 const {file}=await params;
 if(!/^[a-f0-9-]{36}\.webp$/.test(file))return new Response(null,{status:404});
 const url="/api/photo/"+file;
 const slides=await getSiteMediaConfig();
 const live=slides.some(s=>s.isActive&&s.imageUrl===url)||(await loadPublicSite(false)).site.pages.some(p=>p.image===url||p.blocks.some(b=>b.image===url));
 if(!live&&!(await catalog()).items.some(x=>x.photos.includes(url))&&(await getAuthenticatedIdentity())?.role!=="admin")return new Response(null,{status:404});
 const {data}=await createSupabaseAdminClient().storage.from("gym-photos").download(file);
 if(!data)return new Response(null,{status:404});
 return new Response(data,{headers:{"Content-Type":"image/webp","Cache-Control":"private, no-store"}});
}
