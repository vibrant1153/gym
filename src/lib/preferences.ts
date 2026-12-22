import { z } from "zod";
import { DEFAULT_ACCENT_HEX, DEFAULT_THEME_MODE, normalizeHexColor, type ThemeMode } from "@/lib/branding/tokens";
import type { CalendarSystem } from "@/lib/ethiopia/calendar";
import type { ClockSystem } from "@/lib/ethiopia/clock";
import { DEFAULT_LOCALE } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/types";

export const PREFERENCES_COOKIE_NAME = "gym_prefs";

export interface UserPreferences {
  locale: Locale;
  theme: ThemeMode;
  calendar: CalendarSystem;
  clock: ClockSystem;
  accentColor: string;
}

export const DEFAULT_PREFERENCES: UserPreferences = {
  locale: DEFAULT_LOCALE,
  theme: DEFAULT_THEME_MODE,
  calendar: "gregorian",
  clock: "international",
  accentColor: DEFAULT_ACCENT_HEX,
};

const preferencesSchema = z.object({
  locale: z.enum(["en", "am", "om"]).catch(DEFAULT_PREFERENCES.locale),
  theme: z.enum(["dark", "light"]).catch(DEFAULT_PREFERENCES.theme),
  calendar: z.enum(["gregorian", "ethiopian"]).catch(DEFAULT_PREFERENCES.calendar),
  clock: z.enum(["international", "ethiopian"]).catch(DEFAULT_PREFERENCES.clock),
  accentColor: z
    .string()
    .transform((val) => normalizeHexColor(val) ?? DEFAULT_PREFERENCES.accentColor)
    .catch(DEFAULT_PREFERENCES.accentColor),
});

/** Parse serialized preferences cookie value safely, falling back to defaults. */
export function parsePreferencesCookie(raw: string | undefined | null): UserPreferences {
  if (!raw) {
    return { ...DEFAULT_PREFERENCES };
  }

  try {
    const decoded = raw.startsWith("%7B") ? decodeURIComponent(raw) : raw;
    const parsed = JSON.parse(decoded) as unknown;
    const result = preferencesSchema.safeParse(parsed);
    if (result.success) {
      return result.data;
    }
  } catch {
    // Ignore malformed cookie and use safe defaults
  }

  return { ...DEFAULT_PREFERENCES };
}

export function serializePreferencesCookie(prefs: UserPreferences): string {
  const safe = preferencesSchema.parse(prefs);
  return encodeURIComponent(JSON.stringify(safe));
}
