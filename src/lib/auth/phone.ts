export interface NormalizedPhoneResult {
  ok: true;
  /** Canonical E.164 format with leading '+' (e.g. +251911223344). */
  e164: string;
  /** Supabase auth.users.phone format without leading '+' (e.g. 251911223344). */
  supabasePhone: string;
  /** Local Ethiopian 10-digit display format (e.g. 0911223344). */
  localDisplay: string;
}

export interface InvalidPhoneResult {
  ok: false;
  code: "empty" | "invalid_format";
}

const DISALLOWED_PASSWORDS = new Set([
  "password123",
  "1234567890",
  "admin12345",
  "qwerty1234",
  "changeme12",
]);

/**
 * Normalize an Ethiopian mobile phone number into canonical +251[79]XXXXXXXX.
 * Accepts local formats (09..., 07..., 9..., 7...) and international (+251..., 251...)
 * with optional spaces, hyphens, or parentheses.
 */
export function tryNormalizeEthiopianMobile(
  rawInput: string,
): NormalizedPhoneResult | InvalidPhoneResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { ok: false, code: "empty" };
  }

  // Strip spaces, dashes, dots, parentheses; preserve a single leading '+' if present.
  const hasPlus = trimmed.startsWith("+");
  const digits = trimmed.replace(/[\s\-().]/g, "").replace(/^\+/, "");

  if (!/^\d+$/.test(digits)) {
    return { ok: false, code: "invalid_format" };
  }

  let nationalNineDigits: string | null = null;

  if (digits.startsWith("251") && digits.length === 12) {
    nationalNineDigits = digits.slice(3);
  } else if (!hasPlus && digits.startsWith("0") && digits.length === 10) {
    nationalNineDigits = digits.slice(1);
  } else if (!hasPlus && (digits.startsWith("9") || digits.startsWith("7")) && digits.length === 9) {
    nationalNineDigits = digits;
  }

  if (!nationalNineDigits || !/^[79]\d{8}$/.test(nationalNineDigits)) {
    return { ok: false, code: "invalid_format" };
  }

  const e164 = `+251${nationalNineDigits}`;
  return {
    ok: true,
    e164,
    supabasePhone: `251${nationalNineDigits}`,
    localDisplay: `0${nationalNineDigits}`,
  };
}

/** Normalize Ethiopian mobile or throw an Error if invalid. */
export function normalizeEthiopianMobile(rawInput: string): string {
  const result = tryNormalizeEthiopianMobile(rawInput);
  if (!result.ok) {
    throw new Error(
      "Invalid Ethiopian mobile number. Use 09xxxxxxxx, 07xxxxxxxx, or +2519xxxxxxxx.",
    );
  }
  return result.e164;
}

export interface PasswordValidationResult {
  ok: boolean;
  reason?: "too_short" | "too_long" | "missing_letter" | "missing_digit" | "too_common";
}

/** Enforce non-default strong passwords (minimum 10 characters with letters and digits). */
export function validatePasswordStrength(password: string): PasswordValidationResult {
  if (password.length < 10) {
    return { ok: false, reason: "too_short" };
  }
  if (password.length > 128) {
    return { ok: false, reason: "too_long" };
  }
  if (!/[A-Za-z]/.test(password)) {
    return { ok: false, reason: "missing_letter" };
  }
  if (!/\d/.test(password)) {
    return { ok: false, reason: "missing_digit" };
  }
  if (DISALLOWED_PASSWORDS.has(password.toLowerCase())) {
    return { ok: false, reason: "too_common" };
  }
  return { ok: true };
}
