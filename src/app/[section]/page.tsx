import {cookies} from "next/headers";
import {notFound} from "next/navigation";
import {AuthHeader} from "@/components/auth/AuthHeader";
import {PublicPage} from "@/components/landing/PublicPage";
import {loadPublicSite} from "@/lib/website-store";
import {slugs} from "@/lib/website";
import {parsePreferencesCookie,PREFERENCES_COOKIE_NAME} from "@/lib/preferences";
import {publicGym} from "@/lib/gym-store";

export default async function Section({params,searchParams}:{params:Promise<{section:string}>;searchParams:Promise<{preview?:string}>}){
 const {section}=await params;
 if(!slugs.some(s=>s===section))notFound();
 const {site,preview}=await loadPublicSite((await searchParams).preview==="1");
 if(!preview&&process.env.NODE_ENV==="production"&&process.env.ALLOW_DEV_LAB!=="1"&&!(await publicGym()))notFound();
 const prefs=parsePreferencesCookie((await cookies()).get(PREFERENCES_COOKIE_NAME)?.value);
 const page=site.pages.find(p=>p.slug===section);
 if(!page)notFound();
 return <><AuthHeader initialPrefs={prefs} site={site} preview={preview}/><PublicPage locale={prefs.locale} page={page} preview={preview}/></>;
}
