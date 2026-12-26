"use client";
import Link from "next/link";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  Languages,
  Menu,
  Moon,
  Palette,
  RotateCcw,
  Server,
  ShieldCheck,
  Sun,
  X,
} from "lucide-react";
import {
  BRAND_PRESETS,
  DEFAULT_ACCENT_HEX,
  normalizeHexColor,
  resolveThemeTokens,
  type ThemeMode,
} from "@/lib/branding/tokens";
import {
  canonicalToEthiopian,
  daysInEthiopianMonth,
  ethiopianToCanonical,
  isEthiopianLeapYear,
  parseCanonicalDate,
  type CalendarSystem,
} from "@/lib/ethiopia/calendar";
import { formatClockForDisplay, formatDateForDisplay } from "@/lib/ethiopia/format";
import { parseLocalTime, type ClockSystem } from "@/lib/ethiopia/clock";
import { getDictionary, SUPPORTED_LOCALES } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/types";
import {
  PREFERENCES_COOKIE_NAME,
  serializePreferencesCookie,
  type UserPreferences,
} from "@/lib/preferences";
import { cn } from "@/lib/utils";

interface EnvIssueSummary {
  key: string;
  message: string;
}

interface LocalizationShellProps {
  initialPrefs: UserPreferences;
  initialAddisDate: string;
  initialAddisTime: string;
  envOk: boolean;
  envIssues: EnvIssueSummary[];
  hasServiceRole: boolean;
  sessionRole?: "admin" | "customer" | null;
}

function writePreferencesCookie(prefs: UserPreferences): void {
  const serialized = serializePreferencesCookie(prefs);
  document.cookie = `${PREFERENCES_COOKIE_NAME}=${serialized}; Path=/; Max-Age=31536000; SameSite=Lax`;
}

