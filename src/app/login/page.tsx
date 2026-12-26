import { cookies } from "next/headers";
import Image from "next/image";
import { redirect } from "next/navigation";
import { AuthHeader } from "@/components/auth/AuthHeader";
import { LoginForm } from "@/components/auth/LoginForm";
import { getAuthenticatedIdentity, getRoleHomePath } from "@/lib/auth/session";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getSiteMediaConfig } from "@/lib/media/store";
import { parsePreferencesCookie, PREFERENCES_COOKIE_NAME } from "@/lib/preferences";

export const dynamic = "force-dynamic";

interface LoginPageProps {
  searchParams: Promise<{ rotated?: string }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const identity = await getAuthenticatedIdentity();
  if (identity) {
    redirect(getRoleHomePath(identity.role));
  }

  const cookieStore = await cookies();
  const prefs = parsePreferencesCookie(cookieStore.get(PREFERENCES_COOKIE_NAME)?.value);
  const dict = getDictionary(prefs.locale);
  const resolvedParams = await searchParams;

  const mediaItems = await getSiteMediaConfig();
  const loginPanel =
    mediaItems.find((item) => item.placement === "login" && item.isActive) ?? mediaItems[0];

  return (
    <div className="flex min-h-screen flex-col">
      <AuthHeader initialPrefs={prefs} role={null} />
      <main id="main-content" className="mx-auto flex w-full max-w-6xl flex-1 items-center px-5 py-8 sm:px-8 sm:py-12">
        <div
          className="grid w-full grid-cols-1 overflow-hidden rounded-[2px] border shadow-2xl lg:grid-cols-12"
          style={{ borderColor: "var(--border)", backgroundColor: "var(--surface)" }}
        >
          {loginPanel && (
            <div className="relative h-64 overflow-hidden sm:h-80 lg:col-span-6 lg:h-auto lg:min-h-[540px]">
              <Image
                src={loginPanel.imageUrl}
                alt={loginPanel.alt[prefs.locale]}
                fill
                unoptimized
                priority
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover object-[50%_20%]"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0"
                style={{
                  background:
                    "linear-gradient(180deg, rgba(5,7,6,0.18) 0%, rgba(5,7,6,0.90) 100%)",
                }}
              />
              <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8">
                <span
                  className="inline-flex items-center px-3 py-1 text-[11px] font-bold uppercase tracking-wider"
                  style={{
                    backgroundColor: "var(--brand-accent)",
                    color: "var(--brand-accent-fg)",
                  }}
                >
                  {dict.landing.brandName}
                </span>
                <h2 className="font-display mt-3 text-3xl leading-tight text-white sm:text-4xl">
                  <span className="block">{loginPanel.title[prefs.locale]}</span>
                  <span className="block" style={{ color: "var(--brand-accent)" }}>
                    {loginPanel.highlight[prefs.locale]}
                  </span>
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-zinc-200">
                  {loginPanel.subtitle[prefs.locale]}
                </p>
              </div>
            </div>
          )}

          <div className={loginPanel ? "lg:col-span-6" : "lg:col-span-12"}>
            <LoginForm locale={prefs.locale} rotatedNotice={resolvedParams.rotated === "1"} />
          </div>
        </div>
      </main>
    </div>
  );
}
