"use client";
import {SiteHeader} from "./SiteHeader";
import {words as memberWords} from "@/lib/members";
import {words,destination,type Site} from "@/lib/website";
import {useGym} from "@/components/GymProvider";
import {labels} from "@/lib/gym";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {ArrowRight,Check} from "lucide-react";
import { HeroCarousel } from "@/components/landing/HeroCarousel";
import { ScrollReveal } from "@/components/landing/ScrollReveal";
import { formatClockForDisplay, formatDateForDisplay } from "@/lib/ethiopia/format";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { SiteMediaAsset } from "@/lib/media/gallery";
import type {UserPreferences} from "@/lib/preferences";

interface GymLandingProps {
  site:Site; preview:boolean;
  initialPrefs: UserPreferences;
  initialAddisDate: string;
  heroSlides: readonly SiteMediaAsset[];
  sessionRole?: "admin" | "customer" | null;
}

export function GymLanding({site,preview,
  initialPrefs,
  initialAddisDate,
  heroSlides,
  sessionRole = null,
}: GymLandingProps) {
  const gym=useGym();
  const [prefs, setPrefs] = useState<UserPreferences>(initialPrefs);
  const dict = useMemo(() => {
    const base=getDictionary(prefs.locale);
    return {...base,landing:{...base.landing,...site.home.copy[prefs.locale]}};
  }, [prefs.locale,site]);
  const w=words[prefs.locale];
  const target=destination(site);
  const visibleSections=site.home.sections.filter(part=>part.visible);
  const accountHref =
    sessionRole === "admin" ? "/admin" : sessionRole === "customer" ? "/portal" : "/login";
  const accountLabel =
    sessionRole === "admin"
      ? dict.auth.adminLink
      : sessionRole === "customer"
        ? dict.auth.portalLink
        : dict.auth.loginLink;

  const [selected,choose]=useState("");
  const branch=gym?.branches.find(b=>b.id===selected)??gym?.branches[0];
  const t=labels[prefs.locale];
  const todayFormatted = useMemo(
    () => formatDateForDisplay(initialAddisDate, prefs.calendar, prefs.locale),
    [initialAddisDate, prefs.calendar, prefs.locale],
  );

  const openHoursFormatted = useMemo(() => {
    const openStr = formatClockForDisplay({ hour24: 6, minute: 0 }, prefs.clock, prefs.locale);
    const closeStr = formatClockForDisplay({ hour24: 21, minute: 30 }, prefs.clock, prefs.locale);
    return `${openStr} — ${closeStr}`;
  }, [prefs.clock, prefs.locale]);

  // Editorial training pillars backed by replaceable hero/studio photos (no equipment catalog on Home)
  const trainingPhoto = heroSlides[0]?.imageUrl ?? "/images/gym/hero-training.jpg";
  const coachingPhoto = heroSlides[1]?.imageUrl ?? "/images/gym/hero-coaching.jpg";
  const groupPhoto = heroSlides[2]?.imageUrl ?? "/images/gym/hero-group.jpg";
  const interiorPhoto = heroSlides[3]?.imageUrl ?? "/images/gym/hero-interior.jpg";

  const pillars = [
    {
      index: "strength",
      imageUrl: trainingPhoto,
      alt: heroSlides[0]?.alt[prefs.locale] ?? dict.landing.pillarStrengthTitle,
      title: dict.landing.pillarStrengthTitle,
      body: dict.landing.pillarStrengthBody,
    },
    {
      index: "coaching",
      imageUrl: coachingPhoto,
      alt: heroSlides[1]?.alt[prefs.locale] ?? dict.landing.pillarCoachingTitle,
      title: dict.landing.pillarCoachingTitle,
      body: dict.landing.pillarCoachingBody,
    },
    {
      index: "group",
      imageUrl: groupPhoto,
      alt: heroSlides[2]?.alt[prefs.locale] ?? dict.landing.pillarGroupTitle,
      title: dict.landing.pillarGroupTitle,
      body: dict.landing.pillarGroupBody,
    },
  ];

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader initialPrefs={initialPrefs} onPreferences={setPrefs} role={sessionRole}
        preview={preview} navigation={{sections:site.home.sections,copy:site.home.copy,pages:site.pages}}/>

      <main id="main-content" className="flex w-full flex-1 flex-col">
        {/* Full-bleed 85vh Photographic Hero */}
        {preview&&<p className="bg-amber-300 p-2 text-center text-black">{w[24]}</p>}
        <HeroCarousel eyebrow={dict.landing.heroEyebrow} primary={dict.landing.ctaPrimary} destination={visibleSections.some(s=>s.id==="programs")?"#programs":target}
          slides={heroSlides}
          locale={prefs.locale}
          accountHref={sessionRole?accountHref:"/join"}
          accountLabel={sessionRole?accountLabel:memberWords[prefs.locale][1]!}
        />

        {/* Editorial Programs Section (Photographic, high-whitespace, no dashboard cards, no equipment) */}
        {visibleSections.some(s=>s.id==="programs")&&<div style={{order:visibleSections.findIndex(s=>s.id==="programs")+1}}><ScrollReveal>
          <section
            id="programs"
            aria-labelledby="programs-heading"
            className="site-container site-section"
          >
            <div className="flex flex-col justify-between gap-6 border-b pb-10 md:flex-row md:items-end" style={{ borderColor: "var(--border)" }}>
              <div className="max-w-2xl">
                <p
                  className="text-sm font-bold"
                  style={{ color: "var(--brand-accent-text)" }}
                >
                  {dict.landing.navPrograms}
                </p>
                <h2 id="programs-heading" className="font-display section-title mt-3">
                  {dict.landing.programsHeading}
                </h2>
              </div>
              <p className="max-w-md site-lead" style={{ color: "var(--muted)" }}>
                {dict.landing.programsSubheading}
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-10 md:grid-cols-3 md:gap-8">
              {pillars.map((pillar) => (
                <Link key={pillar.index} href={"/programs/"+pillar.index+(preview?"?preview=1":"")} className="program-tile group flex flex-col">
                  <div
                    className="relative aspect-[4/3] w-full overflow-hidden rounded-[2px] border"
                    style={{ borderColor: "var(--border)", backgroundColor: "var(--surface)" }}
                  >
                    <Image
                      src={pillar.imageUrl}
                      alt={pillar.alt}
                      fill
                      unoptimized={!pillar.imageUrl.startsWith("/images/")}
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover"
                    />

                  </div>

                  <h3 className="font-condensed mt-4 flex items-center justify-between gap-2">
                    {pillar.title}<ArrowRight aria-hidden size={20}/>
                  </h3>
                  <p className="mt-2.5 text-base leading-relaxed" style={{ color: "var(--muted)" }}>
                    {pillar.body}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        </ScrollReveal></div>}

        {/* Full-Width Athletic Coaching & Space Band */}
        {visibleSections.some(s=>s.id==="coaching")&&<div style={{order:visibleSections.findIndex(s=>s.id==="coaching")+1}}><ScrollReveal>
          <section
            id="coaching"
            aria-labelledby="coaching-heading"
            className="w-full border-y"
            style={{ borderColor: "var(--border)", backgroundColor: "var(--surface)" }}
          >
            <div className="site-container site-section grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-14">
              <div
                className="group relative aspect-[16/10] w-full overflow-hidden rounded-[2px] border lg:col-span-7"
                style={{ borderColor: "var(--border)" }}
              >
                <Image
                  src={interiorPhoto}
                  alt={heroSlides[3]?.alt[prefs.locale] ?? dict.landing.coachingHeading}
                  fill
                  unoptimized={!interiorPhoto.startsWith("/images/")}
                  sizes="(max-width: 1024px) 100vw, 58vw"
                  className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                />
              </div>

              <div className="space-y-6 lg:col-span-5">
                <p
                  className="text-sm font-bold"
                  style={{ color: "var(--brand-accent-text)" }}
                >
                  {dict.landing.navCoaching}
                </p>
                <h2 id="coaching-heading" className="font-display section-title">
                  {dict.landing.coachingHeading}
                </h2>
                <p className="site-lead" style={{ color: "var(--muted)" }}>
                  {dict.landing.coachingBody}
                </p>

                <ul className="space-y-3 border-t pt-5 text-base" style={{ borderColor: "var(--border)" }}>
                  {[
                    dict.landing.coachingPoint1,
                    dict.landing.coachingPoint2,
                    dict.landing.coachingPoint3,
                  ].map((point) => (
                    <li key={point} className="flex items-start gap-3">
                      <Check
                        className="mt-1 h-4 w-4 shrink-0"
                        style={{ color: "var(--brand-accent-text)" }}
                        aria-hidden="true"
                      />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>

                <div className="pt-2">
                  <Link
                    href={accountHref}
                    className="group inline-flex items-center gap-2 rounded-[2px] px-5 py-3 text-xs font-bold uppercase tracking-wider transition-transform duration-150 hover:-translate-y-0.5"
                    style={{
                      backgroundColor: "var(--brand-accent)",
                      color: "var(--brand-accent-fg)",
                    }}
                  >
                    <span>{accountLabel}</span>
                    <ArrowRight
                      className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </Link>
                </div>
              </div>
            </div>
          </section>
        </ScrollReveal></div>}

        {/* Clean Editorial Schedule & Hours Section (No boxed dashboard cards) */}
        {visibleSections.some(s=>s.id==="hours")&&<div style={{order:visibleSections.findIndex(s=>s.id==="hours")+1}}><ScrollReveal>
          <section
            id="hours"
            aria-labelledby="hours-heading"
            className="site-container site-section"
          >
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div className="max-w-2xl">
                <p
                  className="text-sm font-bold"
                  style={{ color: "var(--brand-accent-text)" }}
                >
                  {dict.landing.navHours}
                </p>
                <h2 id="hours-heading" className="font-display section-title mt-3">
                  {dict.landing.hoursHeading}
                </h2>
              </div>
              <p className="max-w-md text-base leading-relaxed" style={{ color: "var(--muted)" }}>
                {gym ? <a href={"tel:"+gym.phone}>{gym.phone}</a> : dict.landing.hoursSubheading}
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-3">
              {gym && branch && <div className="col-span-full flex flex-wrap items-center gap-5">
                <label>{t[22]} <select className="rounded border p-2 bg-[var(--surface)]" value={branch.id} onChange={e=>choose(e.target.value)}>
                {gym.branches.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></label>
                {Object.entries({Facebook:gym.facebook,Instagram:gym.instagram,Telegram:gym.telegram}).map(([name,url])=>url && <a key={name} href={url} className="underline">{name}</a>)}
              </div>}
              <div className="border-t pt-6" style={{ borderColor: "var(--brand-accent-text)" }}>
                <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: "var(--muted)" }}>
                  {dict.landing.todayLabel}
                </p>
                <p data-testid="landing-today-date" className="font-condensed mt-3 text-2xl sm:text-3xl">
                  {todayFormatted}
                </p>
              </div>

              <div className="border-t pt-6" style={{ borderColor: "var(--border)" }}>
                <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: "var(--muted)" }}>
                  {dict.landing.openWindowLabel}
                </p>
                <p
                  data-testid="landing-open-hours"
                  className="font-condensed mt-3 text-2xl sm:text-3xl"
                  style={{ color: "var(--brand-accent-text)" }}
                >
                  {branch?.hours ?? openHoursFormatted}
                </p>
                <p className="mt-1.5 text-sm" style={{ color: "var(--muted)" }}>
                  {branch ? <a href={"tel:"+branch.phone}>{branch.phone}</a> : dict.landing.openWindowDetail}
                </p>
              </div>

              <div className="border-t pt-6" style={{ borderColor: "var(--border)" }}>
                <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: "var(--muted)" }}>
                  {branch ? t[8]:dict.landing.weeklyHoursLabel}
                </p>
                <p className="font-condensed mt-3 text-2xl sm:text-3xl">
                  {branch ? <a className="underline" target="_blank" rel="noopener noreferrer" href={"https://www.google.com/maps/dir/?api=1&destination="+branch.lat+","+branch.lng}>{branch.address} ↗ {t[18]}</a> : dict.landing.weeklyHoursValue}
                </p>
              </div>
            </div>
          </section>
        </ScrollReveal></div>}
      </main>

      <footer className="border-t" style={{ borderColor: "var(--border)", backgroundColor: "var(--surface)" }}>
        <div
          className="site-container flex flex-wrap items-center justify-between gap-4 py-6 text-xs"
          style={{ color: "var(--muted)" }}
        >
          <span className="font-display text-base tracking-wider" style={{ color: "var(--fg)" }}>
            {gym?.name ?? dict.landing.brandName}
          </span>
          <div className="flex flex-wrap items-center gap-4">
            {dict.meta.reviewStatus === "needs_native_review" && (
              <span
                data-testid="native-review-badge"
                className="border px-2.5 py-0.5 text-[11px]"
                style={{ borderColor: "var(--border)", color: "var(--brand-accent-text)" }}
              >
                {dict.landing.draftTranslationBadge}
              </span>
            )}
            <Link href={accountHref} className="font-semibold underline underline-offset-4">
              {accountLabel}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
