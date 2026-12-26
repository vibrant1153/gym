import {cookies} from "next/headers";
import {AuthHeader} from "@/components/auth/AuthHeader";
import {plans} from "@/lib/plan-store";
import {words} from "@/lib/members";
import {Register} from "@/components/members/Register";
import {parsePreferencesCookie,PREFERENCES_COOKIE_NAME} from "@/lib/preferences";
export const dynamic="force-dynamic";
export default async function Join({searchParams}:{searchParams:Promise<{plan?:string}>}){
 const selected=(await searchParams).plan??"";
 const prefs=parsePreferencesCookie((await cookies()).get(PREFERENCES_COOKIE_NAME)?.value);
 const w=words[prefs.locale],data=await plans(true).catch(()=>null);
 return <><AuthHeader initialPrefs={prefs}/><main id="main-content" className="site-container site-section">
 <h1 className="font-display mb-7 text-5xl uppercase">{w[1]}</h1>
 {data?<Register key={selected} selected={selected} choices={data} locale={prefs.locale}/>:w[39]}</main></>
}
