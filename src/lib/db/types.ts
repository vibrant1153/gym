import { z } from "zod";
import type { CanonicalDateString } from "@/lib/ethiopia/calendar";
import type { ThemeMode } from "@/lib/branding/tokens";
import type { Locale } from "@/lib/i18n/types";

export type AppRole = "admin" | "customer";
export type MemberStatus = "pending" | "approved" | "active" | "suspended" | "rejected";
export type BranchAssociationStatus = "active" | "inactive";
export type DataScope = "global" | "branch_specific";

export interface TableBoundarySpec {
  table:
    | "installation_settings"
    | "branches"
    | "app_identities"
    | "member_profiles"
    | "member_branches";
  scope: DataScope;
  rlsEnabled: boolean;
  allowsAnonymousAccess: boolean;
  summary: string;
}

/** Explicit manifest documenting global vs. branch-specific tables in Brick 03. */
export const DATA_SCOPE_MANIFEST: readonly TableBoundarySpec[] = [
  {
    table: "installation_settings",
    scope: "global",
    rlsEnabled: true,
    allowsAnonymousAccess: false,
    summary: "Singleton installation config and owner-pending feature flags (id = 1).",
  },
  {
    table: "branches",
    scope: "branch_specific",
    rlsEnabled: true,
    allowsAnonymousAccess: false,
    summary: "Physical gym branches within this single-owner installation.",
  },
  {
    table: "app_identities",
    scope: "global",
    rlsEnabled: true,
    allowsAnonymousAccess: false,
    summary: "Maps Supabase auth.users to admin/customer role and normalized +251 phone.",
  },
  {
    table: "member_profiles",
    scope: "global",
    rlsEnabled: true,
    allowsAnonymousAccess: false,
    summary:
      "Single member identity across branches (supports offline accountless members; excludes email & private notes).",
  },
  {
    table: "member_branches",
    scope: "branch_specific",
    rlsEnabled: true,
    allowsAnonymousAccess: false,
    summary: "Branch-scoped membership links and home-branch designation per member.",
  },
] as const;

export interface InstallationSettingsRow {
  id: 1;
  gym_name: string;
  default_theme: ThemeMode;
  default_locale: Locale;
  accent_color: string;
  freeze_enabled: boolean;
  partial_payments_enabled: boolean;
  setup_completed: boolean;
  created_at: string;
  updated_at: string;
}

export interface BranchRow {
  id: string;
  slug: string;
  name: string;
  contact_phone: string | null;
  address: string | null;
  is_active: boolean;
  is_primary: boolean;
  created_at: string;
  updated_at: string;
}

export interface AppIdentityRow {
  user_id: string;
  role: AppRole;
  phone_e164: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface MemberProfileRow {
  id: string;
  member_code: string;
  identity_user_id: string | null;
  full_name: string;
  phone_e164: string;
  status: MemberStatus;
  joined_addis_date: CanonicalDateString;
  created_at: string;
  updated_at: string;
}

export interface MemberBranchRow {
  id: string;
  member_id: string;
  branch_id: string;
  is_home_branch: boolean;
  association_status: BranchAssociationStatus;
  assigned_addis_date: CanonicalDateString;
  created_at: string;
  updated_at: string;
}

export const ethiopianMobileE164Schema = z
  .string()
  .regex(/^\+251[79][0-9]{8}$/, "Must be a normalized Ethiopian mobile (+2519... or +2517...).");

export const branchSlugSchema = z
  .string()
  .regex(/^[a-z0-9-]+$/, "Slug must use lowercase letters, digits, and hyphens only.");
