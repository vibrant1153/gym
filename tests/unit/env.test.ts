import { describe, expect, it } from "vitest";
import {
  EnvConfigurationError,
  formatEnvIssues,
  validatePublicEnv,
  validateServerEnv,
} from "@/lib/env";
import { cn } from "@/lib/utils";

describe("validatePublicEnv", () => {
  it("accepts valid online Supabase settings with default app URL", () => {
    const result = validatePublicEnv({
      NEXT_PUBLIC_SUPABASE_URL: "https://exampleproject.supabase.co",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon-key-placeholder-at-least-twenty-chars",
    });

    expect(result.ok).toBe(true);
    expect(result.missingKeys).toEqual([]);
    expect(result.data).toEqual({
      NEXT_PUBLIC_APP_URL: "http://localhost:3000",
      NEXT_PUBLIC_SUPABASE_URL: "https://exampleproject.supabase.co",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon-key-placeholder-at-least-twenty-chars",
    });
  });

  it("allows http://127.0.0.1 for optional local Supabase", () => {
    const result = validatePublicEnv({
      NEXT_PUBLIC_APP_URL: "http://localhost:3000",
      NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "local-anon-key-placeholder-20plus",
    });

    expect(result.ok).toBe(true);
  });

  it("rejects non-https remote Supabase URLs", () => {
    const result = validatePublicEnv({
      NEXT_PUBLIC_SUPABASE_URL: "http://remote-project.supabase.co",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon-key-placeholder-at-least-twenty-chars",
    });

    expect(result.ok).toBe(false);
    expect(result.issues[0]?.code).toBe("insecure_protocol");
  });

  it("reports missing keys helpfully without leaking any secret values", () => {
    const leakedToken = "SECRET_JWT_DO_NOT_ECHO_1234567890";
    const result = validateServerEnv(
      {
        NEXT_PUBLIC_SUPABASE_URL: "",
        NEXT_PUBLIC_SUPABASE_ANON_KEY: leakedToken,
        SUPABASE_SERVICE_ROLE_KEY: "SERVICE_ROLE_TOP_SECRET_9876543210",
      },
      { requireServiceRole: true },
    );

    expect(result.ok).toBe(false);
    expect(result.missingKeys).toEqual(["NEXT_PUBLIC_SUPABASE_URL"]);

    const formatted = formatEnvIssues(result.issues);
    const err = new EnvConfigurationError(result.issues, result.missingKeys);

    expect(formatted).toContain("NEXT_PUBLIC_SUPABASE_URL");
    expect(formatted).not.toContain(leakedToken);
    expect(formatted).not.toContain("SERVICE_ROLE_TOP_SECRET_9876543210");
    expect(err.message).not.toContain(leakedToken);
  });
});

describe("cn", () => {
  it("merges conflicting Tailwind utility classes cleanly", () => {
    expect(cn("px-2 py-1", "px-4")).toBe("py-1 px-4");
  });
});
