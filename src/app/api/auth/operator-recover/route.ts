import { createClient } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { tryNormalizeEthiopianMobile, validatePasswordStrength } from "@/lib/auth/phone";
import { checkRateLimit } from "@/lib/auth/rate-limit";
import { getAuthenticatedIdentity } from "@/lib/auth/session";
import { requirePublicEnv } from "@/lib/env";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const recoverSchema = z.object({
  adminCurrentPassword: z.string().min(1),
  targetPhone: z.string().min(1),
  newPassword: z.string().optional(),
  newPhone: z.string().optional(),
  verificationReason: z.string().min(5).max(200),
});

export async function POST(request: NextRequest) {
  const headers = { "Cache-Control": "private, no-store" };
  const adminIdentity = await getAuthenticatedIdentity();
  if (!adminIdentity) {
    return NextResponse.json({ ok: false, error: "Authentication required." }, { status: 401, headers });
  }
  if (adminIdentity.role !== "admin") {
    return NextResponse.json({ ok: false, error: "Admin role required." }, { status: 403, headers });
  }

  const limit = checkRateLimit(`recover:${adminIdentity.userId}`, 10, 15 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many recovery attempts. Please wait." },
      { status: 429, headers: { ...headers, "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request payload." }, { status: 400, headers });
  }

  const parsed = recoverSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Admin password, target phone, and verification reason are required." },
      { status: 400, headers },
    );
  }

  const targetPhoneNorm = tryNormalizeEthiopianMobile(parsed.data.targetPhone);
  if (!targetPhoneNorm.ok) {
    return NextResponse.json(
      { ok: false, error: "Invalid target Ethiopian mobile number." },
      { status: 400, headers },
    );
  }

  const newPassword = parsed.data.newPassword?.trim() || undefined;
  const rawNewPhone = parsed.data.newPhone?.trim() || undefined;
  if (!newPassword && !rawNewPhone) {
    return NextResponse.json(
      { ok: false, error: "Specify a new password, a new phone number, or both." },
      { status: 400, headers },
    );
  }

  if (newPassword && !validatePasswordStrength(newPassword).ok) {
    return NextResponse.json(
      { ok: false, error: "New password must be 10–128 chars with letters and digits." },
      { status: 400, headers },
    );
  }

  let newPhoneNorm: string | undefined;
  if (rawNewPhone) {
    const res = tryNormalizeEthiopianMobile(rawNewPhone);
    if (!res.ok) {
      return NextResponse.json(
        { ok: false, error: "Invalid replacement Ethiopian mobile number." },
        { status: 400, headers },
      );
    }
    newPhoneNorm = res.e164;
  }

  // Reauthenticate operator before performing recovery
  const adminClient = createSupabaseAdminClient();
  const account = await adminClient.auth.admin.getUserById(adminIdentity.userId);
  const email = account.data.user?.email;
  if (!email || account.error) {
    return NextResponse.json({ok:false,error:"Account verification unavailable."},{status:503,headers});
  }
  const publicEnv = requirePublicEnv();
  const reauthClient = createClient(
    publicEnv.NEXT_PUBLIC_SUPABASE_URL,
    publicEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
  const { data: reauth, error: reauthErr } = await reauthClient.auth.signInWithPassword({
    email,
    password: parsed.data.adminCurrentPassword,
  });
  if (reauthErr || reauth.user?.id !== adminIdentity.userId) {
    return NextResponse.json(
      { ok: false, error: "Admin password verification failed." },
      { status: 401, headers },
    );
  }


  const { data: targetIdentity } = await adminClient
    .from("app_identities")
    .select("user_id, role, phone_e164")
    .eq("phone_e164", targetPhoneNorm.e164)
    .maybeSingle();

  if (!targetIdentity) {
    return NextResponse.json(
      { ok: false, error: "No matching account found for that phone number." },
      { status: 404, headers },
    );
  }

  if (targetIdentity.role !== "customer") {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Use owner handover rotation or the private CLI (`npm run admin:recover`) for admin accounts.",
      },
      { status: 403, headers },
    );
  }

  if (newPhoneNorm && newPhoneNorm !== targetIdentity.phone_e164) {
    const { data: duplicate, error: lookupError } = await adminClient
      .from("app_identities")
      .select("user_id")
      .eq("phone_e164", newPhoneNorm)
      .maybeSingle();
    if (lookupError) return NextResponse.json({ ok: false, error: "Could not check phone availability." }, { status: 503, headers });
    if (duplicate) {
      return NextResponse.json(
        { ok: false, error: "Replacement phone number is already registered." },
        { status: 409, headers },
      );
    }
  }

  const authUpdate: { password?: string; phone?: string; phone_confirm?: boolean } = {};
  if (newPassword) authUpdate.password = newPassword;
  if (newPhoneNorm && newPhoneNorm !== targetIdentity.phone_e164) {
    authUpdate.phone = newPhoneNorm;
    authUpdate.phone_confirm = true;
  }

  if (!authUpdate.password && !authUpdate.phone) {
    return NextResponse.json({ ok: false, error: "Choose a different phone number." }, { status: 400, headers });
  }

  const { error: authErr } = await adminClient.auth.admin.updateUserById(
    targetIdentity.user_id,
    authUpdate,
  );
  if (authErr) {
    return NextResponse.json(
      { ok: false, error: `Recovery update failed: ${authErr.message}` },
      { status: 400, headers },
    );
  }

  // Auth and Postgres writes are separate. Never acknowledge a partial handover.
  const partial = () => NextResponse.json(
    { ok: false, error: "Credentials changed but verification is incomplete. Contact the operator before continuing." },
    { status: 503, headers },
  );
  const { data: revokedCount, error: revokeError } = await adminClient.rpc("revoke_user_sessions", {
    target_user_id: targetIdentity.user_id,
  });
  if (newPhoneNorm && newPhoneNorm !== targetIdentity.phone_e164) {
    const { error: syncError } = await adminClient.from("app_identities")
      .update({ phone_e164: newPhoneNorm }).eq("user_id", targetIdentity.user_id).select("user_id").single();
    if (syncError) return partial();
  }
  if (revokeError || typeof revokedCount !== "number") return partial();

  const { error: auditError } = await adminClient.from("auth_audit_events").insert({
    event_type: "operator_recovery",
    actor_user_id: adminIdentity.userId,
    target_user_id: targetIdentity.user_id,
    verification_method: "manual_identity_check",
    note: parsed.data.verificationReason.trim(),
  });
  if (auditError) return partial();

  return NextResponse.json(
    {
      ok: true,
      recoveredPhone: newPhoneNorm ?? targetIdentity.phone_e164,
      revokedSessions: revokedCount ?? 0,
    },
    { status: 200, headers },
  );
}
