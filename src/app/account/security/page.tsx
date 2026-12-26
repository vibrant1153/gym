import { cookies } from "next/headers";
import Link from "next/link";
import { AuthHeader } from "@/components/auth/AuthHeader";
import { CredentialRotationForm } from "@/components/auth/CredentialRotationForm";
import { LogoutButton } from "@/components/auth/LogoutButton";
import { getRoleHomePath, requireAuthenticatedPage } from "@/lib/auth/session";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { parsePreferencesCookie, PREFERENCES_COOKIE_NAME } from "@/lib/preferences";

export const dynamic = "force-dynamic";

export default async function AccountSecurityPage() {
  const identity = await requireAuthenticatedPage();
  const cookieStore = await cookies();
  const prefs = parsePreferencesCookie(cookieStore.get(PREFERENCES_COOKIE_NAME)?.value);
  const dict = getDictionary(prefs.locale);

  return (
    <div className="flex min-h-screen flex-col">
      <AuthHeader initialPrefs={prefs} role={identity.role} />
      <main id="main-content" className="mx-auto w-full max-w-2xl flex-1 space-y-6 px-4 py-8 sm:px-6">
      <div
        className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border p-6"
        style={{ borderColor: "var(--border)", backgroundColor: "var(--surface)" }}
      >
        <div>
          <h1 className="text-xl font-extrabold sm:text-2xl">{dict.auth.securityTitle}</h1>
          <p className="mt-1 text-xs sm:text-sm" style={{ color: "var(--muted)" }}>
            {dict.auth.securitySubtitle}
          </p>
          <p className="mt-2 font-mono text-xs" style={{ color: "var(--brand-accent-text)" }}>
            {identity.phoneE164} · {identity.role}
          </p>
        </div>
        <LogoutButton label={dict.auth.logoutButton} />
      </div>

      <section
        className="rounded-2xl border p-6"
        style={{ borderColor: "var(--border)", backgroundColor: "var(--surface)" }}
      >
        <CredentialRotationForm locale={prefs.locale} role={identity.role} />
      </section>

      <div className="flex items-center gap-4 text-xs">
        <Link
          href={getRoleHomePath(identity.role)}
          className="font-semibold underline underline-offset-4"
          style={{ color: "var(--brand-accent-text)" }}
        >
          {identity.role === "admin" ? dict.auth.adminLink : dict.auth.portalLink}
        </Link>
        <Link href="/" className="font-semibold underline underline-offset-4" style={{ color: "var(--muted)" }}>
          {dict.auth.backHome}
        </Link>
      </div>
    </main>
    </div>
  );
}
