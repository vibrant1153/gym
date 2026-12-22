import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { createBrick03Fixtures } from "@/lib/db/fixtures";
import {
  branchSlugSchema,
  DATA_SCOPE_MANIFEST,
  ethiopianMobileE164Schema,
} from "@/lib/db/types";

const migrationPath = path.resolve(
  import.meta.dirname,
  "../../supabase/migrations/202612220001_brick03_core_boundaries.sql",
);
const rollbackPath = path.resolve(
  import.meta.dirname,
  "../../supabase/migrations/rollback/202612220001_brick03_core_boundaries.down.sql",
);

describe("Brick 03 SQL migrations & global decisions", () => {
  const upSql = fs.readFileSync(migrationPath, "utf8");
  const downSql = fs.readFileSync(rollbackPath, "utf8");

  it("enables and forces RLS and revokes anonymous access on all 5 core tables", () => {
    for (const spec of DATA_SCOPE_MANIFEST) {
      expect(spec.rlsEnabled).toBe(true);
      expect(spec.allowsAnonymousAccess).toBe(false);
      expect(upSql).toContain(`alter table public.${spec.table} enable row level security;`);
      expect(upSql).toContain(`alter table public.${spec.table} force row level security;`);
      expect(upSql).toContain(`revoke all on public.${spec.table} from anon`);
    }
  });

  it("enforces global decisions: no email/private notes on member_profiles and owner-pending flags off", () => {
    const memberTableBlock = upSql.slice(
      upSql.indexOf("create table if not exists public.member_profiles"),
      upSql.indexOf("-- 5. Branch associations"),
    );

    expect(memberTableBlock.toLowerCase()).not.toContain("email");
    expect(memberTableBlock.toLowerCase()).not.toContain("private_notes");
    expect(memberTableBlock.toLowerCase()).not.toContain("admin_notes");

    expect(upSql).toContain("freeze_enabled boolean not null default false");
    expect(upSql).toContain("partial_payments_enabled boolean not null default false");
  });

  it("provides a clean reversible down migration dropping all Brick 03 tables and functions", () => {
    for (const spec of DATA_SCOPE_MANIFEST) {
      expect(downSql).toContain(`drop table if exists public.${spec.table};`);
    }
    expect(downSql).toContain("drop function if exists public.is_active_admin();");
    expect(downSql).toContain("drop function if exists public.current_member_id();");
  });

  it("classifies global vs. branch-specific boundaries explicitly", () => {
    const byTable = Object.fromEntries(DATA_SCOPE_MANIFEST.map((s) => [s.table, s.scope]));
    expect(byTable.installation_settings).toBe("global");
    expect(byTable.app_identities).toBe("global");
    expect(byTable.member_profiles).toBe("global");
    expect(byTable.branches).toBe("branch_specific");
    expect(byTable.member_branches).toBe("branch_specific");
  });
});

describe("Brick 03 isolated synthetic fixtures", () => {
  it("generates isolated Ethiopian +251 numbers and distinct branch slugs", () => {
    const fixtures = createBrick03Fixtures("rls01", "2026-12-22");

    expect(fixtures.branches[0].slug).not.toBe(fixtures.branches[1].slug);
    expect(branchSlugSchema.safeParse(fixtures.branches[0].slug).success).toBe(true);
    expect(branchSlugSchema.safeParse(fixtures.branches[1].slug).success).toBe(true);

    expect(ethiopianMobileE164Schema.safeParse(fixtures.admin.phone_e164).success).toBe(true);
    expect(ethiopianMobileE164Schema.safeParse(fixtures.customerA.phone_e164).success).toBe(true);
    expect(ethiopianMobileE164Schema.safeParse(fixtures.customerB.phone_e164).success).toBe(true);

    const phones = new Set([
      fixtures.admin.phone_e164,
      fixtures.customerA.phone_e164,
      fixtures.customerB.phone_e164,
    ]);
    expect(phones.size).toBe(3);
  });
});
