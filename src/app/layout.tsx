import "./dashboard.css";
import "@/components/landing/club.css";
import "@/components/landing/club-pages.css";
import { GymProvider } from "@/components/GymProvider";
import { publicGym } from "@/lib/gym-store";
import type { CSSProperties } from "react";
import type { Metadata } from "next";
import { Anton, Barlow_Condensed, Inter, Noto_Sans_Ethiopic } from "next/font/google";
import { cookies } from "next/headers";
import { resolveThemeTokens } from "@/lib/branding/tokens";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { parsePreferencesCookie, PREFERENCES_COOKIE_NAME } from "@/lib/preferences";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const anton = Anton({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-anton",
  display: "swap",
});

const barlowCondensed = Barlow_Condensed({
  weight: ["600", "700"],
  subsets: ["latin"],
  variable: "--font-barlow-condensed",
  display: "swap",
});

const notoSansEthiopic = Noto_Sans_Ethiopic({
  weight: ["400", "500", "600", "700"],
  subsets: ["ethiopic"],
  variable: "--font-ethiopic",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Addis Iron Club — Strength, Coaching & Community",
  description:
    "Athletic fitness training club in Addis Ababa with bilingual English, Amharic, and Afaan Oromoo support.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const prefs = parsePreferencesCookie(cookieStore.get(PREFERENCES_COOKIE_NAME)?.value);
  const gym=await publicGym();
  const tokens = resolveThemeTokens(prefs.theme, gym?.color ?? prefs.accentColor);
  const dict = getDictionary(prefs.locale);

  return (
    <html
      data-scroll-behavior="smooth"
      lang={prefs.locale}
      data-theme={prefs.theme}
      className={`${inter.variable} ${anton.variable} ${barlowCondensed.variable} ${notoSansEthiopic.variable}`}
      style={tokens.cssVariables as CSSProperties}
    >
      <body className="antialiased min-h-screen flex flex-col">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-sm focus:px-4 focus:py-2 focus:text-sm focus:font-semibold"
          style={{
            backgroundColor: "var(--brand-accent)",
            color: "var(--brand-accent-fg)",
          }}
        >
          {dict.nav.skipToMain}
        </a>
        <GymProvider gym={gym}>{children}</GymProvider>
      </body>
    </html>
  );
}
