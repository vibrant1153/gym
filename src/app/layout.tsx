import type { CSSProperties } from "react";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import "@fontsource/plus-jakarta-sans/400.css";
import "@fontsource/plus-jakarta-sans/500.css";
import "@fontsource/plus-jakarta-sans/600.css";
import "@fontsource/plus-jakarta-sans/700.css";
import "@fontsource/noto-sans-ethiopic/400.css";
import "@fontsource/noto-sans-ethiopic/500.css";
import "@fontsource/noto-sans-ethiopic/600.css";
import "@fontsource/noto-sans-ethiopic/700.css";
import { resolveThemeTokens } from "@/lib/branding/tokens";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { parsePreferencesCookie, PREFERENCES_COOKIE_NAME } from "@/lib/preferences";
import "./globals.css";

export const metadata: Metadata = {
  title: "Gym Platform — Branding & Ethiopian Localization",
  description:
    "Black and neon green design tokens, accessible theme switching, and Ethiopian calendar, clock, and tri-lingual localization.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const prefs = parsePreferencesCookie(cookieStore.get(PREFERENCES_COOKIE_NAME)?.value);
  const tokens = resolveThemeTokens(prefs.theme, prefs.accentColor);
  const dict = getDictionary(prefs.locale);

  return (
    <html
      lang={prefs.locale}
      data-theme={prefs.theme}
      style={tokens.cssVariables as CSSProperties}
    >
      <body className="antialiased min-h-screen flex flex-col">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:px-4 focus:py-2 focus:text-sm focus:font-semibold"
          style={{
            backgroundColor: "var(--brand-accent)",
            color: "var(--brand-accent-fg)",
          }}
        >
          {dict.nav.skipToMain}
        </a>
        {children}
      </body>
    </html>
  );
}
