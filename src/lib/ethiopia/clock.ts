export type ClockSystem = "international" | "ethiopian";

export type DayPeriodKey = "night" | "morning" | "afternoon" | "evening";

export interface LocalTimeParts {
  hour24: number; // 0..23
  minute: number; // 0..59
}

export interface EthiopianClockParts {
  hour12: number; // 1..12
  minute: number; // 0..59
  period: DayPeriodKey;
  isMidnight: boolean;
  isNoon: boolean;
}

const TIME_PATTERN = /^(\d{1,2}):(\d{2})$/;
const ADDIS_ABABA_TIME_ZONE = "Africa/Addis_Ababa";

export function validateLocalTime(parts: LocalTimeParts): void {
  if (!Number.isInteger(parts.hour24) || parts.hour24 < 0 || parts.hour24 > 23) {
    throw new RangeError(`Invalid 24-hour value (0..23): ${parts.hour24}`);
  }
  if (!Number.isInteger(parts.minute) || parts.minute < 0 || parts.minute > 59) {
    throw new RangeError(`Invalid minute value (0..59): ${parts.minute}`);
  }
}

export function parseLocalTime(value: string): LocalTimeParts {
  const match = TIME_PATTERN.exec(value.trim());
  if (!match) {
    throw new RangeError(`Invalid time format (expected HH:MM): ${value}`);
  }
  const parts: LocalTimeParts = {
    hour24: Number.parseInt(match[1]!, 10),
    minute: Number.parseInt(match[2]!, 10),
  };
  validateLocalTime(parts);
  return parts;
}

export function formatTime24(parts: LocalTimeParts): string {
  validateLocalTime(parts);
  return `${String(parts.hour24).padStart(2, "0")}:${String(parts.minute).padStart(2, "0")}`;
}

export function getDayPeriod(hour24: number): DayPeriodKey {
  if (hour24 >= 6 && hour24 <= 11) return "morning";
  if (hour24 >= 12 && hour24 <= 17) return "afternoon";
  if (hour24 >= 18 && hour24 <= 23) return "evening";
  return "night";
}

/**
 * Convert 24-hour Addis Ababa local time into Ethiopian 12-hour clock time.
 *
 * Examples:
 * - 06:00 -> 12:00 morning
 * - 07:00 -> 1:00 morning
 * - 12:00 -> 6:00 afternoon (midday)
 * - 18:00 -> 12:00 evening
 * - 00:00 -> 6:00 night (midnight)
 */
export function localToEthiopianClock(parts: LocalTimeParts): EthiopianClockParts {
  validateLocalTime(parts);
  const rawHour = (parts.hour24 + 18) % 12;
  const hour12 = rawHour === 0 ? 12 : rawHour;

  return {
    hour12,
    minute: parts.minute,
    period: getDayPeriod(parts.hour24),
    isMidnight: parts.hour24 === 0 && parts.minute === 0,
    isNoon: parts.hour24 === 12 && parts.minute === 0,
  };
}

/** Convert Ethiopian 12-hour clock time + day period back to 24-hour local time. */
export function ethiopianToLocalClock(
  hour12: number,
  minute: number,
  period: DayPeriodKey,
): LocalTimeParts {
  if (!Number.isInteger(hour12) || hour12 < 1 || hour12 > 12) {
    throw new RangeError(`Invalid Ethiopian 12-hour value (1..12): ${hour12}`);
  }
  if (!Number.isInteger(minute) || minute < 0 || minute > 59) {
    throw new RangeError(`Invalid minute value (0..59): ${minute}`);
  }

  let hour24: number;
  switch (period) {
    case "morning":
      // 12 -> 06:00, 1..5 -> 07..11
      hour24 = hour12 === 12 ? 6 : hour12 <= 5 ? hour12 + 6 : hour12;
      if (hour12 >= 6 && hour12 <= 11) {
        throw new RangeError(`Hour ${hour12} does not belong to Ethiopian morning (use 12 or 1..5)`);
      }
      break;
    case "afternoon":
      // 6..11 -> 12..17
      if (hour12 < 6 || hour12 > 11) {
        throw new RangeError(`Hour ${hour12} does not belong to Ethiopian afternoon (use 6..11)`);
      }
      hour24 = hour12 + 6;
      break;
    case "evening":
      // 12 -> 18:00, 1..5 -> 19..23
      if (hour12 >= 6 && hour12 <= 11) {
        throw new RangeError(`Hour ${hour12} does not belong to Ethiopian evening (use 12 or 1..5)`);
      }
      hour24 = hour12 === 12 ? 18 : hour12 + 18;
      break;
    case "night":
      // 6..11 -> 00..05
      if (hour12 < 6 || hour12 > 11) {
        throw new RangeError(`Hour ${hour12} does not belong to Ethiopian night (use 6..11)`);
      }
      hour24 = hour12 - 6;
      break;
  }

  return { hour24, minute };
}

/** Extract Addis Ababa local HH:MM from any UTC instant. */
export function getAddisLocalTime(instant: Date = new Date()): LocalTimeParts {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: ADDIS_ABABA_TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(instant);

  const hourStr = parts.find((p) => p.type === "hour")?.value ?? "00";
  const minuteStr = parts.find((p) => p.type === "minute")?.value ?? "00";
  const hour24 = Number.parseInt(hourStr, 10) % 24;
  const minute = Number.parseInt(minuteStr, 10);
  return { hour24, minute };
}
