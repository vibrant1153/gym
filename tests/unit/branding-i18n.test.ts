import { describe, expect, it } from "vitest";
import {
  DEFAULT_ACCENT_HEX,
  resolveThemeTokens,
} from "@/lib/branding/tokens";
import { DICTIONARIES, SUPPORTED_LOCALES } from "@/lib/i18n/dictionaries";
import {
  DEFAULT_PREFERENCES,
  parsePreferencesCookie,
  serializePreferencesCookie,
} from "@/lib/preferences";

describe("Brand design tokens & contrast", () => {
  it("uses black and neon green defaults with WCAG AA readable contrast", () => {
    const dark = resolveThemeTokens("dark");
    expect(dark.bgHex).toBe("#050706");
    expect(dark.accentHex).toBe(DEFAULT_ACCENT_HEX);
    expect(dark.contrastMetrics.bodyOnSurface).toBeGreaterThanOrEqual(4.5);
    expect(dark.contrastMetrics.accentFgOnAccent).toBeGreaterThanOrEqual(4.5);
    expect(dark.contrastMetrics.accentTextOnSurface).toBeGreaterThanOrEqual(4.5);

    const light = resolveThemeTokens("light", DEFAULT_ACCENT_HEX);
    expect(light.contrastMetrics.bodyOnSurface).toBeGreaterThanOrEqual(4.5);
    expect(light.contrastMetrics.accentFgOnAccent).toBeGreaterThanOrEqual(4.5);
    expect(light.contrastMetrics.accentTextOnSurface).toBeGreaterThanOrEqual(4.5);
  });

  it("adjusts extreme bright or dark custom owner colors to maintain >= 4.5:1 contrast", () => {
    const brightYellowOnLight = resolveThemeTokens("light", "#ffff00");
    expect(brightYellowOnLight.contrastMetrics.accentTextOnSurface).toBeGreaterThanOrEqual(4.5);
    expect(brightYellowOnLight.contrastMetrics.accentFgOnAccent).toBeGreaterThanOrEqual(4.5);

    const darkNavyOnDark = resolveThemeTokens("dark", "#0f172a");
    expect(darkNavyOnDark.contrastMetrics.accentTextOnSurface).toBeGreaterThanOrEqual(4.5);
    expect(darkNavyOnDark.contrastMetrics.accentFgOnAccent).toBeGreaterThanOrEqual(4.5);
  });
});

describe("Translations & preference persistence", () => {
  it("provides complete translations for en, am, om and flags non-English copy for native review", () => {
    for (const locale of SUPPORTED_LOCALES) {
      const dict = DICTIONARIES[locale];
      expect(dict.months.gregorian).toHaveLength(12);
      expect(dict.months.ethiopian).toHaveLength(13);
      expect(dict.hero.title.trim().length).toBeGreaterThan(0);
      expect(dict.converter.heading.trim().length).toBeGreaterThan(0);
    }

    expect(DICTIONARIES.en.meta.reviewStatus).toBe("verified_source");
    expect(DICTIONARIES.am.meta.reviewStatus).toBe("needs_native_review");
    expect(DICTIONARIES.om.meta.reviewStatus).toBe("needs_native_review");
  });

  it("round-trips serialized preferences and falls back safely on malformed input", () => {
    expect(DEFAULT_PREFERENCES.theme).toBe("light");
    const custom = {
      locale: "om" as const,
      theme: "dark" as const,
      calendar: "ethiopian" as const,
      clock: "ethiopian" as const,
      accentColor: "#06b6d4",
    };

    const cookie = serializePreferencesCookie(custom);
    expect(parsePreferencesCookie(cookie)).toEqual(custom);
    expect(parsePreferencesCookie("{broken-json")).toEqual(DEFAULT_PREFERENCES);
    expect(parsePreferencesCookie(undefined)).toEqual(DEFAULT_PREFERENCES);
  });
});
