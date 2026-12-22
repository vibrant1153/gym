import {
  canonicalToEthiopian,
  parseCanonicalDate,
  type CalendarSystem,
} from "@/lib/ethiopia/calendar";
import {
  formatTime24,
  localToEthiopianClock,
  type ClockSystem,
  type LocalTimeParts,
} from "@/lib/ethiopia/clock";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/types";

/** Format a canonical YYYY-MM-DD date in the requested calendar system and locale. */
export function formatDateForDisplay(
  isoDate: string,
  calendar: CalendarSystem,
  locale: Locale,
): string {
  const dict = getDictionary(locale);

  if (calendar === "gregorian") {
    const greg = parseCanonicalDate(isoDate);
    const monthName = dict.months.gregorian[greg.month - 1] ?? String(greg.month);
    return `${monthName} ${greg.day}, ${greg.year}`;
  }

  const eth = canonicalToEthiopian(isoDate);
  const monthName = dict.months.ethiopian[eth.month - 1] ?? String(eth.month);
  return `${monthName} ${eth.day}, ${eth.year}`;
}

/** Format a 24-hour Addis Ababa local time in either International or Ethiopian clock display. */
export function formatClockForDisplay(
  time: LocalTimeParts,
  clock: ClockSystem,
  locale: Locale,
): string {
  const dict = getDictionary(locale);
  const eth = localToEthiopianClock(time);
  const periodLabel = dict.dayPeriods[eth.period];

  if (clock === "international") {
    const hhmm = formatTime24(time);
    if (eth.isMidnight) {
      return `${hhmm} (${dict.dayPeriods.midnightNote})`;
    }
    if (eth.isNoon) {
      return `${hhmm} (${dict.dayPeriods.noonNote})`;
    }
    return `${hhmm} · ${periodLabel}`;
  }

  const mm = String(eth.minute).padStart(2, "0");
  const base = `${eth.hour12}:${mm} ${periodLabel}`;
  if (eth.isMidnight) {
    return `${base} (${dict.dayPeriods.midnightNote})`;
  }
  return base;
}
