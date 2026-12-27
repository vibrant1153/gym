import {Checkout} from "@/components/members/Checkout";
import {accounts} from "@/lib/transfer-store";
import {getAuthenticatedIdentity} from "@/lib/auth/session";
import {redirect} from "next/navigation";
import {PlanCards} from "@/components/landing/PlanCards";
import {examples,copy} from "@/lib/plan-examples";

import Link from "next/link";
import {publicGym} from "@/lib/gym-store";
import {cookies} from "next/headers";
import {AuthHeader} from "@/components/auth/AuthHeader";
import {plans} from "@/lib/plan-store";

import {labels} from "@/lib/plan-labels";
import {price} from "@/lib/plan-display";
import {parsePreferencesCookie,PREFERENCES_COOKIE_NAME} from "@/lib/preferences";
export const dynamic="force-dynamic";
export default async function Pricing({searchParams}:{searchParams?:Promise<{pay?:string}>}){
 const prefs=parsePreferencesCookie((await cookies()).get(PREFERENCES_COOKIE_NAME)?.value);
 const w=labels[prefs.locale];
 const data=await plans(true).catch(()=>null);
 const t=copy[prefs.locale];
 const demo=process.env.NODE_ENV==="development"&&data?.items.length===0;
 const items=demo?examples(prefs.locale).map((p,i)=>({...p,id:String(i)})):data?.items;
 const gym=await publicGym();
 const target=(await searchParams)?.pay;
 if(demo&&target&&items?.some(item=>item.id===target))redirect("/join?plan="+encodeURIComponent(target));
 const selected=data?.items.find(p=>p.id===target);
 if(selected&&data){
 const user=await getAuthenticatedIdentity();
 if(user?.role==="customer")redirect("/portal?pay="+selected.id);
 const branches=data.branches.filter(b=>!selected.branches.length||selected.branches.includes(b.id));
 const paymentAccounts=await accounts(false).catch(()=>[]);
 return <><AuthHeader initialPrefs={prefs}/><main id="main-content" className="club-checkout site-container">
 <Link href="/#membership">← {w[1]}</Link>
 <h1 className="my-6 text-3xl font-bold">{selected.name} · {price(selected.santim)}</h1>
 <Checkout key={selected.id} locale={prefs.locale} id={selected.id} santim={selected.santim} branches={branches} accounts={paymentAccounts}/></main></>
 }
 return <><AuthHeader initialPrefs={prefs}/><main id="main-content" className="site-container site-section">
 <Link className="text-sm hover:underline" href="/">← {t[6]}</Link>
 <h1 className="my-8">{w[1]}</h1>
 {demo&&<p>{t[0]}</p>}
 {!data||!items?w[31]:!items.length?<p>{t[5]}</p>:
 <PlanCards offers={items} lang={prefs.locale} branches={data.branches}/>}
 {gym&&<a className="mt-6 inline-block font-bold underline" href={"tel:"+gym.phone}>{gym.phone}</a>}
 </main></>
}
