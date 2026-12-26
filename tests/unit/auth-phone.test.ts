import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  normalizeEthiopianMobile,
  tryNormalizeEthiopianMobile,
  validatePasswordStrength,
} from "@/lib/auth/phone";
import { checkRateLimit, resetRateLimitForTests } from "@/lib/auth/rate-limit";

describe("Ethiopian mobile phone normalization", () => {
  it("normalizes 09..., 07..., and +251... formats identically", () => {
    expect(normalizeEthiopianMobile("0911223344")).toBe("+251911223344");
    expect(normalizeEthiopianMobile("+251911223344")).toBe("+251911223344");
    expect(normalizeEthiopianMobile("251 911-22-33-44")).toBe("+251911223344");
    expect(normalizeEthiopianMobile("911223344")).toBe("+251911223344");

    expect(normalizeEthiopianMobile("0711223344")).toBe("+251711223344");
    expect(normalizeEthiopianMobile("+251711223344")).toBe("+251711223344");
  });

  it("rejects non-Ethiopian, landline, or malformed numbers", () => {
    expect(tryNormalizeEthiopianMobile("").ok).toBe(false);
    expect(tryNormalizeEthiopianMobile("+14155552671").ok).toBe(false);
    expect(tryNormalizeEthiopianMobile("0116632897").ok).toBe(false);
    expect(tryNormalizeEthiopianMobile("09112233").ok).toBe(false);
    expect(() => normalizeEthiopianMobile("abc")).toThrow();
  });
});

describe("Password strength & rate limiting", () => {
  it("enforces strong passwords and rejects default/weak patterns", () => {
    expect(validatePasswordStrength("Short1a").ok).toBe(false);
    expect(validatePasswordStrength("1234567890").ok).toBe(false);
    expect(validatePasswordStrength("OnlyLettersHere").ok).toBe(false);
    expect(validatePasswordStrength("AddisGym!2026").ok).toBe(true);
  });

  it("throttles repeated attempts within the window", () => {
    resetRateLimitForTests();
    const now = 1_700_000_000_000;
    expect(checkRateLimit("k", 2, 60_000, now).allowed).toBe(true);
    expect(checkRateLimit("k", 2, 60_000, now + 1000).allowed).toBe(true);
    const blocked = checkRateLimit("k", 2, 60_000, now + 2000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
    expect(checkRateLimit("k", 2, 60_000, now + 65_000).allowed).toBe(true);
  });
});

describe("Brick 04 migration & rollback integrity", () => {
  const upSql = fs.readFileSync(
    path.resolve(
      import.meta.dirname,
      "../../supabase/migrations/202612220002_brick04_auth_handover.sql",
    ),
    "utf8",
  );
  const downSql = fs.readFileSync(
    path.resolve(
      import.meta.dirname,
      "../../supabase/migrations/rollback/202612220002_brick04_auth_handover.down.sql",
    ),
    "utf8",
  );

  it("includes bootstrap lock, session revocation function, and forced RLS on audit events", () => {
    expect(upSql).toContain("admin_bootstrapped_at timestamptz");
    expect(upSql).toContain("owner_handover_at timestamptz");
    expect(upSql).toContain("create or replace function public.revoke_user_sessions");
    expect(upSql).toContain("alter table public.auth_audit_events force row level security;");
    expect(upSql).toContain("revoke all on function public.revoke_user_sessions(uuid) from public, anon, authenticated;");
    expect(downSql).toContain("drop function if exists public.revoke_user_sessions(uuid);");
    expect(downSql).toContain("drop table if exists public.auth_audit_events;");
  });
});
