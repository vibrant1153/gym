import {Feedback} from "@/components/members/Feedback";
import {Telegram} from "@/components/members/Telegram";
import {entries,preview} from "@/lib/transfer-store";
import {getAddisCanonicalDate} from "@/lib/ethiopia/calendar";
import {price} from "@/lib/plan-display";
import {adjusted} from "@/lib/attendance";
import {summary} from "@/lib/payments";
import {visits} from "@/lib/visit-store";
import {Transfers,TransferTrigger} from "@/components/members/Transfers";
import {Cards} from "@/components/members/Card";
import {Payments} from "@/components/members/Payments";
import {paymentHistory} from "@/lib/payment-store";
import {details,ownMember} from "@/lib/member-store";
import {words,statusIndex} from "@/lib/members";
import Image from "next/image";
import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthHeader } from "@/components/auth/AuthHeader";
import { LogoutButton } from "@/components/auth/LogoutButton";
import { requireAuthenticatedPage } from "@/lib/auth/session";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { parsePreferencesCookie, PREFERENCES_COOKIE_NAME } from "@/lib/preferences";

export const dynamic = "force-dynamic";

export default async function CustomerPortalPage({searchParams}:{searchParams:Promise<{pay?:string}>}) {
  const {pay}=await searchParams;
  const identity = await requireAuthenticatedPage();
  if (identity.role === "admin") {
    redirect("/admin");
  }

  const cookieStore = await cookies();
  const prefs = parsePreferencesCookie(cookieStore.get(PREFERENCES_COOKIE_NAME)?.value);
  const dict = getDictionary(prefs.locale);

  const w=words[prefs.locale],m=await ownMember(identity.userId);
  const history=m&&["approved","active"].includes(m.status)?(await visits(m.id)).filter(e=>e.accepted):[];
  const d=m&&["pending","approved","active"].includes(m.status)?await details(m.id):null;
  const today=getAddisCanonicalDate();
  const adjustedPayments=m?adjusted(await paymentHistory(m.id),history):[];
  const passSummary=summary(adjustedPayments);
  const transferEntries=m?await entries(m.id):[];
  const pendingProof=transferEntries.find(e=>!e.receipt&&e.decision?.approve!==false);
  const rejectedProof=transferEntries.find(e=>e.decision?.approve===false&&!transferEntries.some(x=>x.previous===e.id));
  const pendingThumb=pendingProof?(await preview(pendingProof.id).catch(()=>[]))[0]:undefined;
  const isPaid=passSummary.active;
  const isPending=!isPaid&&!!pendingProof;
  const isRejected=!isPaid&&!isPending&&!!rejectedProof;
  const isExpired=!isPaid&&!isPending&&!isRejected&&!!passSummary.last;
  const needsPayment=!!m&&m.status!=="rejected"&&m.status!=="suspended"&&!isPaid&&!isPending&&!isRejected;
  const canRenewEarly=!!m&&m.status!=="rejected"&&m.status!=="suspended"&&isPaid&&!pendingProof&&!rejectedProof;
  const expiringSoon=isPaid&&((!!passSummary.end&&passSummary.days<=5)||(passSummary.visits>0&&passSummary.visits<=2));
  const approvedEarlyRenewal=isPaid&&!!passSummary.end&&adjustedPayments.some(p=>p.pass.start>p.paid&&(!p.pass.end||p.pass.end>today));
  const defaultCollapsed=(isPaid||isPending)&&!pay&&!isRejected;
  const cta={
   en:{
    statusPaid:"PAID · ACTIVE",
    statusPending:"PENDING APPROVAL",
    statusRejected:"PROOF REJECTED",
    statusExpired:"EXPIRED · 0 DAYS LEFT",
    statusUnpaid:"UNPAID",
    daysLeft:(n:number)=>`${n} days left`,
    visitsLeft:(n:number)=>`${n} visits left`,
    expires:(date:string)=>`Expires ${date}`,
    renewedThrough:(date:string)=>`Renewed through ${date}`,
    pendingTitle:"Payment submitted, waiting for approval",
    pendingStripTitle:"Renewal submitted, waiting for approval",
    pendingBody:"Your transfer proof is waiting for admin verification. If you uploaded the wrong receipt or typed the wrong reference, replace it below instead of submitting twice.",
    pendingButton:"Make payment · Waiting for approval",
    fixUpload:"Fix wrong upload",
    rejectedTitle:"Payment proof rejected",
    rejectedReason:(r:string)=>`Reason: ${r}`,
    fixResubmit:"Fix & resubmit",
    renewSoonTitle:"Membership expiring soon",
    renewSoonBody:"Your access ends soon. Renew early below to extend without losing any remaining days or visits.",
    renewTitle:"Renew early",
    renewMembership:"Renew membership",
    renewNote:"Zero remaining days lost when extending early.",
    title:isExpired?"Membership expired":"Payment required",
    body:isExpired?"Your membership has expired. Make a transfer payment below to renew your access.":"Your registration is saved. Complete your payment by transfer below to activate your membership.",
    action:"Make payment",
   },
   am:{
    statusPaid:"ተከፍሏል · ንቁ",
    statusPending:"ማረጋገጫ በመጠባበቅ ላይ",
    statusRejected:"ደረሰኝ ውድቅ ተደርጓል",
    statusExpired:"ጊዜው አልፏል · 0 ቀናት",
    statusUnpaid:"ያልተከፈለ",
    daysLeft:(n:number)=>`${n} ቀናት ቀርተዋል`,
    visitsLeft:(n:number)=>`${n} ጉብኝቶች ቀርተዋል`,
    expires:(date:string)=>`ማብቂያ ${date}`,
    renewedThrough:(date:string)=>`እስከ ${date} ታድሷል`,
    pendingTitle:"ክፍያ ተልኳል፣ ማረጋገጫ በመጠባበቅ ላይ",
    pendingStripTitle:"የእድሳት ክፍያ ተልኳል፣ ማረጋገጫ በመጠባበቅ ላይ",
    pendingBody:"ደረሰኝዎ የአስተዳዳሪ ማረጋገጫ እየጠበቀ ነው። የተሳሳተ ምስል ከላኩ ድጋሚ ከመክፈል ይልቅ ከታች ያስተካክሉት።",
    pendingButton:"ክፍያ · ማረጋገጫ በመጠባበቅ ላይ",
    fixUpload:"የተሳሳተ ምስል ቀይር",
    rejectedTitle:"የክፍያ ደረሰኝ ውድቅ ተደርጓል",
    rejectedReason:(r:string)=>`ምክንያት፡ ${r}`,
    fixResubmit:"አስተካክለው ይላኩ",
    renewSoonTitle:"አባልነትዎ በቅርቡ ያልቃል",
    renewSoonBody:"አባልነትዎ በቅርቡ ያበቃል። የቀረዎትን ቀን ሳያጡ ለማራዘም ቀድመው ያድሱ።",
    renewTitle:"ቀድመው ያድሱ",
    renewMembership:"አባልነት ያድሱ",
    renewNote:"ቀድመው ሲያድሱ የቀረዎት ቀን አይጠፋም።",
    title:isExpired?"አባልነትዎ ጊዜው አልፏል":"ክፍያ ያስፈልጋል",
    body:isExpired?"የአባልነት ጊዜዎ አልቋል። አባልነትዎን ለማደስ ከዚህ በታች በባንክ ወይም በቴሌብር ይክፈሉ።":"ምዝገባዎ ተቀምጧል። አባልነትዎን ለማንቃት ከዚህ በታች በባንክ ወይም በቴሌብር ይክፈሉ።",
    action:"ክፍያ ይፈጽሙ",
   },
   om:{
    statusPaid:"KAFFALAMEERA · HOJII IRRA",
    statusPending:"RAGGAASISA EEGAA JIRA",
    statusRejected:"NAGAHEEN KUFFIFAMEERA",
    statusExpired:"YEROON DARBE · GUYYAA 0",
    statusUnpaid:"HIN KAFFALAMNE",
    daysLeft:(n:number)=>`Guyyaa ${n} hafe`,
    visitsLeft:(n:number)=>`Daawwannaa ${n} hafe`,
    expires:(date:string)=>`Xumura ${date}`,
    renewedThrough:(date:string)=>`Hanga ${date} haaromfame`,
    pendingTitle:"Kaffaltiin ergameera, raggaasisa eegaa jira",
    pendingStripTitle:"Haaromsi ergameera, raggaasisa eegaa jira",
    pendingBody:"Nagaheen kee hayyama bulchaa eegaa jira. Yoo dogoggora qabaate lammata kaffaluu mannaa gadiitti sirreessi.",
    pendingButton:"Kaffaltii · Raggaasisa eegaa jira",
    fixUpload:"Nagahee dogoggoraa sirreessi",
    rejectedTitle:"Nagaheen kaffaltii kuffifameera",
    rejectedReason:(r:string)=>`Sababa: ${r}`,
    fixResubmit:"Sirreessiitii ergi",
    renewSoonTitle:"Miseensummaan dhihootti xumurama",
    renewSoonBody:"Yeroon kee dhihootti xumurama. Guyyaa hafe osoo hin dhabin dursii haaromsi.",
    renewTitle:"Dursii haaromsi",
    renewMembership:"Miseensummaa haaromsi",
    renewNote:"Yeroo dursitee haaromsitu guyyaan hafe hin badu.",
    title:isExpired?"Miseensummaan yeroon irra darbe":"Kaffaltiin barbaachisaadha",
    body:isExpired?"Yeroon miseensummaa kee darbeera. Haaromsuuf armaan gadiitti dabarsaan kaffali.":"Galmeen kee olkaa’ameera. Miseensummaa kee hojiitti galchuuf armaan gadiitti dabarsaan kaffali.",
    action:"Kaffaltii raawwadhu",
   },
  }[prefs.locale];
  const statusHeading=m?.status==="rejected"||m?.status==="suspended"
   ?w[statusIndex[m.status]]
   :isPaid?cta.statusPaid
   :isPending?cta.statusPending
   :isRejected?cta.statusRejected
   :isExpired?cta.statusExpired
   :cta.statusUnpaid;
  return (
    <div className="flex min-h-screen flex-col">
      <AuthHeader initialPrefs={prefs} role={identity.role} />
      <main id="main-content" className="mx-auto w-full max-w-4xl flex-1 space-y-6 px-4 py-8 sm:px-6">
      <div
        className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border p-6"
        style={{ borderColor: "var(--border)", backgroundColor: "var(--surface)" }}
      >
        <div>
          <span
            className="inline-flex rounded-full px-3 py-1 text-xs font-bold"
            style={{ backgroundColor: "var(--brand-accent)", color: "var(--brand-accent-fg)" }}
          >
            {dict.auth.portalLink}
          </span>
          <h1 className="mt-3 text-2xl font-extrabold">{dict.auth.portalTitle}</h1>
          <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>
            {d?"":m?w[statusIndex[m.status]]:w[45]}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/account/security"
            className="rounded-xl border px-3.5 py-2 text-xs font-semibold"
            style={{
              borderColor: "var(--border)",
              backgroundColor: "var(--surface-alt)",
              color: "var(--brand-accent-text)",
            }}
          >
            {dict.auth.securityLink}
          </Link>
          <LogoutButton label={dict.auth.logoutButton} />
        </div>
      </div>

      {m&&m.status!=="rejected"&&<Feedback branch={d?.branch} locale={prefs.locale}/>}
      {m&&<Telegram locale={prefs.locale}/>}
      {m&&d&&<section className="space-y-5 rounded-xl border border-[var(--border)] p-5 wrap-anywhere">
        <div data-testid="portal-status-header" className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
         <div className="space-y-1">
          <span className={"inline-flex rounded-full px-3 py-1 text-xs font-extrabold uppercase tracking-wide "+(isPaid?"bg-[var(--brand-accent)] text-[var(--brand-accent-fg)]":isPending?"border border-amber-500/60 bg-amber-500/15 text-amber-400":isRejected?"border border-red-500/60 bg-red-500/15 text-red-400":"border border-[var(--border)] bg-[var(--surface-alt)]")}>{statusHeading}</span>
          <h2 className="font-display text-2xl uppercase">{statusHeading}</h2>
          {approvedEarlyRenewal&&passSummary.end&&<p data-testid="portal-renewed-through" className="inline-flex rounded-md border border-[var(--brand-accent)]/60 bg-[var(--surface-alt)] px-2.5 py-1 text-xs font-bold text-[var(--brand-accent-text)]">{cta.renewedThrough(passSummary.end)}</p>}
         </div>
         {isPaid&&<div className="text-right">
          <strong className="block text-3xl font-black text-[var(--brand-accent-text)]">{passSummary.visits>0&&!passSummary.end?cta.visitsLeft(passSummary.visits):cta.daysLeft(passSummary.days)}</strong>
          {passSummary.end&&<small style={{color:"var(--muted)"}}>{cta.expires(passSummary.end)}</small>}
          {passSummary.visits>0&&passSummary.end&&<small className="block" style={{color:"var(--muted)"}}>{cta.visitsLeft(passSummary.visits)}</small>}
         </div>}
        </div>
        {isRejected&&rejectedProof&&<div data-testid="portal-payment-rejected" className="space-y-2 rounded-xl border-2 border-red-500/60 bg-[var(--surface-alt)] p-4">
         <strong className="block text-lg text-red-400">{cta.rejectedTitle}</strong>
         {rejectedProof.decision?.reason&&<p className="text-sm font-semibold">{cta.rejectedReason(rejectedProof.decision.reason)}</p>}
         <p className="text-sm" style={{color:"var(--muted)"}}>{rejectedProof.terms.name} · {price(rejectedProof.terms.santim)} · {rejectedProof.provider} ({rejectedProof.reference})</p>
         <TransferTrigger action="fix-rejected" label={cta.fixResubmit+" →"} className="gym-action inline-flex w-auto"/>
        </div>}
        <Image unoptimized src={d.photo} width={130} height={155} alt={m.full_name}/>
        <h3 className="text-xl font-bold">{m.full_name} · {m.member_code}</h3>
        <p data-testid="portal-phone">{identity.phoneE164}</p>
        <p>{d.branch} · {d.plan}</p><p>{w[43]} · {m.joined_addis_date}</p>
        {m.status!=="pending"&&<Cards id={m.id} locale={prefs.locale} defaultOpen={isPaid}/>}
        {isPaid&&<Payments locale={prefs.locale} m={m} d={d} initial={adjustedPayments} renewSlot={!pendingProof&&!rejectedProof?<TransferTrigger action="open" label={cta.renewMembership+" →"} className="rounded-lg border border-[var(--brand-accent)] px-3 py-1.5 text-xs font-semibold text-[var(--brand-accent-text)] transition-colors hover:bg-[var(--brand-accent)] hover:text-[var(--brand-accent-fg)]"/>:undefined}/>}
        {isPaid&&pendingProof&&<div data-testid="portal-payment-pending-strip" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/50 bg-[var(--surface-alt)] p-3 text-sm">
         <div className="flex min-w-0 items-center gap-3">
          {pendingThumb&&<Image unoptimized src={pendingThumb} width={64} height={64} alt={pendingProof.reference} className="max-h-14 w-auto rounded border border-[var(--border)] object-contain"/>}
          <div className="min-w-0">
           <strong className="block">{cta.pendingStripTitle}</strong>
           <span style={{color:"var(--muted)"}}>{pendingProof.terms.name} · {pendingProof.provider} ({pendingProof.reference})</span>
          </div>
         </div>
         <TransferTrigger action="fix-pending" label={cta.fixUpload} className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs font-semibold hover:border-[var(--brand-accent)]"/>
        </div>}
        {isPaid&&!pendingProof&&rejectedProof&&<div data-testid="portal-payment-rejected" className="space-y-2 rounded-xl border border-red-500/60 bg-[var(--surface-alt)] p-4 text-sm">
         <strong className="block text-red-400">{cta.rejectedTitle}</strong>
         {rejectedProof.decision?.reason&&<p className="font-semibold">{cta.rejectedReason(rejectedProof.decision.reason)}</p>}
         <TransferTrigger action="fix-rejected" label={cta.fixResubmit+" →"} className="rounded-lg border border-[var(--brand-accent)] px-3 py-1.5 text-xs font-semibold text-[var(--brand-accent-text)]"/>
        </div>}
        {isPending&&pendingProof&&<div data-testid="portal-payment-pending" className="space-y-3 rounded-xl border border-amber-500/50 bg-[var(--surface-alt)] p-4">
         <strong className="block text-lg">{cta.pendingTitle}</strong>
         <p className="text-sm font-medium">{pendingProof.terms.name} · {price(pendingProof.terms.santim)} · {pendingProof.provider} ({pendingProof.reference})</p>
         {pendingThumb&&<Image unoptimized src={pendingThumb} width={220} height={220} alt={pendingProof.reference} className="max-h-44 w-auto rounded-lg border border-[var(--border)] object-contain"/>}
         <p className="text-sm" style={{color:"var(--muted)"}}>{cta.pendingBody}</p>
         <div className="flex flex-wrap items-center gap-3">
          <button type="button" disabled aria-disabled="true" className="gym-action inline-flex w-auto cursor-not-allowed opacity-50">{cta.pendingButton}</button>
          <TransferTrigger action="fix-pending" label={cta.fixUpload} className="min-h-11 rounded-lg border border-[var(--border)] px-4 py-2 text-sm font-semibold hover:border-[var(--brand-accent)]"/>
         </div>
        </div>}
        {canRenewEarly&&(expiringSoon?<div data-testid="portal-renew-soon" className="space-y-3 rounded-xl border-2 border-[var(--brand-accent)] bg-[var(--surface-alt)] p-4">
         <strong className="block text-lg">{cta.renewSoonTitle}</strong>
         <p className="text-sm" style={{color:"var(--muted)"}}>{cta.renewSoonBody}</p>
         <TransferTrigger action="open" label={cta.renewTitle+" →"} className="gym-action inline-flex w-auto"/>
        </div>:<div data-testid="portal-renew-compact" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-alt)] px-4 py-3 text-sm">
         <span style={{color:"var(--muted)"}}>{cta.renewNote}</span>
         <TransferTrigger action="open" label={cta.renewTitle} className="rounded-lg border border-[var(--brand-accent)] px-3.5 py-2 font-semibold text-[var(--brand-accent-text)] transition-colors hover:bg-[var(--brand-accent)] hover:text-[var(--brand-accent-fg)]"/>
        </div>)}
        {needsPayment&&<div data-testid="portal-payment-cta" className="space-y-3 rounded-xl border-2 border-[var(--brand-accent)] bg-[var(--surface-alt)] p-4">
         <strong className="block text-lg">{cta.title}</strong>
         <p className="text-sm" style={{color:"var(--muted)"}}>{cta.body}</p>
         <TransferTrigger action="open" label={cta.action+" →"} className="gym-action inline-flex w-auto"/>
        </div>}
        <Transfers id="pay-by-transfer" locale={prefs.locale} home={d.branchId} selected={pay??((needsPayment||canRenewEarly)?d.planId:undefined)} currentPass={isPaid?{end:passSummary.end||undefined,days:passSummary.days,visits:passSummary.visits,active:passSummary.active}:undefined} defaultCollapsed={defaultCollapsed}/>
        {!isPaid&&m.status!=="pending"&&<Payments locale={prefs.locale} m={m} d={d} initial={adjustedPayments} renewSlot={!pendingProof&&!rejectedProof?<TransferTrigger action="open" label={cta.renewMembership+" →"} className="rounded-lg border border-[var(--brand-accent)] px-3 py-1.5 text-xs font-semibold text-[var(--brand-accent-text)] transition-colors hover:bg-[var(--brand-accent)] hover:text-[var(--brand-accent-fg)]"/>:undefined}/>}

        {[31].map(i=><details key={i}><summary>{w[i]}</summary>{history.length?history.slice().reverse().map(v=><p key={v.request}>{v.location} · {new Date(v.instant).toLocaleString("en-GB",{timeZone:"Africa/Addis_Ababa"})}</p>):<p>{w[33]}</p>}</details>)}
      </section>}

      <div>
        <Link href="/" className="text-xs font-semibold underline underline-offset-4" style={{ color: "var(--brand-accent-text)" }}>
          {dict.auth.backHome}
        </Link>
      </div>
    </main>
    </div>
  );
}
