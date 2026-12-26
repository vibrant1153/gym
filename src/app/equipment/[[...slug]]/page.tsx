import {cookies} from "next/headers";
import {notFound} from "next/navigation";
import {AuthHeader} from "@/components/auth/AuthHeader";
import {Catalog} from "@/components/equipment/Catalog";
import {catalog} from "@/lib/equipment-store";
import {parsePreferencesCookie,PREFERENCES_COOKIE_NAME} from "@/lib/preferences";

export default async function Equipment({params}:{params:Promise<{slug?:string[]}>}){
 const {slug}=await params;
 const {items,demo}=await catalog();
 const prefs=parsePreferencesCookie((await cookies()).get(PREFERENCES_COOKIE_NAME)?.value);
 if(slug&&(slug.length!==1||!items.some(x=>x.slug===slug[0])))notFound();
 return <><AuthHeader initialPrefs={prefs}/><Catalog key={slug?.[0]??"all"} slug={slug?.[0]} items={items} demo={demo} locale={prefs.locale}/></>
}
