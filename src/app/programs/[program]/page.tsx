import {cookies} from "next/headers";
import {notFound} from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import {AuthHeader} from "@/components/auth/AuthHeader";
import {loadPublicSite} from "@/lib/website-store";
import {getSiteMediaConfig} from "@/lib/media/store";
import {parsePreferencesCookie,PREFERENCES_COOKIE_NAME} from "@/lib/preferences";
import {getDictionary} from "@/lib/i18n/dictionaries";
import {labels} from "@/lib/plan-labels";

export default async function Program({params,searchParams}:{params:Promise<{program:string}>;searchParams:Promise<{preview?:string}>}){
 const prefs=parsePreferencesCookie((await cookies()).get(PREFERENCES_COOKIE_NAME)?.value);
 const {site,preview}=await loadPublicSite((await searchParams).preview==="1");
 const i=["strength","coaching","group"].indexOf((await params).program);
 if(i<0||!site.home.sections.some(s=>s.visible&&s.id==="programs"))notFound();
 const l=prefs.locale,d={...getDictionary(l).landing,...site.home.copy[l]};
 const slide=(await getSiteMediaConfig()).filter(m=>m.isActive&&m.placement==="hero")[i];
 const src=slide?.imageUrl??"/images/gym/hero-"+["training","coaching","group"][i]+".jpg";
 const tips={
 en:["Start with a light warm-up set. Choose a weight you can control and record your sets so you can track progress.","Bring a goal and a short training history. Ask the coach to check your technique and suggest your next progression.","Bring water and comfortable shoes. Ask about the next session and let the instructor know if you need a lower-impact variation."],
 am:["በቀላል ማሟሟቂያ ይጀምሩ። የሚቆጣጠሩትን ክብደት ይምረጡ።","ግብዎን ለአሰልጣኙ ይንገሩ። አሰራርዎን እንዲያዩ ይጠይቁ።","ውሃ እና ምቹ ጫማ ይዘው ይምጡ። የቀጣዩን ክፍለ ጊዜ ይጠይቁ።"],
 om:["Shaakala salphaan jalqabi. Ulfaatina toʼachuu dandeessu filadhu.","Kaayyoo kee leenjisaatti himi. Akkaataa shaakala kee akka ilaalu gaafadhu.","Bishaanii fi kophee mijataa fidi. Yeroo shaakala itti aanu gaafadhu."]
 };
 return <><AuthHeader site={site} preview={preview} initialPrefs={prefs}/><main id="main-content" className="site-container site-section grid items-center gap-8 lg:grid-cols-2">
 <div className="space-y-6"><Link className="underline" href={preview?"/?preview=1#programs":"/#programs"}>← {d.navPrograms}</Link>
 <h1>{[d.pillarStrengthTitle,d.pillarCoachingTitle,d.pillarGroupTitle][i]}</h1>
 <p className="site-lead">{[d.pillarStrengthBody,d.pillarCoachingBody,d.pillarGroupBody][i]}</p>
 <p>{tips[l][i]}</p><Link className="gym-action" href="/plans">{labels[l][1]} →</Link></div>
 <div className="relative aspect-[4/3] rounded-[var(--card-radius)] overflow-hidden"><Image src={src} alt={slide?.alt[l]??""} fill priority sizes="(min-width:1024px) 50vw,100vw" unoptimized={!src.startsWith("/images/")} className="object-cover"/></div>
 </main></>
}