export function LocalizationShell({
  initialPrefs,
  initialAddisDate,
  initialAddisTime,
  envOk,
  envIssues,
  hasServiceRole,
  sessionRole = null,
}: LocalizationShellProps) {
  const [prefs, setPrefs] = useState<UserPreferences>(initialPrefs);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Calendar lab state
  const [canonicalInput, setCanonicalInput] = useState(initialAddisDate);
  const [ethYear, setEthYear] = useState(() => canonicalToEthiopian(initialAddisDate).year);
  const [ethMonth, setEthMonth] = useState(() => canonicalToEthiopian(initialAddisDate).month);
  const [ethDay, setEthDay] = useState(() => canonicalToEthiopian(initialAddisDate).day);

  // Clock lab state
  const [timeInput, setTimeInput] = useState(initialAddisTime);

  // Custom hex accent input state
  const [hexDraft, setHexDraft] = useState(initialPrefs.accentColor);
  const [hexError, setHexError] = useState<string | null>(null);

  const dict = useMemo(() => getDictionary(prefs.locale), [prefs.locale]);
  const tokens = useMemo(
    () => resolveThemeTokens(prefs.theme, prefs.accentColor),
    [prefs.theme, prefs.accentColor],
  );

  // Sync live theme tokens and lang attribute cleanly on client updates.
  useEffect(() => {
    const root = document.documentElement;
    root.lang = prefs.locale;
    root.dataset.theme = prefs.theme;
    for (const [prop, val] of Object.entries(tokens.cssVariables)) {
      root.style.setProperty(prop, val);
    }
  }, [prefs.locale, prefs.theme, tokens.cssVariables]);

  // Close mobile drawer on Escape key.
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileMenuOpen]);

  function updatePrefs(patch: Partial<UserPreferences>): void {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      writePreferencesCookie(next);
      return next;
    });
  }

  function handlePresetDate(isoDate: string): void {
    setCanonicalInput(isoDate);
    const eth = canonicalToEthiopian(isoDate);
    setEthYear(eth.year);
    setEthMonth(eth.month);
    setEthDay(eth.day);
  }

  function handleApplyCustomHex(): void {
    const normalized = normalizeHexColor(hexDraft);
    if (!normalized) {
      setHexError(dict.themeLab.invalidHexError);
      return;
    }
    setHexError(null);
    setHexDraft(normalized);
    updatePrefs({ accentColor: normalized });
  }

  const canonicalDateState = useMemo(() => {
    try {
      parseCanonicalDate(canonicalInput);
      const eth = canonicalToEthiopian(canonicalInput);
      return {
        valid: true as const,
        gregorianText: formatDateForDisplay(canonicalInput, "gregorian", prefs.locale),
        ethiopianText: formatDateForDisplay(canonicalInput, "ethiopian", prefs.locale),
        ethParts: eth,
      };
    } catch {
      return { valid: false as const };
    }
  }, [canonicalInput, prefs.locale]);

  const ethRoundTripState = useMemo(() => {
    try {
      const maxDay = daysInEthiopianMonth(ethYear, ethMonth);
      const safeDay = Math.min(Math.max(1, ethDay), maxDay);
      const canonical = ethiopianToCanonical({
        year: ethYear,
        month: ethMonth,
        day: safeDay,
      });
      return {
        valid: true as const,
        canonical,
        maxDay,
        isLeap: isEthiopianLeapYear(ethYear),
        formatted: formatDateForDisplay(canonical, "gregorian", prefs.locale),
      };
    } catch {
      return { valid: false as const, isLeap: false, maxDay: 30 };
    }
  }, [ethYear, ethMonth, ethDay, prefs.locale]);

  const clockState = useMemo(() => {
    try {
      const parsed = parseLocalTime(timeInput);
      return {
        valid: true as const,
        international: formatClockForDisplay(parsed, "international", prefs.locale),
        ethiopian: formatClockForDisplay(parsed, "ethiopian", prefs.locale),
      };
    } catch {
      return { valid: false as const };
    }
  }, [timeInput, prefs.locale]);

  const currentAddisFormattedDate = useMemo(
    () => formatDateForDisplay(initialAddisDate, prefs.calendar, prefs.locale),
    [initialAddisDate, prefs.calendar, prefs.locale],
  );

  const currentAddisFormattedClock = useMemo(() => {
    const parsed = parseLocalTime(initialAddisTime);
    return formatClockForDisplay(parsed, prefs.clock, prefs.locale);
  }, [initialAddisTime, prefs.clock, prefs.locale]);

  const navLinks = [
    { href: "#overview", label: dict.nav.overview },
    { href: "#converter", label: dict.nav.dateAndClock },
    { href: "#theme-lab", label: dict.nav.themeLab },
    { href: "#system", label: dict.nav.systemHealth },
  ];

  return (
    <div className="flex min-h-screen flex-col">
      <header
        className="sticky top-0 z-40 border-b backdrop-blur-md"
        style={{
          borderColor: "var(--border)",
          backgroundColor: "color-mix(in srgb, var(--surface) 90%, transparent)",
        }}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-extrabold tracking-tight"
              style={{
                backgroundColor: "var(--brand-accent)",
                color: "var(--brand-accent-fg)",
              }}
              aria-hidden="true"
            >
              GYM
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold sm:text-base">{dict.nav.brandTitle}</p>
              <p className="truncate text-xs" style={{ color: "var(--muted)" }}>
                {dict.nav.brandSubtitle}
              </p>
            </div>
          </div>

          <nav aria-label={dict.nav.navigationLabel} className="hidden items-center gap-5 md:flex">
            {navLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="text-sm font-medium transition-colors hover:opacity-80"
                style={{ color: "var(--fg)" }}
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="hidden items-center gap-2 md:flex">
            <label htmlFor="header-locale-select" className="sr-only">
              {dict.controls.languageLabel}
            </label>
            <select
              id="header-locale-select"
              aria-label={dict.controls.languageLabel}
              value={prefs.locale}
              onChange={(event) => updatePrefs({ locale: event.target.value as Locale })}
              className="rounded-lg border px-2.5 py-1.5 text-xs font-semibold"
              style={{
                borderColor: "var(--border)",
                backgroundColor: "var(--surface-alt)",
                color: "var(--fg)",
              }}
            >
              {SUPPORTED_LOCALES.map((loc) => (
                <option key={loc} value={loc}>
                  {getDictionary(loc).meta.nativeName}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() =>
                updatePrefs({ theme: prefs.theme === "dark" ? "light" : "dark" })
              }
              aria-label={`${dict.controls.themeLabel}: ${prefs.theme === "dark" ? dict.controls.darkMode : dict.controls.lightMode}`}
              className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors"
              style={{
                borderColor: "var(--border)",
                backgroundColor: "var(--surface-alt)",
                color: "var(--fg)",
              }}
            >
              {prefs.theme === "dark" ? (
                <Moon className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Sun className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{prefs.theme === "dark" ? dict.controls.darkMode : dict.controls.lightMode}</span>
            </button>

            <a
              href={sessionRole === "admin" ? "/admin" : sessionRole === "customer" ? "/portal" : "/login"}
              className="rounded-lg px-3 py-1.5 text-xs font-bold"
              style={{
                backgroundColor: "var(--brand-accent)",
                color: "var(--brand-accent-fg)",
              }}
            >
              {sessionRole === "admin"
                ? dict.auth.adminLink
                : sessionRole === "customer"
                  ? dict.auth.portalLink
                  : dict.auth.loginLink}
            </a>
          </div>

          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border md:hidden"
            style={{
              borderColor: "var(--border)",
              backgroundColor: "var(--surface-alt)",
              color: "var(--fg)",
            }}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={mobileMenuOpen ? dict.nav.closeMenu : dict.nav.openMenu}
            onClick={() => setMobileMenuOpen((open) => !open)}
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>

        {mobileMenuOpen && (
          <div
            id="mobile-nav-drawer"
            className="border-t px-4 py-4 md:hidden"
            style={{
              borderColor: "var(--border)",
              backgroundColor: "var(--surface)",
            }}
          >
            <nav aria-label={dict.nav.navigationLabel} className="flex flex-col gap-2">
              {navLinks.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-medium"
                  style={{ backgroundColor: "var(--surface-alt)", color: "var(--fg)" }}
                >
                  {item.label}
                </a>
              ))}
              <Link prefetch={false}
                href="/api/health"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium"
                style={{ backgroundColor: "var(--surface-alt)", color: "var(--brand-accent-text)" }}
              >
                {dict.system.healthLinkLabel}
              </Link>
              <a
                href={sessionRole === "admin" ? "/admin" : sessionRole === "customer" ? "/portal" : "/login"}
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-bold"
                style={{
                  backgroundColor: "var(--brand-accent)",
                  color: "var(--brand-accent-fg)",
                }}
              >
                {sessionRole === "admin"
                  ? dict.auth.adminLink
                  : sessionRole === "customer"
                    ? dict.auth.portalLink
                    : dict.auth.loginLink}
              </a>
            </nav>
          </div>
        )}
      </header>

      <main id="main-content" className="mx-auto w-full max-w-6xl flex-1 space-y-8 px-4 py-6 sm:px-6 sm:py-8">
        {dict.meta.reviewStatus === "needs_native_review" && (
          <div
            role="status"
            data-testid="native-review-banner"
            className="flex items-start gap-3 rounded-xl border px-4 py-3 text-xs sm:text-sm"
            style={{
              borderColor: "var(--brand-accent-text)",
              backgroundColor: "var(--surface)",
            }}
          >
            <AlertTriangle
              className="mt-0.5 h-4 w-4 shrink-0"
              style={{ color: "var(--brand-accent-text)" }}
              aria-hidden="true"
            />
            <div>
              <span className="font-semibold" style={{ color: "var(--brand-accent-text)" }}>
                [{dict.meta.nativeName}]{" "}
              </span>
              <span>{dict.meta.reviewNotice}</span>
            </div>
          </div>
        )}

        {/* Preference Switcher Strip (Independent Language / Theme / Calendar / Clock) */}
        <section
          aria-label="Display preferences"
          className="rounded-2xl border p-4 sm:p-5"
          style={{ borderColor: "var(--border)", backgroundColor: "var(--surface)" }}
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {/* Language Switcher */}
            <fieldset className="space-y-2">
              <legend className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--muted)" }}>
                <Languages className="h-3.5 w-3.5" aria-hidden="true" />
                {dict.controls.languageLabel}
              </legend>
              <div className="grid grid-cols-3 gap-1.5">
                {SUPPORTED_LOCALES.map((loc) => {
                  const active = prefs.locale === loc;
                  const meta = getDictionary(loc).meta;
                  return (
                    <button
                      key={loc}
                      type="button"
                      data-testid={`lang-${loc}`}
                      aria-pressed={active}
                      onClick={() => updatePrefs({ locale: loc })}
                      className="rounded-lg border px-2 py-2 text-xs font-semibold transition-colors"
                      style={{
                        borderColor: active ? "var(--brand-accent)" : "var(--border)",
                        backgroundColor: active ? "var(--brand-accent)" : "var(--surface-alt)",
                        color: active ? "var(--brand-accent-fg)" : "var(--fg)",
                      }}
                    >
                      {meta.shortLabel}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            {/* Theme Switcher */}
            <fieldset className="space-y-2">
              <legend className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--muted)" }}>
                <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                {dict.controls.themeLabel}
              </legend>
              <div className="grid grid-cols-2 gap-1.5">
                {(["dark", "light"] as const satisfies readonly ThemeMode[]).map((mode) => {
                  const active = prefs.theme === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      data-testid={`theme-${mode}`}
                      aria-pressed={active}
                      onClick={() => updatePrefs({ theme: mode })}
                      className="rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors"
                      style={{
                        borderColor: active ? "var(--brand-accent)" : "var(--border)",
                        backgroundColor: active ? "var(--brand-accent)" : "var(--surface-alt)",
                        color: active ? "var(--brand-accent-fg)" : "var(--fg)",
                      }}
                    >
                      {mode === "dark" ? dict.controls.darkMode : dict.controls.lightMode}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            {/* Calendar Switcher */}
            <fieldset className="space-y-2">
              <legend className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--muted)" }}>
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                {dict.controls.calendarLabel}
              </legend>
              <div className="grid grid-cols-2 gap-1.5">
                {(["gregorian", "ethiopian"] as const satisfies readonly CalendarSystem[]).map(
                  (cal) => {
                    const active = prefs.calendar === cal;
                    return (
                      <button
                        key={cal}
                        type="button"
                        data-testid={`calendar-${cal}`}
                        aria-pressed={active}
                        onClick={() => updatePrefs({ calendar: cal })}
                        className="rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors"
                        style={{
                          borderColor: active ? "var(--brand-accent)" : "var(--border)",
                          backgroundColor: active ? "var(--brand-accent)" : "var(--surface-alt)",
                          color: active ? "var(--brand-accent-fg)" : "var(--fg)",
                        }}
                      >
                        {cal === "gregorian"
                          ? dict.controls.gregorianCalendar
                          : dict.controls.ethiopianCalendar}
                      </button>
                    );
                  },
                )}
              </div>
            </fieldset>

            {/* Clock Switcher */}
            <fieldset className="space-y-2">
              <legend className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--muted)" }}>
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                {dict.controls.clockLabel}
              </legend>
              <div className="grid grid-cols-2 gap-1.5">
                {(["international", "ethiopian"] as const satisfies readonly ClockSystem[]).map(
                  (clk) => {
                    const active = prefs.clock === clk;
                    return (
                      <button
                        key={clk}
                        type="button"
                        data-testid={`clock-${clk}`}
                        aria-pressed={active}
                        onClick={() => updatePrefs({ clock: clk })}
                        className="rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors"
                        style={{
                          borderColor: active ? "var(--brand-accent)" : "var(--border)",
                          backgroundColor: active ? "var(--brand-accent)" : "var(--surface-alt)",
                          color: active ? "var(--brand-accent-fg)" : "var(--fg)",
                        }}
                      >
                        {clk === "international"
                          ? dict.controls.internationalClock
                          : dict.controls.ethiopianClock}
                      </button>
                    );
                  },
                )}
              </div>
            </fieldset>
          </div>

          <p className="mt-3 text-xs" style={{ color: "var(--muted)" }}>
            {dict.controls.savedNotice}
          </p>
        </section>

        {/* Overview Hero */}
        <section
          id="overview"
          aria-labelledby="hero-heading"
          className="rounded-2xl border p-6 sm:p-8"
          style={{ borderColor: "var(--border)", backgroundColor: "var(--surface)" }}
        >
          <span
            className="inline-flex items-center rounded-full px-3 py-1 text-xs font-bold"
            style={{
              backgroundColor: "var(--brand-accent)",
              color: "var(--brand-accent-fg)",
            }}
          >
            {dict.hero.badge}
          </span>
          <h1 id="hero-heading" className="mt-4 text-2xl font-extrabold tracking-tight sm:text-3xl">
            {dict.hero.title}
          </h1>
          <p className="mt-3 max-w-3xl text-sm leading-6 sm:text-base" style={{ color: "var(--muted)" }}>
            {dict.hero.description}
          </p>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div
              className="rounded-xl border p-4"
              style={{ borderColor: "var(--border)", backgroundColor: "var(--surface-alt)" }}
            >
              <p className="text-xs font-medium" style={{ color: "var(--muted)" }}>
                {dict.hero.currentAddisLabel}
              </p>
              <p data-testid="hero-live-date" className="mt-1 text-base font-bold">
                {currentAddisFormattedDate}
              </p>
              <p data-testid="hero-live-clock" className="mt-0.5 text-sm font-semibold" style={{ color: "var(--brand-accent-text)" }}>
                {currentAddisFormattedClock}
              </p>
            </div>

            <div
              className="rounded-xl border p-4"
              style={{ borderColor: "var(--border)", backgroundColor: "var(--surface-alt)" }}
            >
              <p className="text-xs font-medium" style={{ color: "var(--muted)" }}>
                {dict.hero.canonicalDateLabel}
              </p>
              <p className="mt-1 font-mono text-base font-bold">{initialAddisDate}</p>
              <p className="mt-0.5 font-mono text-xs" style={{ color: "var(--muted)" }}>
                Africa/Addis_Ababa (UTC+3)
              </p>
            </div>

            <div
              className="rounded-xl border p-4"
              style={{ borderColor: "var(--border)", backgroundColor: "var(--surface-alt)" }}
            >
              <p className="text-xs font-medium" style={{ color: "var(--muted)" }}>
                {dict.hero.activeModeLabel}
              </p>
              <p className="mt-1 text-sm font-bold">
                {dict.meta.nativeName} ·{" "}
                {prefs.theme === "dark" ? dict.controls.darkMode : dict.controls.lightMode}
              </p>
              <p className="mt-0.5 text-xs" style={{ color: "var(--muted)" }}>
                {prefs.calendar === "gregorian"
                  ? dict.controls.gregorianCalendar
                  : dict.controls.ethiopianCalendar}{" "}
                ·{" "}
                {prefs.clock === "international"
                  ? dict.controls.internationalClock
                  : dict.controls.ethiopianClock}
              </p>
            </div>
          </div>
        </section>

        {/* Calendar & Clock Conversion Lab */}
        <section
          id="converter"
          aria-labelledby="converter-heading"
          className="rounded-2xl border p-6"
          style={{ borderColor: "var(--border)", backgroundColor: "var(--surface)" }}
        >
          <h2 id="converter-heading" className="text-lg font-bold sm:text-xl">
            {dict.converter.heading}
          </h2>
          <p className="mt-1 text-xs sm:text-sm" style={{ color: "var(--muted)" }}>
            {dict.converter.subheading}
          </p>

          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Date Converter */}
            <div
              className="space-y-4 rounded-xl border p-4 sm:p-5"
              style={{ borderColor: "var(--border)", backgroundColor: "var(--surface-alt)" }}
            >
              <div>
                <label htmlFor="canonical-date-input" className="block text-xs font-semibold">
                  {dict.converter.canonicalInputLabel}
                </label>
                <input
                  id="canonical-date-input"
                  type="date"
                  min="1900-01-01"
                  max="2199-12-31"
                  value={canonicalInput}
                  onChange={(event) => {
                    const nextIso = event.target.value;
                    setCanonicalInput(nextIso);
                    try {
                      const eth = canonicalToEthiopian(nextIso);
                      setEthYear(eth.year);
                      setEthMonth(eth.month);
                      setEthDay(eth.day);
                    } catch {
                      // Handled in validation display
                    }
                  }}
                  className="mt-1.5 w-full rounded-lg border px-3 py-2 font-mono text-sm"
                  style={{
                    borderColor: "var(--border)",
                    backgroundColor: "var(--surface)",
                    color: "var(--fg)",
                  }}
                />
              </div>

              <div className="space-y-1.5">
                <p className="text-xs font-medium" style={{ color: "var(--muted)" }}>
                  {dict.converter.presetsHeading}
                </p>
                <div className="flex flex-wrap gap-2">
                  {[
                    { iso: "2024-09-11", label: dict.converter.presetMeskerem2017 },
                    { iso: "2023-09-11", label: dict.converter.presetPagume2015 },
                    { iso: "2027-09-11", label: dict.converter.presetPagume2019 },
                    { iso: initialAddisDate, label: dict.converter.presetToday },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => handlePresetDate(preset.iso)}
                      className="rounded-lg border px-2.5 py-1.5 text-xs font-medium"
                      style={{
                        borderColor: "var(--border)",
                        backgroundColor: "var(--surface)",
                        color: "var(--fg)",
                      }}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              {canonicalDateState.valid ? (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div
                    className="rounded-lg border p-3"
                    style={{ borderColor: "var(--border)", backgroundColor: "var(--surface)" }}
                  >
                    <p className="text-xs" style={{ color: "var(--muted)" }}>
                      {dict.converter.gregorianOutputLabel}
                    </p>
                    <p data-testid="gregorian-output" className="mt-1 text-sm font-bold">
                      {canonicalDateState.gregorianText}
                    </p>
                  </div>
                  <div
                    className="rounded-lg border p-3"
                    style={{ borderColor: "var(--border)", backgroundColor: "var(--surface)" }}
                  >
                    <p className="text-xs" style={{ color: "var(--muted)" }}>
                      {dict.converter.ethiopianOutputLabel}
                    </p>
                    <p
                      data-testid="ethiopian-output"
                      className="mt-1 text-sm font-bold"
                      style={{ color: "var(--brand-accent-text)" }}
                    >
                      {canonicalDateState.ethiopianText}
                    </p>
                  </div>
                </div>
              ) : (
                <p role="alert" className="text-xs font-medium text-red-400">
                  {dict.converter.invalidDateError}
                </p>
              )}

              {/* Ethiopian -> Canonical Round-Trip */}
              <div className="border-t pt-4" style={{ borderColor: "var(--border)" }}>
                <p className="text-xs font-semibold">{dict.converter.ethiopianRoundTripHeading}</p>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  <div>
                    <label htmlFor="eth-year" className="block text-[11px]" style={{ color: "var(--muted)" }}>
                      {dict.converter.ethYearLabel}
                    </label>
                    <input
                      id="eth-year"
                      type="number"
                      min={1890}
                      max={2199}
                      value={ethYear}
                      onChange={(event) => setEthYear(Number.parseInt(event.target.value, 10) || 2017)}
                      className="mt-1 w-full rounded-lg border px-2.5 py-1.5 font-mono text-sm"
                      style={{
                        borderColor: "var(--border)",
                        backgroundColor: "var(--surface)",
                        color: "var(--fg)",
                      }}
                    />
                  </div>
                  <div>
                    <label htmlFor="eth-month" className="block text-[11px]" style={{ color: "var(--muted)" }}>
                      {dict.converter.ethMonthLabel}
                    </label>
                    <select
                      id="eth-month"
                      value={ethMonth}
                      onChange={(event) => setEthMonth(Number.parseInt(event.target.value, 10))}
                      className="mt-1 w-full rounded-lg border px-2 py-1.5 text-sm"
                      style={{
                        borderColor: "var(--border)",
                        backgroundColor: "var(--surface)",
                        color: "var(--fg)",
                      }}
                    >
                      {dict.months.ethiopian.map((monthName, idx) => (
                        <option key={monthName} value={idx + 1}>
                          {idx + 1}. {monthName}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="eth-day" className="block text-[11px]" style={{ color: "var(--muted)" }}>
                      {dict.converter.ethDayLabel}
                    </label>
                    <input
                      id="eth-day"
                      type="number"
                      min={1}
                      max={ethRoundTripState.maxDay}
                      value={Math.min(ethDay, ethRoundTripState.maxDay)}
                      onChange={(event) => setEthDay(Number.parseInt(event.target.value, 10) || 1)}
                      className="mt-1 w-full rounded-lg border px-2.5 py-1.5 font-mono text-sm"
                      style={{
                        borderColor: "var(--border)",
                        backgroundColor: "var(--surface)",
                        color: "var(--fg)",
                      }}
                    />
                  </div>
                </div>

                {ethRoundTripState.valid ? (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs" style={{ borderColor: "var(--border)", backgroundColor: "var(--surface)" }}>
                    <span>
                      {dict.converter.roundTripResultLabel}:{" "}
                      <strong data-testid="roundtrip-canonical" className="font-mono">
                        {ethRoundTripState.canonical}
                      </strong>{" "}
                      ({ethRoundTripState.formatted})
                    </span>
                    <span style={{ color: "var(--brand-accent-text)" }}>
                      {ethRoundTripState.isLeap
                        ? dict.converter.leapYearBadge
                        : dict.converter.standardYearBadge}
                    </span>
                  </div>
                ) : (
                  <p role="alert" className="mt-2 text-xs font-medium text-red-400">
                    {dict.converter.invalidDateError}
                  </p>
                )}
              </div>
            </div>

            {/* Clock Converter */}
            <div
              className="space-y-4 rounded-xl border p-4 sm:p-5"
              style={{ borderColor: "var(--border)", backgroundColor: "var(--surface-alt)" }}
            >
              <div>
                <h3 className="text-sm font-bold">{dict.converter.clockHeading}</h3>
                <label htmlFor="local-time-input" className="mt-2 block text-xs font-semibold">
                  {dict.converter.timeInputLabel}
                </label>
                <input
                  id="local-time-input"
                  type="time"
                  value={timeInput}
                  onChange={(event) => setTimeInput(event.target.value)}
                  className="mt-1.5 w-full rounded-lg border px-3 py-2 font-mono text-sm"
                  style={{
                    borderColor: "var(--border)",
                    backgroundColor: "var(--surface)",
                    color: "var(--fg)",
                  }}
                />
              </div>

              <div className="flex flex-wrap gap-2">
                {[
                  { value: "07:00", label: dict.converter.presetMorning7 },
                  { value: "12:00", label: dict.converter.presetNoon12 },
                  { value: "19:00", label: dict.converter.presetEvening19 },
                  { value: "00:00", label: dict.converter.presetMidnight00 },
                ].map((preset) => (
                  <button
                    key={preset.value}
                    type="button"
                    onClick={() => setTimeInput(preset.value)}
                    className="rounded-lg border px-2.5 py-1.5 text-xs font-medium"
                    style={{
                      borderColor: "var(--border)",
                      backgroundColor: "var(--surface)",
                      color: "var(--fg)",
                    }}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              {clockState.valid && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div
                    className="rounded-lg border p-3"
                    style={{ borderColor: "var(--border)", backgroundColor: "var(--surface)" }}
                  >
                    <p className="text-xs" style={{ color: "var(--muted)" }}>
                      {dict.converter.internationalOutputLabel}
                    </p>
                    <p data-testid="international-clock-output" className="mt-1 text-sm font-bold">
                      {clockState.international}
                    </p>
                  </div>
                  <div
                    className="rounded-lg border p-3"
                    style={{ borderColor: "var(--border)", backgroundColor: "var(--surface)" }}
                  >
                    <p className="text-xs" style={{ color: "var(--muted)" }}>
                      {dict.converter.ethiopianClockOutputLabel}
                    </p>
                    <p
                      data-testid="ethiopian-clock-output"
                      className="mt-1 text-sm font-bold"
                      style={{ color: "var(--brand-accent-text)" }}
                    >
                      {clockState.ethiopian}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Theme & Contrast Tokens */}
        <section
          id="theme-lab"
          aria-labelledby="theme-lab-heading"
          className="rounded-2xl border p-6"
          style={{ borderColor: "var(--border)", backgroundColor: "var(--surface)" }}
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 id="theme-lab-heading" className="flex items-center gap-2 text-lg font-bold sm:text-xl">
                <Palette className="h-5 w-5" style={{ color: "var(--brand-accent-text)" }} aria-hidden="true" />
                {dict.themeLab.heading}
              </h2>
              <p className="mt-1 text-xs sm:text-sm" style={{ color: "var(--muted)" }}>
                {dict.themeLab.subheading}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setHexDraft(DEFAULT_ACCENT_HEX);
                setHexError(null);
                updatePrefs({ accentColor: DEFAULT_ACCENT_HEX });
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold"
              style={{
                borderColor: "var(--border)",
                backgroundColor: "var(--surface-alt)",
                color: "var(--fg)",
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              {dict.themeLab.resetDefault}
            </button>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="space-y-4">
              <div>
                <p className="text-xs font-semibold" style={{ color: "var(--muted)" }}>
                  {dict.themeLab.accentLabel}
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {BRAND_PRESETS.map((preset) => {
                    const active = prefs.accentColor.toLowerCase() === preset.hex.toLowerCase();
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          setHexDraft(preset.hex);
                          setHexError(null);
                          updatePrefs({ accentColor: preset.hex });
                        }}
                        aria-pressed={active}
                        className={cn(
                          "inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold",
                        )}
                        style={{
                          borderColor: active ? "var(--brand-accent-text)" : "var(--border)",
                          backgroundColor: "var(--surface-alt)",
                          color: "var(--fg)",
                        }}
                      >
                        <span
                          className="h-3.5 w-3.5 rounded-full border border-black/20"
                          style={{ backgroundColor: preset.hex }}
                          aria-hidden="true"
                        />
                        {dict.themeLab.presets[preset.labelKey]}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label htmlFor="custom-hex-input" className="block text-xs font-semibold">
                  {dict.themeLab.customHexLabel}
                </label>
                <div className="mt-1.5 flex items-center gap-2">
                  <input
                    id="custom-hex-input"
                    type="text"
                    value={hexDraft}
                    onChange={(event) => setHexDraft(event.target.value)}
                    placeholder="#39ff14"
                    className="w-36 rounded-lg border px-3 py-2 font-mono text-sm"
                    style={{
                      borderColor: "var(--border)",
                      backgroundColor: "var(--surface-alt)",
                      color: "var(--fg)",
                    }}
                  />
                  <button
                    type="button"
                    onClick={handleApplyCustomHex}
                    className="rounded-lg px-4 py-2 text-xs font-bold"
                    style={{
                      backgroundColor: "var(--brand-accent)",
                      color: "var(--brand-accent-fg)",
                    }}
                  >
                    {dict.themeLab.applyHex}
                  </button>
                </div>
                {hexError && (
                  <p role="alert" className="mt-1.5 text-xs font-medium text-red-400">
                    {hexError}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <button
                  type="button"
                  className="rounded-xl px-4 py-2.5 text-xs font-bold shadow-xs"
                  style={{
                    backgroundColor: "var(--brand-accent)",
                    color: "var(--brand-accent-fg)",
                  }}
                >
                  {dict.themeLab.sampleButton}
                </button>
                <a
                  href="#overview"
                  className="text-xs font-semibold underline underline-offset-4"
                  style={{ color: "var(--brand-accent-text)" }}
                >
                  {dict.themeLab.sampleLinkText}
                </a>
              </div>
            </div>

            <div
              className="space-y-3 rounded-xl border p-4"
              style={{ borderColor: "var(--border)", backgroundColor: "var(--surface-alt)" }}
            >
              <p className="text-xs font-semibold">{dict.themeLab.contrastHeading}</p>
              <ul className="space-y-2 text-xs">
                {[
                  {
                    label: dict.themeLab.bodyContrastLabel,
                    ratio: tokens.contrastMetrics.bodyOnSurface,
                  },
                  {
                    label: dict.themeLab.buttonContrastLabel,
                    ratio: tokens.contrastMetrics.accentFgOnAccent,
                  },
                  {
                    label: dict.themeLab.linkContrastLabel,
                    ratio: tokens.contrastMetrics.accentTextOnSurface,
                  },
                ].map((metric) => (
                  <li
                    key={metric.label}
                    className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2"
                    style={{ borderColor: "var(--border)", backgroundColor: "var(--surface)" }}
                  >
                    <span>{metric.label}</span>
                    <span className="inline-flex items-center gap-2 font-mono font-bold">
                      {metric.ratio}:1
                      <span
                        className="rounded px-1.5 py-0.5 text-[10px]"
                        style={{
                          backgroundColor: "var(--brand-accent)",
                          color: "var(--brand-accent-fg)",
                        }}
                      >
                        {dict.themeLab.passBadge}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Foundation Environment Card */}
        <section
          id="system"
          aria-labelledby="system-heading"
          className="rounded-2xl border p-6"
          style={{ borderColor: "var(--border)", backgroundColor: "var(--surface)" }}
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 id="system-heading" className="flex items-center gap-2 text-lg font-bold">
                <ShieldCheck className="h-5 w-5" style={{ color: "var(--brand-accent-text)" }} aria-hidden="true" />
                {dict.system.heading}
              </h2>
              <p className="mt-1 text-xs" style={{ color: "var(--muted)" }}>
                {dict.system.subheading}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {envOk ? (
                <span
                  className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold"
                  style={{
                    backgroundColor: "var(--brand-accent)",
                    color: "var(--brand-accent-fg)",
                  }}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {dict.system.configuredBadge}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-3 py-1 text-xs font-bold text-amber-300">
                  <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                  {dict.system.actionNeededBadge}
                </span>
              )}
              <Link prefetch={false}
                href="/api/health"
                className="rounded-lg border px-3 py-1.5 text-xs font-semibold"
                style={{
                  borderColor: "var(--border)",
                  backgroundColor: "var(--surface-alt)",
                  color: "var(--brand-accent-text)",
                }}
              >
                {dict.system.healthLinkLabel}
              </Link>
            </div>
          </div>

          {envOk ? (
            <div className="mt-4 space-y-2 text-xs">
              <p className="font-medium" style={{ color: "var(--brand-accent-text)" }}>
                {dict.system.publicReadyText}
              </p>
              <p style={{ color: "var(--muted)" }}>
                <code className="font-mono">SUPABASE_SERVICE_ROLE_KEY</code> —{" "}
                {hasServiceRole ? dict.system.serviceRoleConfigured : dict.system.serviceRolePending}
              </p>
            </div>
          ) : (
            <div
              role="alert"
              className="mt-4 space-y-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5 text-xs"
            >
              <p className="font-semibold">{dict.system.missingText}</p>
              <ul className="list-disc space-y-1 pl-5">
                {envIssues.map((issue) => (
                  <li key={issue.key}>
                    <code className="font-mono font-bold">{issue.key}</code>: {issue.message}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div
            className="mt-4 flex items-center gap-2 rounded-xl border px-3 py-2 text-xs"
            style={{
              borderColor: "var(--border)",
              backgroundColor: "var(--surface-alt)",
              color: "var(--muted)",
            }}
          >
            <Server className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{dict.system.portsLabel}</span>
          </div>
        </section>
      </main>

      <footer className="border-t" style={{ borderColor: "var(--border)", backgroundColor: "var(--surface)" }}>
        <div
          className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-4 text-xs sm:px-6"
          style={{ color: "var(--muted)" }}
        >
          <span>{dict.system.footerLeft}</span>
          <span>{dict.system.footerRight}</span>
        </div>
      </footer>
    </div>
  );
}
