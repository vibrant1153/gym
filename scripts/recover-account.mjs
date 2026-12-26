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

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const item = argv[i];
    if (item?.startsWith("--")) {
      const key = item.slice(2);
      const next = argv[i + 1];
      if (next && !next.startsWith("--")) {
        args[key] = next;
        i++;
      } else {
        args[key] = "true";
      }
    }
  }
  return args;
}

function normalizeEthiopianMobile(rawInput) {
  const trimmed = String(rawInput ?? "").trim();
  const hasPlus = trimmed.startsWith("+");
  const digits = trimmed.replace(/[\s\-().]/g, "").replace(/^\+/, "");
  if (!/^\d+$/.test(digits)) return null;

  let national = null;
  if (digits.startsWith("251") && digits.length === 12) national = digits.slice(3);
  else if (!hasPlus && digits.startsWith("0") && digits.length === 10) national = digits.slice(1);
  else if (!hasPlus && (digits.startsWith("9") || digits.startsWith("7")) && digits.length === 9)
    national = digits;

  if (!national || !/^[79]\d{8}$/.test(national)) return null;
  return `+251${national}`;
}

function validatePassword(pw) {
  if (typeof pw !== "string" || pw.length < 10 || pw.length > 128) {
    return "New password must be 10–128 characters.";
  }
  if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) {
    return "New password must contain at least one letter and one digit.";
  }
  return null;
}

async function main() {
  const env = loadEnvLocal();
  const supabaseUrl = (env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim();
  const serviceKey = (env.SUPABASE_SERVICE_ROLE_KEY ?? "").trim();

  if (!supabaseUrl || !serviceKey) {
    console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local");
    process.exitCode = 1;
    return;
  }

  const args = parseArgs(process.argv.slice(2));
  const targetPhone = normalizeEthiopianMobile(args["target-phone"]);
  const newPhone = args["new-phone"] ? normalizeEthiopianMobile(args["new-phone"]) : null;
  const newPassword = args["new-password"] ?? process.env.GYM_RECOVERY_PASSWORD;
  const reason = (args.reason ?? "").trim();

  if (!targetPhone) {
    console.error(
      "Usage: npm run admin:recover -- --target-phone 0911223344 --reason \"Verified ID in person\" [--new-password \"...\"] [--new-phone 0911998877]",
    );
    process.exitCode = 1;
    return;
  }

  if (!reason || reason.length < 5) {
    console.error("A verification --reason (at least 5 characters) is required for auditability.");
    process.exitCode = 1;
    return;
  }

  if (args["new-phone"] && !newPhone) {
    console.error("Invalid --new-phone Ethiopian mobile number.");
    process.exitCode = 1;
    return;
  }

  if (!newPassword && !newPhone) {
    console.error("Specify --new-password, --new-phone, or both.");
    process.exitCode = 1;
    return;
  }

  if (newPassword) {
    const pwErr = validatePassword(newPassword);
    if (pwErr) {
      console.error(pwErr);
      process.exitCode = 1;
      return;
    }
  }

  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: identity, error: lookupErr } = await admin
    .from("app_identities")
    .select("user_id, role, phone_e164")
    .eq("phone_e164", targetPhone)
    .maybeSingle();

  if (lookupErr || !identity) {
    console.error(`No identity found for ${targetPhone}.`);
    process.exitCode = 1;
    return;
  }

  if (newPhone && newPhone !== targetPhone) {
    const { data: dup } = await admin
      .from("app_identities")
      .select("user_id")
      .eq("phone_e164", newPhone)
      .maybeSingle();
    if (dup) {
      console.error(`Cannot assign ${newPhone}: phone number is already in use.`);
      process.exitCode = 1;
      return;
    }
  }

  const updatePayload = {};
  if (newPassword) updatePayload.password = newPassword;
  if (newPhone) {
    updatePayload.phone = newPhone;
    updatePayload.phone_confirm = true;
  }

  const { error: authUpdateErr } = await admin.auth.admin.updateUserById(
    identity.user_id,
    updatePayload,
  );
  if (authUpdateErr) {
    console.error(`Failed updating auth user: ${authUpdateErr.message}`);
    process.exitCode = 1;
    return;
  }

  if (newPhone) {
    const { error: idUpdateErr } = await admin
      .from("app_identities")
      .update({ phone_e164: newPhone })
      .eq("user_id", identity.user_id);
    if (idUpdateErr) {
      console.error(`Failed updating app_identities phone: ${idUpdateErr.message}`);
      process.exitCode = 1;
      return;
    }
  }

  const { data: revokedCount, error: revokeErr } = await admin.rpc("revoke_user_sessions", {
    target_user_id: identity.user_id,
  });
  if (revokeErr) {
    console.error(`Warning: credentials updated but session revocation returned: ${revokeErr.message}`);
  }

  await admin.from("auth_audit_events").insert({
    event_type: "operator_recovery",
    actor_user_id: null,
    target_user_id: identity.user_id,
    verification_method: "manual_identity_check",
    note: reason.slice(0, 200),
  });

  console.log(
    `Operator recovery complete for ${identity.role} (${newPhone ?? targetPhone}). Revoked ${revokedCount ?? 0} active session(s).`,
  );
}

main().catch((err) => {
  console.error("Account recovery failed:", err instanceof Error ? err.message : String(err));
  process.exitCode = 1;
});
