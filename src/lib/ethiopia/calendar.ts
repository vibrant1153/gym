export type CalendarSystem = "gregorian" | "ethiopian";

/** Canonical internal date string in ISO 8601 format (YYYY-MM-DD). */
export type CanonicalDateString = `${number}-${string}-${string}`;

export interface GregorianDateParts {
  year: number;
  month: number; // 1..12
  day: number; // 1..31
}

export interface EthiopianDateParts {
  year: number;
  month: number; // 1..13 (13 = Pagume)
  day: number; // 1..30 (or 1..5 / 1..6 for Pagume)
}

/**
 * Ethiopian Calendar epoch as Julian Day Number:
 * Meskerem 1, 1 EC = Julian 29 August 8 CE = Gregorian 27 August 8 CE = JDN 1724221.
 */
const ETHIOPIAN_EPOCH_JDN = 1724221;
const ADDIS_ABABA_TIME_ZONE = "Africa/Addis_Ababa";
const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isGregorianLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/** Ethiopian calendar adds a 6th Pagume day when year % 4 === 3 (every 4 years without century exceptions). */
export function isEthiopianLeapYear(year: number): boolean {
  return ((year % 4) + 4) % 4 === 3;
}

export function daysInGregorianMonth(year: number, month: number): number {
  if (month === 2) {
    return isGregorianLeapYear(year) ? 29 : 28;
  }
  if (month === 4 || month === 6 || month === 9 || month === 11) {
    return 30;
  }
  if (month >= 1 && month <= 12) {
    return 31;
  }
  throw new RangeError(`Invalid Gregorian month: ${month}`);
}

export function daysInEthiopianMonth(year: number, month: number): number {
  if (month >= 1 && month <= 12) {
    return 30;
  }
  if (month === 13) {
    return isEthiopianLeapYear(year) ? 6 : 5;
  }
  throw new RangeError(`Invalid Ethiopian month: ${month}`);
}

export function validateGregorianDate(parts: GregorianDateParts): void {
  const { year, month, day } = parts;
  if (!Number.isInteger(year) || year < 1900 || year > 2199) {
    throw new RangeError(`Gregorian year out of supported range (1900..2199): ${year}`);
  }
  if (!Number.isInteger(month) || month < 1 || month > 12) {
    throw new RangeError(`Invalid Gregorian month: ${month}`);
  }
  const maxDay = daysInGregorianMonth(year, month);
  if (!Number.isInteger(day) || day < 1 || day > maxDay) {
    throw new RangeError(`Invalid Gregorian day ${day} for ${year}-${month} (max ${maxDay})`);
  }
}

export function validateEthiopianDate(parts: EthiopianDateParts): void {
  const { year, month, day } = parts;
  if (!Number.isInteger(year) || year < 1890 || year > 2199) {
    throw new RangeError(`Ethiopian year out of supported range (1890..2199): ${year}`);
  }
  if (!Number.isInteger(month) || month < 1 || month > 13) {
    throw new RangeError(`Invalid Ethiopian month: ${month}`);
  }
  const maxDay = daysInEthiopianMonth(year, month);
  if (!Number.isInteger(day) || day < 1 || day > maxDay) {
    throw new RangeError(`Invalid Ethiopian day ${day} for ${year}-${month} (max ${maxDay})`);
  }
}

/** Parse canonical YYYY-MM-DD into validated Gregorian parts. */
export function parseCanonicalDate(isoDate: string): GregorianDateParts {
  const match = ISO_DATE_PATTERN.exec(isoDate.trim());
  if (!match) {
    throw new RangeError(`Invalid canonical ISO date (expected YYYY-MM-DD): ${isoDate}`);
  }

  const parts: GregorianDateParts = {
    year: Number.parseInt(match[1]!, 10),
    month: Number.parseInt(match[2]!, 10),
    day: Number.parseInt(match[3]!, 10),
  };
  validateGregorianDate(parts);
  return parts;
}

export function formatCanonicalDate(parts: GregorianDateParts): CanonicalDateString {
  validateGregorianDate(parts);
  const y = String(parts.year).padStart(4, "0");
  const m = String(parts.month).padStart(2, "0");
  const d = String(parts.day).padStart(2, "0");
  return `${y}-${m}-${d}` as CanonicalDateString;
}

/** Convert Gregorian date to integer Julian Day Number (Fliegel–Van Flandern). */
export function gregorianToJdn(parts: GregorianDateParts): number {
  validateGregorianDate(parts);
  const { year, month, day } = parts;
  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  return (
    day +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045
  );
}

/** Convert integer Julian Day Number to Gregorian date parts. */
export function jdnToGregorian(jdn: number): GregorianDateParts {
  const a = jdn + 32044;
  const b = Math.floor((4 * a + 3) / 146097);
  const c = a - Math.floor((146097 * b) / 4);
  const d = Math.floor((4 * c + 3) / 1461);
  const e = c - Math.floor((1461 * d) / 4);
  const m = Math.floor((5 * e + 2) / 153);

  const day = e - Math.floor((153 * m + 2) / 5) + 1;
  const month = m + 3 - 12 * Math.floor(m / 10);
  const year = 100 * b + d - 4800 + Math.floor(m / 10);

  return { year, month, day };
}

/** Convert Ethiopian date to integer Julian Day Number. */
export function ethiopianToJdn(parts: EthiopianDateParts): number {
  validateEthiopianDate(parts);
  const { year, month, day } = parts;
  return (
    ETHIOPIAN_EPOCH_JDN +
    365 * (year - 1) +
    Math.floor(year / 4) +
    30 * (month - 1) +
    (day - 1)
  );
}

/** Convert integer Julian Day Number to Ethiopian date parts. */
export function jdnToEthiopian(jdn: number): EthiopianDateParts {
  // Align 4-year cycle so year % 4 === 3 (leap year) falls on the final year of each 1461-day cycle.
  const offset = jdn - ETHIOPIAN_EPOCH_JDN + 365;
  const cycles = Math.floor(offset / 1461);
  const r = offset % 1461;
  const n = (r % 365) + 365 * Math.floor(r / 1460);

  const year = 4 * cycles + Math.floor(r / 365) - Math.floor(r / 1460);
  const month = Math.floor(n / 30) + 1;
  const day = (n % 30) + 1;

  return { year, month, day };
}

/** Convert a canonical ISO YYYY-MM-DD date to Ethiopian calendar parts. */
export function canonicalToEthiopian(isoDate: string): EthiopianDateParts {
  const greg = parseCanonicalDate(isoDate);
  return jdnToEthiopian(gregorianToJdn(greg));
}

/** Convert Ethiopian calendar parts to canonical ISO YYYY-MM-DD date. */
export function ethiopianToCanonical(parts: EthiopianDateParts): CanonicalDateString {
  const greg = jdnToGregorian(ethiopianToJdn(parts));
  return formatCanonicalDate(greg);
}

/** Derive the canonical Addis Ababa local date (YYYY-MM-DD) for any instant. */
export function getAddisCanonicalDate(instant: Date = new Date()): CanonicalDateString {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: ADDIS_ABABA_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return formatter.format(instant) as CanonicalDateString;
}
