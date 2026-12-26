import {Checkout} from "@/components/members/Checkout";
import {accounts} from "@/lib/transfer-store";
import {getAuthenticatedIdentity} from "@/lib/auth/session";
import {redirect} from "next/navigation";
import Image from "next/image";
import {examples,copy} from "@/lib/plan-examples";
import {Clock,MapPin,Repeat2} from "lucide-react";
import Link from "next/link";
import {publicGym} from "@/lib/gym-store";
import {cookies} from "next/headers";
import {AuthHeader} from "@/components/auth/AuthHeader";
import {plans} from "@/lib/plan-store";
import {units} from "@/lib/plans";
import {labels} from "@/lib/plan-labels";
import {price,hours,featured} from "@/lib/plan-display";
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
 const selected=data?.items.find(p=>p.id===target);
 if(selected&&data){
 const user=await getAuthenticatedIdentity();
 if(user?.role==="customer")redirect("/portal?pay="+selected.id);
 const branches=data.branches.filter(b=>!selected.branches.length||selected.branches.includes(b.id));
 const paymentAccounts=await accounts(false).catch(()=>[]);
 return <><AuthHeader initialPrefs={prefs}/><main id="main-content" className="mx-auto max-w-xl px-5 py-8">
 <Link href="/plans">← {w[1]}</Link>
 <h1 className="my-6 text-3xl font-bold">{selected.name} · {price(selected.santim)}</h1>
 <Checkout key={selected.id} locale={prefs.locale} id={selected.id} santim={selected.santim} branches={branches} accounts={paymentAccounts}/></main></>
 }
 return <><AuthHeader initialPrefs={prefs}/><main id="main-content" className="site-container site-section">
 <Link className="text-sm hover:underline" href="/">← {t[6]}</Link>
 <header className="relative isolate mt-5 mb-8 overflow-hidden rounded-[var(--card-radius)] bg-black px-6 py-12 text-white md:p-12">
 <Image fill priority sizes="(min-width:1280px) 1216px,100vw" src="/images/gym/hero-training.jpg" className="object-cover -z-20" alt=""/>
 <div className="absolute inset-0 -z-10 bg-gradient-to-r from-black via-black/70 to-black/15"/>
 <h1 className="font-display max-w-3xl text-4xl uppercase md:text-6xl">{w[1]}</h1>
 {demo&&<p className="mt-5 inline-block bg-[var(--brand-accent)] px-3 py-2 text-sm font-bold text-[var(--brand-accent-fg)]">{t[0]}</p>}</header>
 {!data||!items?w[31]:!items.length?<p>{t[5]}</p>:<div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
 {items.map(p=><article key={p.id} data-featured={featured(p.name)} className="price-card">
 <div className="space-y-4">
 <h2 className="text-xl font-bold">{p.name}</h2>
 <p className="text-3xl font-black text-[var(--brand-accent-text)]">{price(p.santim)}</p>
 <p className="border-b border-[var(--border)] pb-4">{p.amount} {w[7+units.indexOf(p.unit)]} {p.unit==="visits"&&" · "+w[34]}</p>
 <p><MapPin className="mr-2 inline" size={17}/>{p.branches.length?data.branches.filter(b=>p.branches.includes(b.id)).map(b=>b.name).join(", "):w[15]}</p>
 <p><Clock className="mr-2 inline" size={17}/>{hours(p,prefs.locale)}</p>
 <p><Repeat2 className="mr-2 inline" size={17}/>{w[16]} · {p.daily??w[17]}</p></div>
 <Link className="gym-action" href={"/plans?pay="+encodeURIComponent(p.id)}>{prefs.locale==="en"?"Choose "+p.name:p.name+(prefs.locale==="am"?" ይምረጡ":" filadhu")}</Link></article>)}</div>}
 {gym&&<a className="mt-6 inline-block font-bold underline" href={"tel:"+gym.phone}>{gym.phone}</a>}
 </main></>
}
