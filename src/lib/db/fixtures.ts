import type { AppRole } from "@/lib/db/types";
import type { CanonicalDateString } from "@/lib/ethiopia/calendar";

export interface SyntheticBranchFixture {
  slug: string;
  name: string;
  contact_phone: string;
  address: string;
  is_active: boolean;
  is_primary: boolean;
}

export interface SyntheticIdentityFixture {
  role: AppRole;
  phone_e164: string;
  synthetic_email: string;
  full_name: string;
  member_code?: string;
  branch_slug?: string;
}

export interface Brick03FixtureSet {
  runId: string;
  joinedAddisDate: CanonicalDateString;
  branches: readonly [SyntheticBranchFixture, SyntheticBranchFixture];
  anonymous: { label: "anonymous" };
  admin: SyntheticIdentityFixture;
  customerA: SyntheticIdentityFixture;
  customerB: SyntheticIdentityFixture;
}

/**
 * Build isolated synthetic test fixtures for anonymous, admin, and two
 * customers across two branches. Safe to create and delete in disposable runs.
 */
export function createBrick03Fixtures(
  runId: string = "local01",
  joinedAddisDate: CanonicalDateString = "2026-12-22",
): Brick03FixtureSet {
  const cleanId = runId.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 8) || "local01";
  // Deterministic 4-digit synthetic suffix avoiding real Ethiopian numbers by keeping 90000xxxx range.
  const suffixNum =
    Array.from(cleanId).reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) % 9000, 1000) + 1000;
  const suffix = String(suffixNum).padStart(4, "0").slice(-4);

  const branch1Slug = `test-bole-${cleanId}`;
  const branch2Slug = `test-piassa-${cleanId}`;

  return {
    runId: cleanId,
    joinedAddisDate,
    branches: [
      {
        slug: branch1Slug,
        name: `Test Bole Branch (${cleanId})`,
        contact_phone: `+25111000${suffix}`,
        address: "Bole Test Area, Addis Ababa",
        is_active: true,
        is_primary: false,
      },
      {
        slug: branch2Slug,
        name: `Test Piassa Branch (${cleanId})`,
        contact_phone: `+25111001${suffix}`,
        address: "Piassa Test Area, Addis Ababa",
        is_active: true,
        is_primary: false,
      },
    ],
    anonymous: { label: "anonymous" },
    admin: {
      role: "admin",
      phone_e164: `+25190001${suffix}`,
      synthetic_email: `rls-admin-${cleanId}@example.invalid`,
      full_name: `Test Admin (${cleanId})`,
    },
    customerA: {
      role: "customer",
      phone_e164: `+25190002${suffix}`,
      synthetic_email: `rls-cust-a-${cleanId}@example.invalid`,
      full_name: `Test Customer A (${cleanId})`,
      member_code: `TEST-${cleanId.toUpperCase()}-A`,
      branch_slug: branch1Slug,
    },
    customerB: {
      role: "customer",
      phone_e164: `+25190003${suffix}`,
      synthetic_email: `rls-cust-b-${cleanId}@example.invalid`,
      full_name: `Test Customer B (${cleanId})`,
      member_code: `TEST-${cleanId.toUpperCase()}-B`,
      branch_slug: branch2Slug,
    },
  };
}
