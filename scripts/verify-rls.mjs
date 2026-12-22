import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  const values = {};
  if (fs.existsSync(envPath)) {
    for (const rawLine of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith("#")) continue;
      const eq = line.indexOf("=");
      if (eq <= 0) continue;
      const k = line.slice(0, eq).trim();
      let v = line.slice(eq + 1).trim();
      if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
        v = v.slice(1, -1);
      }
      values[k] = v;
    }
  }
  return { ...values, ...process.env };
}

function makeClient(url, key, accessToken) {
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    ...(accessToken
      ? {
          global: {
            headers: {
              Authorization: `Bearer ${accessToken}`,
            },
          },
        }
      : {}),
  });
}

async function main() {
  const env = loadEnvLocal();
  const supabaseUrl = (env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim();
  const publishableKey = (env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "").trim();
  const serviceKey = (env.SUPABASE_SERVICE_ROLE_KEY ?? "").trim();

  if (!supabaseUrl || !publishableKey || !serviceKey) {
    console.error(
      "Missing NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, or SUPABASE_SERVICE_ROLE_KEY in .env.local",
    );
    process.exitCode = 1;
    return;
  }

  const adminClient = makeClient(supabaseUrl, serviceKey);
  const anonClient = makeClient(supabaseUrl, publishableKey);

  // Confirm migration tables exist before provisioning fixtures.
  const { error: schemaProbeError } = await adminClient
    .from("installation_settings")
    .select("id")
    .limit(1);

  if (schemaProbeError) {
    console.error(
      `Brick 03 tables are not applied yet (${schemaProbeError.message}).\n` +
        "Apply supabase/migrations/202612220001_brick03_core_boundaries.sql in Supabase Dashboard -> SQL Editor first.",
    );
    process.exitCode = 2;
    return;
  }

  const runId = Date.now().toString(36).slice(-5);
  const fourDigits = String(Math.floor(1000 + Math.random() * 8999));
  const testPassword = `RlsTest!${runId}99`;
  const createdUserIds = [];
  const createdBranchIds = [];
  const createdMemberIds = [];

  try {
    console.log(`[1/5] Creating isolated synthetic branches and identities (run=${runId})...`);

    const { data: branches, error: branchErr } = await adminClient
      .from("branches")
      .insert([
        {
          slug: `rls-bole-${runId}`,
          name: `RLS Test Bole (${runId})`,
          contact_phone: `+25111000${fourDigits}`,
          address: "Test Bole",
          is_active: true,
          is_primary: false,
        },
        {
          slug: `rls-piassa-${runId}`,
          name: `RLS Test Piassa (${runId})`,
          contact_phone: `+25111001${fourDigits}`,
          address: "Test Piassa",
          is_active: true,
          is_primary: false,
        },
      ])
      .select("id, slug, name");

    if (branchErr || !branches || branches.length !== 2) {
      throw new Error(`Failed creating test branches: ${branchErr?.message}`);
    }
    for (const b of branches) createdBranchIds.push(b.id);
    const [branchA, branchB] = branches;

    async function createTestUser(label, email, phone, role) {
      const { data, error } = await adminClient.auth.admin.createUser({
        email,
        password: testPassword,
        email_confirm: true,
        user_metadata: { synthetic_test_run: runId, label },
      });
      if (error || !data.user) {
        throw new Error(`Failed creating auth user ${label}: ${error?.message}`);
      }
      createdUserIds.push(data.user.id);

      const { error: idErr } = await adminClient.from("app_identities").insert({
        user_id: data.user.id,
        role,
        phone_e164: phone,
        is_active: true,
      });
      if (idErr) {
        throw new Error(`Failed creating app_identities for ${label}: ${idErr.message}`);
      }
      return data.user.id;
    }

    const adminUserId = await createTestUser(
      "admin",
      `rls-admin-${runId}@example.invalid`,
      `+25190001${fourDigits}`,
      "admin",
    );
    const custAUserId = await createTestUser(
      "customerA",
      `rls-custa-${runId}@example.invalid`,
      `+25190002${fourDigits}`,
      "customer",
    );
    const custBUserId = await createTestUser(
      "customerB",
      `rls-custb-${runId}@example.invalid`,
      `+25190003${fourDigits}`,
      "customer",
    );

    const { data: profiles, error: profErr } = await adminClient
      .from("member_profiles")
      .insert([
        {
          member_code: `RLS-${runId}-A`,
          identity_user_id: custAUserId,
          full_name: `Synthetic Member A (${runId})`,
          phone_e164: `+25190002${fourDigits}`,
          status: "active",
          joined_addis_date: "2026-12-22",
        },
        {
          member_code: `RLS-${runId}-B`,
          identity_user_id: custBUserId,
          full_name: `Synthetic Member B (${runId})`,
          phone_e164: `+25190003${fourDigits}`,
          status: "active",
          joined_addis_date: "2026-12-22",
        },
      ])
      .select("id, identity_user_id, member_code");

    if (profErr || !profiles || profiles.length !== 2) {
      throw new Error(`Failed creating member profiles: ${profErr?.message}`);
    }
    for (const p of profiles) createdMemberIds.push(p.id);
    const profileA = profiles.find((p) => p.identity_user_id === custAUserId);
    const profileB = profiles.find((p) => p.identity_user_id === custBUserId);
    assert(profileA && profileB);

    const { error: assocErr } = await adminClient.from("member_branches").insert([
      {
        member_id: profileA.id,
        branch_id: branchA.id,
        is_home_branch: true,
        association_status: "active",
        assigned_addis_date: "2026-12-22",
      },
      {
        member_id: profileB.id,
        branch_id: branchB.id,
        is_home_branch: true,
        association_status: "active",
        assigned_addis_date: "2026-12-22",
      },
    ]);
    if (assocErr) {
      throw new Error(`Failed creating member_branches: ${assocErr.message}`);
    }

    console.log("[2/5] Verifying anonymous access is denied on all private tables...");
    for (const table of [
      "installation_settings",
      "branches",
      "app_identities",
      "member_profiles",
      "member_branches",
    ]) {
      const { data, error } = await anonClient.from(table).select("*").limit(1);
      assert(error !== null, `Expected anonymous SELECT on ${table} to fail, got data=${JSON.stringify(data)}`);
    }

    console.log("[3/5] Signing in Customer A and verifying cross-customer isolation...");
    const authClientA = makeClient(supabaseUrl, publishableKey);
    const { data: sessionA, error: signInAErr } = await authClientA.auth.signInWithPassword({
      email: `rls-custa-${runId}@example.invalid`,
      password: testPassword,
    });
    if (signInAErr || !sessionA.session) {
      throw new Error(`Customer A sign-in failed: ${signInAErr?.message}`);
    }
    const custAClient = makeClient(supabaseUrl, publishableKey, sessionA.session.access_token);

    // Customer A reads own profile & own branch association only
    const { data: ownProfiles, error: ownProfErr } = await custAClient
      .from("member_profiles")
      .select("id, member_code");
    assert.equal(ownProfErr, null);
    assert.equal(ownProfiles.length, 1);
    assert.equal(ownProfiles[0].id, profileA.id);

    // Customer A cannot read Customer B directly
    const { data: readB } = await custAClient
      .from("member_profiles")
      .select("id")
      .eq("id", profileB.id);
    assert.equal(readB?.length ?? 0, 0, "Customer A must not read Customer B profile");

    const { data: readBBranch } = await custAClient
      .from("member_branches")
      .select("id")
      .eq("member_id", profileB.id);
    assert.equal(readBBranch?.length ?? 0, 0, "Customer A must not read Customer B branch link");

    // Customer A cannot mutate Customer B (UPDATE / DELETE affect 0 rows; INSERT fails RLS)
    const { data: updateBData, error: updateBErr } = await custAClient
      .from("member_profiles")
      .update({ full_name: "Tampered By A" })
      .eq("id", profileB.id)
      .select("id");
    assert(
      updateBErr !== null || (updateBData?.length ?? 0) === 0,
      "Customer A must not update Customer B profile",
    );

    const { data: deleteBData, error: deleteBErr } = await custAClient
      .from("member_profiles")
      .delete()
      .eq("id", profileB.id)
      .select("id");
    assert(
      deleteBErr !== null || (deleteBData?.length ?? 0) === 0,
      "Customer A must not delete Customer B profile",
    );

    const { error: insertProfileErr } = await custAClient.from("member_profiles").insert({
      member_code: `ILLEGAL-${runId}`,
      full_name: "Unauthorized Insert",
      phone_e164: `+25190009${fourDigits}`,
      status: "active",
      joined_addis_date: "2026-12-22",
    });
    assert(insertProfileErr !== null, "Customer A must not insert member_profiles directly");

    // Customer A cannot self-promote to admin (UPDATE affects 0 rows; INSERT fails RLS)
    const { data: promoteData, error: promoteErr } = await custAClient
      .from("app_identities")
      .update({ role: "admin" })
      .eq("user_id", custAUserId)
      .select("role");
    assert(
      promoteErr !== null || (promoteData?.length ?? 0) === 0,
      "Customer A must not self-promote to admin",
    );

    const { error: insertAdminErr } = await custAClient.from("app_identities").insert({
      user_id: custAUserId,
      role: "admin",
      phone_e164: `+25190008${fourDigits}`,
      is_active: true,
    });
    assert(insertAdminErr !== null, "Customer A must not insert admin app_identities row");

    // Verify B's profile and A's customer role remain untouched
    const { data: checkB } = await adminClient
      .from("member_profiles")
      .select("full_name")
      .eq("id", profileB.id)
      .single();
    assert.equal(checkB?.full_name, `Synthetic Member B (${runId})`);

    const { data: checkARole } = await adminClient
      .from("app_identities")
      .select("role")
      .eq("user_id", custAUserId)
      .single();
    assert.equal(checkARole?.role, "customer");

    console.log("[4/5] Signing in Admin and verifying consolidated & branch-scoped visibility...");
    const authClientAdmin = makeClient(supabaseUrl, publishableKey);
    const { data: sessionAdmin, error: signInAdminErr } =
      await authClientAdmin.auth.signInWithPassword({
        email: `rls-admin-${runId}@example.invalid`,
        password: testPassword,
      });
    if (signInAdminErr || !sessionAdmin.session) {
      throw new Error(`Admin sign-in failed: ${signInAdminErr?.message}`);
    }
    const authedAdminClient = makeClient(
      supabaseUrl,
      publishableKey,
      sessionAdmin.session.access_token,
    );

    const { data: adminProfiles, error: adminProfErr } = await authedAdminClient
      .from("member_profiles")
      .select("id")
      .in("id", [profileA.id, profileB.id]);
    assert.equal(adminProfErr, null);
    assert.equal(adminProfiles.length, 2, "Admin must see both test members across branches");

    const { data: branchBOnly, error: branchFilterErr } = await authedAdminClient
      .from("member_branches")
      .select("member_id")
      .eq("branch_id", branchB.id);
    assert.equal(branchFilterErr, null);
    assert.equal(branchBOnly.length, 1);
    assert.equal(branchBOnly[0].member_id, profileB.id);

    console.log("[5/5] All RLS & branch boundary assertions passed!");
    void adminUserId;
  } finally {
    console.log("Cleaning up synthetic test fixtures...");
    if (createdMemberIds.length > 0) {
      await adminClient.from("member_branches").delete().in("member_id", createdMemberIds);
      await adminClient.from("member_profiles").delete().in("id", createdMemberIds);
    }
    if (createdBranchIds.length > 0) {
      await adminClient.from("branches").delete().in("id", createdBranchIds);
    }
    for (const uid of createdUserIds) {
      await adminClient.from("app_identities").delete().eq("user_id", uid);
      await adminClient.auth.admin.deleteUser(uid);
    }
  }
}

main().catch((err) => {
  console.error("RLS verification failed:", err instanceof Error ? err.message : String(err));
  process.exitCode = 1;
});
