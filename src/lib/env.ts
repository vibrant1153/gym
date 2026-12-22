import { z } from "zod";

export type EnvIssueCode =
  | "missing"
  | "invalid_url"
  | "insecure_protocol"
  | "too_short"
  | "contains_whitespace";

export interface EnvIssue {
  key: string;
  code: EnvIssueCode;
  message: string;
}

export interface PublicEnv {
  NEXT_PUBLIC_APP_URL: string;
  NEXT_PUBLIC_SUPABASE_URL: string;
  NEXT_PUBLIC_SUPABASE_ANON_KEY: string;
}

export interface ServerEnv extends PublicEnv {
  SUPABASE_SERVICE_ROLE_KEY?: string;
}

export interface EnvValidationResult<T> {
  ok: boolean;
  data?: T;
  issues: EnvIssue[];
  missingKeys: string[];
}

export class EnvConfigurationError extends Error {
  readonly issues: EnvIssue[];
  readonly missingKeys: string[];

  constructor(issues: EnvIssue[], missingKeys: string[]) {
    super(formatEnvIssues(issues));
    this.name = "EnvConfigurationError";
    this.issues = issues;
    this.missingKeys = missingKeys;
  }
}

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1"]);

function isValidHttpUrl(value: string, allowHttpOutsideLocal: boolean): EnvIssueCode | null {
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    return "invalid_url";
  }

  if (parsed.protocol === "https:") {
    return null;
  }

  if (parsed.protocol === "http:" && (allowHttpOutsideLocal || LOCAL_HOSTS.has(parsed.hostname))) {
    return null;
  }

  return "insecure_protocol";
}

function validateToken(value: string | undefined, key: string, required: boolean): EnvIssue | null {
  const trimmed = value?.trim() ?? "";
  if (!trimmed) {
    if (!required) return null;
    return {
      key,
      code: "missing",
      message: `${key} is missing. Set it in .env.local using the value from Supabase Dashboard -> Project Settings -> API.`,
    };
  }

  if (/\s/.test(trimmed)) {
    return {
      key,
      code: "contains_whitespace",
      message: `${key} contains whitespace. Re-copy the key cleanly into .env.local.`,
    };
  }

  if (trimmed.length < 20) {
    return {
      key,
      code: "too_short",
      message: `${key} appears incomplete. Verify the full key from Supabase Dashboard -> Project Settings -> API.`,
    };
  }

  return null;
}

const appUrlSchema = z.string().trim().min(1);

/**
 * Validate browser-safe public environment settings without ever echoing raw
 * secret or key values in diagnostics.
 */
export function validatePublicEnv(
  raw: Record<string, string | undefined>,
): EnvValidationResult<PublicEnv> {
  const issues: EnvIssue[] = [];

  const rawAppUrl = raw.NEXT_PUBLIC_APP_URL?.trim();
  const appUrl = rawAppUrl && appUrlSchema.safeParse(rawAppUrl).success
    ? rawAppUrl
    : "http://localhost:3000";

  if (rawAppUrl) {
    const urlError = isValidHttpUrl(rawAppUrl, false);
    if (urlError) {
      issues.push({
        key: "NEXT_PUBLIC_APP_URL",
        code: urlError,
        message:
          urlError === "insecure_protocol"
            ? "NEXT_PUBLIC_APP_URL must use https:// outside localhost."
            : "NEXT_PUBLIC_APP_URL must be a valid URL (for example http://localhost:3000).",
      });
    }
  }

  const supabaseUrl = raw.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
  if (!supabaseUrl) {
    issues.push({
      key: "NEXT_PUBLIC_SUPABASE_URL",
      code: "missing",
      message:
        "NEXT_PUBLIC_SUPABASE_URL is missing. Copy your Project URL from Supabase Dashboard -> Project Settings -> API.",
    });
  } else {
    const urlError = isValidHttpUrl(supabaseUrl, false);
    if (urlError) {
      issues.push({
        key: "NEXT_PUBLIC_SUPABASE_URL",
        code: urlError,
        message:
          urlError === "insecure_protocol"
            ? "NEXT_PUBLIC_SUPABASE_URL must use https:// for online Supabase projects."
            : "NEXT_PUBLIC_SUPABASE_URL must be a valid Supabase project URL.",
      });
    }
  }

  const anonIssue = validateToken(
    raw.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    "NEXT_PUBLIC_SUPABASE_ANON_KEY",
    true,
  );
  if (anonIssue) {
    issues.push(anonIssue);
  }

  const missingKeys = issues.filter((issue) => issue.code === "missing").map((issue) => issue.key);

  if (issues.length > 0) {
    return { ok: false, issues, missingKeys };
  }

  return {
    ok: true,
    data: {
      NEXT_PUBLIC_APP_URL: appUrl,
      NEXT_PUBLIC_SUPABASE_URL: supabaseUrl,
      NEXT_PUBLIC_SUPABASE_ANON_KEY: raw.NEXT_PUBLIC_SUPABASE_ANON_KEY!.trim(),
    },
    issues: [],
    missingKeys: [],
  };
}

/**
 * Validate server-side settings alongside public settings. Never returns or
 * logs actual secret values.
 */
export function validateServerEnv(
  raw: Record<string, string | undefined>,
  options: { requireServiceRole?: boolean } = {},
): EnvValidationResult<ServerEnv> {
  const publicResult = validatePublicEnv(raw);
  const issues = [...publicResult.issues];

  const serviceIssue = validateToken(
    raw.SUPABASE_SERVICE_ROLE_KEY,
    "SUPABASE_SERVICE_ROLE_KEY",
    Boolean(options.requireServiceRole),
  );
  if (serviceIssue) {
    issues.push(serviceIssue);
  }

  const missingKeys = issues.filter((issue) => issue.code === "missing").map((issue) => issue.key);

  if (issues.length > 0 || !publicResult.data) {
    return { ok: false, issues, missingKeys };
  }

  const serviceRole = raw.SUPABASE_SERVICE_ROLE_KEY?.trim();
  return {
    ok: true,
    data: {
      ...publicResult.data,
      ...(serviceRole ? { SUPABASE_SERVICE_ROLE_KEY: serviceRole } : {}),
    },
    issues: [],
    missingKeys: [],
  };
}

/** Format environment validation issues safely without secret values. */
export function formatEnvIssues(issues: EnvIssue[]): string {
  if (issues.length === 0) {
    return "Environment configuration is valid.";
  }

  const lines = issues.map((issue) => `- ${issue.key}: ${issue.message}`);
  return [
    "Environment configuration is incomplete or invalid (values omitted for safety):",
    ...lines,
    "Setup: Copy .env.example to .env.local and fill in your online Supabase keys.",
  ].join("\n");
}

/** Read current Next.js public env safely without throwing during static build. */
export function getPublicEnvStatus(): EnvValidationResult<PublicEnv> {
  return validatePublicEnv({
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  });
}

/** Enforce valid public env before creating a Supabase client. */
export function requirePublicEnv(): PublicEnv {
  const result = getPublicEnvStatus();
  if (!result.ok || !result.data) {
    throw new EnvConfigurationError(result.issues, result.missingKeys);
  }
  return result.data;
}

/** Enforce valid server env (including service role) on server-only paths. */
export function requireServiceRoleEnv(): Required<ServerEnv> {
  const result = validateServerEnv(process.env, { requireServiceRole: true });
  if (!result.ok || !result.data || !result.data.SUPABASE_SERVICE_ROLE_KEY) {
    throw new EnvConfigurationError(result.issues, result.missingKeys);
  }
  return result.data as Required<ServerEnv>;
}
