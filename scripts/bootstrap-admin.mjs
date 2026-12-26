import { randomUUID as aliasId } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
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
    return "Password must be 10–128 characters.";
  }
  if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) {
    return "Password must contain at least one letter and one digit.";
  }
  const weak = new Set(["password123", "1234567890", "admin12345", "qwerty1234", "changeme12"]);
  if (weak.has(pw.toLowerCase())) {
    return "Password is too common; choose a unique secret.";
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
  let rawPhone = args.phone;
  let password = args.password ?? (args["password-env"] ? process.env[args["password-env"]] : undefined);

  if (!rawPhone || !password) {
    const rl = readline.createInterface({ input, output });
    try {
      if (!rawPhone) {
        rawPhone = await rl.question("First admin Ethiopian mobile (e.g. 0911223344): ");
      }
      if (!password) {
        password = await rl.question("Initial admin password (min 10 chars, letters + digits): ");
      }
    } finally {
      rl.close();
    }
  }

  const phoneE164 = normalizeEthiopianMobile(rawPhone);
  if (!phoneE164) {
    console.error("Invalid Ethiopian mobile number. Use 09xxxxxxxx, 07xxxxxxxx, or +2519xxxxxxxx.");
    process.exitCode = 1;
    return;
  }

  const pwError = validatePassword(password);
  if (pwError) {
    console.error(pwError);
    process.exitCode = 1;
    return;
  }

  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // 1. Enforce one-time bootstrap lock
  const { data: settings, error: settingsErr } = await admin
    .from("installation_settings")
    .select("id, admin_bootstrapped_at")
    .eq("id", 1)
    .single();

  if (settingsErr) {
    console.error(
      `Cannot read installation_settings (${settingsErr.message}). Run Brick 03 & Brick 04 migrations first.`,
    );
    process.exitCode = 1;
    return;
  }

  const { data: existingAdmins, error: adminCheckErr } = await admin
    .from("app_identities")
    .select("user_id")
    .eq("role", "admin")
    .limit(1);

  if (adminCheckErr) {
    console.error(`Cannot check app_identities: ${adminCheckErr.message}`);
    process.exitCode = 1;
    return;
  }

  if (settings.admin_bootstrapped_at || (existingAdmins && existingAdmins.length > 0)) {
    console.error(
      "Bootstrap rejected: first admin has already been provisioned. No second bootstrap is permitted.\n" +
        "Use /admin handover or `npm run admin:recover` for operator-managed rotation.",
    );
    process.exitCode = 1;
    return;
  }

  // 2. Reject duplicate phone number
  const { data: duplicatePhone } = await admin
    .from("app_identities")
    .select("user_id")
    .eq("phone_e164", phoneE164)
    .maybeSingle();

  if (duplicatePhone) {
    console.error(`Phone number ${phoneE164} is already registered.`);
    process.exitCode = 1;
    return;
  }

  // 3. Provision auth user with confirmed phone (no SMS gateway needed for provisioning)
  const { data: created, error: createErr } = await admin.auth.admin.createUser({
    phone: phoneE164,
    email: aliasId()+"@login.invalid", email_confirm: true,
    password,
    phone_confirm: true,
    user_metadata: { provisioned_via: "cli_bootstrap" },
  });

  if (createErr || !created.user) {
    console.error(`Failed to provision admin user: ${createErr?.message ?? "Unknown error"}`);
    process.exitCode = 1;
    return;
  }

  const userId = created.user.id;

  const { error: identityErr } = await admin.from("app_identities").insert({
    user_id: userId,
    role: "admin",
    phone_e164: phoneE164,
    is_active: true,
  });

  if (identityErr) {
    await admin.auth.admin.deleteUser(userId);
    console.error(`Failed inserting app_identities (rolled back auth user): ${identityErr.message}`);
    process.exitCode = 1;
    return;
  }

  const { error: lockErr } = await admin
    .from("installation_settings")
    .update({ admin_bootstrapped_at: new Date().toISOString() })
    .eq("id", 1)
    .is("admin_bootstrapped_at", null);

  if (lockErr) {
    console.error(`Warning: admin created, but locking bootstrap failed: ${lockErr.message}`);
  }

  await admin.from("auth_audit_events").insert({
    event_type: "admin_bootstrap",
    actor_user_id: userId,
    target_user_id: userId,
    verification_method: "cli_private",
    note: "Initial private CLI admin provisioning",
  });

  console.log(`Initial admin provisioned privately for ${phoneE164}.`);
  console.log("One-time bootstrap is now locked. Sign in at /login.");
}

main().catch((err) => {
  console.error("Admin bootstrap failed:", err instanceof Error ? err.message : String(err));
  process.exitCode = 1;
});
