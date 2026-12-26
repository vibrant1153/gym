"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, Phone } from "lucide-react";
import { tryNormalizeEthiopianMobile } from "@/lib/auth/phone";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/types";

interface LoginFormProps {
  locale: Locale;
  rotatedNotice: boolean;
}

export function LoginForm({ locale, rotatedNotice }: LoginFormProps) {
  const dict = getDictionary(locale);
  const router = useRouter();

  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const normalized = tryNormalizeEthiopianMobile(phone);
    if (!normalized.ok) {
      setError("Enter a valid Ethiopian mobile number (09... or +2519...).");
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, password }),
      });

      const data = (await response.json()) as {
        ok: boolean;
        error?: string;
        redirectTo?: string;
      };

      if (!response.ok || !data.ok) {
        const unavailable = {
          en: "Sign-in is temporarily unavailable. Please contact reception.",
          am: "ለጊዜው መግባት አይቻልም። እባክዎ የመቀበያ ሠራተኛውን ያነጋግሩ።",
          om: "Yeroo ammaa seenuun hin danda’amu. Maaloo simannaa qunnamaa.",
        };
        setError(response.status === 503 ? unavailable[locale] : data.error ?? "Login failed.");
        setSubmitting(false);
        return;
      }

      router.push(data.redirectTo ?? "/portal");
      router.refresh();
    } catch {
      setError("Network error while signing in.");
      setSubmitting(false);
    }
  }

  return (
    <div className="flex flex-col justify-center p-6 sm:p-10">
      <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">{dict.auth.loginTitle}</h1>
      <p className="mt-2 text-xs leading-5 sm:text-sm" style={{ color: "var(--muted)" }}>
        {dict.auth.loginSubtitle}
      </p>

      {rotatedNotice && (
        <p
          role="status"
          className="mt-4 rounded-xl border px-3.5 py-2.5 text-xs font-medium"
          style={{
            borderColor: "var(--brand-accent-text)",
            backgroundColor: "var(--surface-alt)",
            color: "var(--brand-accent-text)",
          }}
        >
          {dict.auth.rotatedNotice}
        </p>
      )}

      {error && (
        <p
          role="alert"
          data-testid="login-error"
          className="mt-4 rounded-xl border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-xs font-medium text-red-400"
        >
          {error}
        </p>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label htmlFor="login-phone" className="flex items-center gap-1.5 text-xs font-semibold">
            <Phone className="h-3.5 w-3.5" aria-hidden="true" />
            {dict.auth.phoneLabel}
          </label>
          <input
            id="login-phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            required
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            placeholder={dict.auth.phonePlaceholder}
            className="mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm"
            style={{
              borderColor: "var(--border)",
              backgroundColor: "var(--surface-alt)",
              color: "var(--fg)",
            }}
          />
        </div>

        <div>
          <label htmlFor="login-password" className="flex items-center gap-1.5 text-xs font-semibold">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            {dict.auth.passwordLabel}
          </label>
          <input
            id="login-password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm"
            style={{
              borderColor: "var(--border)",
              backgroundColor: "var(--surface-alt)",
              color: "var(--fg)",
            }}
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-[2px] px-4 py-3 text-sm font-bold uppercase tracking-wider transition-transform duration-150 hover:-translate-y-0.5 disabled:opacity-60"
          style={{
            backgroundColor: "var(--brand-accent)",
            color: "var(--brand-accent-fg)",
          }}
        >
          {submitting ? dict.auth.signingIn : dict.auth.signInButton}
        </button>
      </form>

      <div
        className="mt-6 flex items-center justify-between border-t pt-4 text-xs"
        style={{ borderColor: "var(--border)" }}
      >
        <Link
          href="/"
          className="font-semibold underline underline-offset-4"
          style={{ color: "var(--brand-accent-text)" }}
        >
          {dict.auth.backHome}
        </Link>
        <span style={{ color: "var(--muted)" }}>{dict.landing.brandName}</span>
      </div>
    </div>
  );
}
