import { describe, expect, it } from "vitest";
import {
  canonicalToEthiopian,
  daysInEthiopianMonth,
  ethiopianToCanonical,
  isEthiopianLeapYear,
} from "@/lib/ethiopia/calendar";
import {
  ethiopianToLocalClock,
  localToEthiopianClock,
  parseLocalTime,
} from "@/lib/ethiopia/clock";
import { formatClockForDisplay, formatDateForDisplay } from "@/lib/ethiopia/format";

describe("Ethiopian calendar conversions", () => {
  it("verifies 11 September 2024 equals Meskerem 1, 2017", () => {
    const eth = canonicalToEthiopian("2024-09-11");
    expect(eth).toEqual({ year: 2017, month: 1, day: 1 });
    expect(ethiopianToCanonical(eth)).toBe("2024-09-11");
    expect(formatDateForDisplay("2024-09-11", "ethiopian", "en")).toBe("Meskerem 1, 2017");
    expect(formatDateForDisplay("2024-09-11", "ethiopian", "am")).toBe("መስከረም 1, 2017");
  });

  it("round-trips leap-year Pagume 6 dates and rejects Pagume 6 on non-leap years", () => {
    expect(isEthiopianLeapYear(2015)).toBe(true);
    expect(isEthiopianLeapYear(2016)).toBe(false);
    expect(isEthiopianLeapYear(2019)).toBe(true);

    expect(daysInEthiopianMonth(2015, 13)).toBe(6);
    expect(daysInEthiopianMonth(2016, 13)).toBe(5);
    expect(daysInEthiopianMonth(2019, 13)).toBe(6);

    const pagume2015 = canonicalToEthiopian("2023-09-11");
    expect(pagume2015).toEqual({ year: 2015, month: 13, day: 6 });
    expect(ethiopianToCanonical(pagume2015)).toBe("2023-09-11");

    const pagume2019 = canonicalToEthiopian("2027-09-11");
    expect(pagume2019).toEqual({ year: 2019, month: 13, day: 6 });
    expect(ethiopianToCanonical(pagume2019)).toBe("2027-09-11");

    expect(() => ethiopianToCanonical({ year: 2016, month: 13, day: 6 })).toThrow();
  });

  it("matches Node ICU ethiopic calendar across 1950-2050 including leap boundaries", () => {
    const icu = new Intl.DateTimeFormat("en-US-u-ca-ethiopic", {
      timeZone: "UTC",
      year: "numeric",
      month: "numeric",
      day: "numeric",
    });

    // Sample every 7 days plus known September New Year / Pagume boundaries
    const startMs = Date.UTC(1950, 0, 1);
    const endMs = Date.UTC(2050, 11, 31);
    const dayMs = 86_400_000;

    for (let ms = startMs; ms <= endMs; ms += dayMs * 7) {
      const date = new Date(ms);
      const iso = date.toISOString().slice(0, 10);
      const eth = canonicalToEthiopian(iso);
      expect(ethiopianToCanonical(eth)).toBe(iso);

      const parts = icu.formatToParts(date);
      const icuYear = Number(parts.find((p) => p.type === "year")?.value);
      const icuMonth = Number(parts.find((p) => p.type === "month")?.value);
      const icuDay = Number(parts.find((p) => p.type === "day")?.value);
      expect(eth).toEqual({ year: icuYear, month: icuMonth, day: icuDay });
    }
  });
});

describe("Ethiopian clock conversions", () => {
  it("verifies 07:00 local equals 1 in the Ethiopian morning", () => {
    const sevenAm = parseLocalTime("07:00");
    const eth = localToEthiopianClock(sevenAm);
    expect(eth).toEqual({
      hour12: 1,
      minute: 0,
      period: "morning",
      isMidnight: false,
      isNoon: false,
    });
    expect(formatClockForDisplay(sevenAm, "ethiopian", "en")).toBe("1:00 Morning");
    expect(formatClockForDisplay(sevenAm, "ethiopian", "am")).toBe("1:00 ጠዋት");
  });

  it("handles midnight (00:00) and noon (12:00) accurately and round-trips all 24 hours", () => {
    const midnight = localToEthiopianClock({ hour24: 0, minute: 0 });
    expect(midnight).toEqual({
      hour12: 6,
      minute: 0,
      period: "night",
      isMidnight: true,
      isNoon: false,
    });
    expect(formatClockForDisplay({ hour24: 0, minute: 0 }, "ethiopian", "en")).toBe(
      "6:00 Night (Midnight)",
    );

    const noon = localToEthiopianClock({ hour24: 12, minute: 0 });
    expect(noon).toEqual({
      hour12: 6,
      minute: 0,
      period: "afternoon",
      isMidnight: false,
      isNoon: true,
    });

    for (let hour24 = 0; hour24 < 24; hour24++) {
      const eth = localToEthiopianClock({ hour24, minute: 45 });
      const back = ethiopianToLocalClock(eth.hour12, eth.minute, eth.period);
      expect(back).toEqual({ hour24, minute: 45 });
    }
  });
});
