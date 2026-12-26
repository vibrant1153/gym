import { randomUUID } from "node:crypto";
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
    ...(accessToken ? { global: { headers: { Authorization: `Bearer ${accessToken}` } } } : {}),
  });
}

async function main() {
  const env = loadEnvLocal();
  const supabaseUrl = (env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim();
  const publishableKey = (env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "").trim();
  const serviceKey = (env.SUPABASE_SERVICE_ROLE_KEY ?? "").trim();

  if (!supabaseUrl || !publishableKey || !serviceKey) {
    console.error("Missing Supabase configuration in .env.local");
    process.exitCode = 1;
    return;
  }

  // 1. Check Brick 04 migration applied
  const admin = makeClient(supabaseUrl, serviceKey);
  const { error: schemaErr } = await admin
    .from("installation_settings")
    .select("admin_bootstrapped_at, owner_handover_at")
    .eq("id", 1)
    .single();

  if (schemaErr) {
    console.error(
      `Brick 04 migration not applied yet (${schemaErr.message}).\n` +
        "Apply supabase/migrations/202612220002_brick04_auth_handover.sql in Supabase Dashboard -> SQL Editor first.",
    );
    process.exitCode = 2;
    return;
  }

  const email = randomUUID()+"@login.invalid";
  const runId = randomUUID();
  const fourDigits = String(Math.floor(1000 + Math.random() * 8999));

  const e164Phone = `+25190004${fourDigits}`;
  const rotatedPhone = `+25190005${fourDigits}`;
  const initialPassword = `InitAuth!${runId}99`;
  const rotatedPassword = `NextAuth!${runId}88`;
  let createdUserId = null;

  try {
    console.log(`[1/5] Creating isolated synthetic phone user (${e164Phone})...`);
    const { data: created, error: createErr } = await admin.auth.admin.createUser({
      email, email_confirm: true, phone: e164Phone,
      password: initialPassword,
      phone_confirm: true,
      user_metadata: { synthetic_auth_test: runId },
    });
    if (createErr || !created.user) {
      throw new Error(`Failed creating synthetic phone user: ${createErr?.message}`);
    }
    createdUserId = created.user.id;

    const { error: idErr } = await admin.from("app_identities").insert({
      user_id: createdUserId,
      role: "customer",
      phone_e164: e164Phone,
      is_active: true,
    });
    if (idErr) throw new Error(`Failed inserting app_identities: ${idErr.message}`);

    console.log("[2/5] Testing sign-in with the internal alias, plus wrong password...");
    const anon = makeClient(supabaseUrl, publishableKey);
    const { data: wrongRes } = await anon.auth.signInWithPassword({
      email,
      password: "WrongPassword123",
    });
    assert.equal(wrongRes.session, null, "Wrong password must not return a session");

    const { data: login1, error: login1Err } = await anon.auth.signInWithPassword({
      email,
      password: initialPassword,
    });
    assert.equal(login1Err, null);
    assert(login1.session?.access_token, "Initial phone login must succeed");
    const oldJwt = login1.session.access_token;

    console.log("[3/5] Verifying customer cannot self-promote to admin...");
    const custClient = makeClient(supabaseUrl, publishableKey, oldJwt);
    const { data: promoteData } = await custClient
      .from("app_identities")
      .update({ role: "admin" })
      .eq("user_id", createdUserId)
      .select("role");
    assert.equal(promoteData?.length ?? 0, 0, "Customer must not self-promote");

    console.log("[4/5] Rotating phone + password and revoking prior sessions...");
    const { error: updErr } = await admin.auth.admin.updateUserById(createdUserId, {
      phone: rotatedPhone,
      password: rotatedPassword,
      phone_confirm: true,
    });
    assert.equal(updErr, null);

    await admin
      .from("app_identities")
      .update({ phone_e164: rotatedPhone })
      .eq("user_id", createdUserId);

    const revoked = await admin.rpc("revoke_user_sessions", { target_user_id: createdUserId });
    assert.equal(revoked.error, null);

    console.log("[5/5] Verifying old password and old session JWT immediately lose access, while new credentials succeed...");
    const { data: oldSessionCheck, error: oldSessionErr } = await anon.auth.getUser(oldJwt);
    assert(oldSessionErr !== null || !oldSessionCheck.user, "Revoked session JWT must fail getUser()");

    const { data: oldCreds } = await anon.auth.signInWithPassword({
      email,
      password: initialPassword,
    });
    assert.equal(oldCreds.session, null, "Old password must fail after rotation");

    const { data: newCreds, error: newCredsErr } = await anon.auth.signInWithPassword({
      email,
      password: rotatedPassword,
    });
    assert.equal(newCredsErr, null);
    assert(newCreds.session?.access_token, "Rotated phone/password must succeed");

    console.log("All Brick 04 live phone auth & session revocation assertions passed!");
  } finally {
    if (createdUserId) {
      await admin.from("auth_audit_events").delete().eq("target_user_id", createdUserId);
      await admin.from("app_identities").delete().eq("user_id", createdUserId);
      await admin.auth.admin.deleteUser(createdUserId);
    }
  }
}

main().catch((err) => {
  console.error("Auth verification failed:", err instanceof Error ? err.message : String(err));
  process.exitCode = 1;
});
