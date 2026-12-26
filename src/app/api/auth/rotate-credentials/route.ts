import { createClient } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { tryNormalizeEthiopianMobile, validatePasswordStrength } from "@/lib/auth/phone";
import { checkRateLimit } from "@/lib/auth/rate-limit";
import { getAuthenticatedIdentity } from "@/lib/auth/session";
import { requirePublicEnv } from "@/lib/env";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const rotateSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().optional(),
  newPhone: z.string().optional(),
  verificationConfirmed: z.boolean().optional(),
  verificationNote: z.string().optional(),
  isHandover: z.boolean().optional(),
});

export async function POST(request: NextRequest) {
  const headers = { "Cache-Control": "private, no-store" };
  const identity = await getAuthenticatedIdentity();
  if (!identity) {
    return NextResponse.json({ ok: false, error: "Authentication required." }, { status: 401, headers });
  }

  const limit = checkRateLimit(`rotate:${identity.userId}`, 8, 15 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many credential update attempts. Please wait." },
      { status: 429, headers: { ...headers, "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request payload." }, { status: 400, headers });
  }

  const parsed = rotateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Current password and at least one update field are required." },
      { status: 400, headers },
    );
  }

  const newPassword = parsed.data.newPassword?.trim() || undefined;
  const rawNewPhone = parsed.data.newPhone?.trim() || undefined;

  if (parsed.data.isHandover && (identity.role !== "admin" || !newPassword)) {
    return NextResponse.json(
      { ok: false, error: "Owner handover requires an admin and a new password." },
      { status: 400, headers },
    );
  }

  if (!newPassword && !rawNewPhone) {
    return NextResponse.json(
      { ok: false, error: "Provide a new password, a new phone number, or both." },
      { status: 400, headers },
    );
  }

  if (newPassword) {
    const pwCheck = validatePasswordStrength(newPassword);
    if (!pwCheck.ok) {
      return NextResponse.json(
        { ok: false, error: "New password must be 10–128 chars with letters and digits." },
        { status: 400, headers },
      );
    }
    if (newPassword === parsed.data.currentPassword) {
      return NextResponse.json(
        { ok: false, error: "New password must differ from current password." },
        { status: 400, headers },
      );
    }
  }

  let normalizedNewPhone: string | undefined;
  if (rawNewPhone) {
    if (identity.role !== "admin") {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Customer phone rotation requires operator-managed identity verification at reception.",
        },
        { status: 403, headers },
      );
    }

    if (!parsed.data.verificationConfirmed || (parsed.data.verificationNote?.trim().length ?? 0) < 5) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Confirm phone ownership / manual identity verification with a short verification note.",
        },
        { status: 400, headers },
      );
    }

    const phoneResult = tryNormalizeEthiopianMobile(rawNewPhone);
    if (!phoneResult.ok) {
      return NextResponse.json(
        { ok: false, error: "Enter a valid Ethiopian mobile number (09... or +2519...)." },
        { status: 400, headers },
      );
    }
    normalizedNewPhone = phoneResult.e164;
  }

  // Reauthenticate current user with a stateless client before mutating credentials.
  const adminClient = createSupabaseAdminClient();
  const account = await adminClient.auth.admin.getUserById(identity.userId);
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
    password: parsed.data.currentPassword,
  });

  if (reauthErr || reauth.user?.id !== identity.userId) {
    return NextResponse.json(
      { ok: false, error: "Current password verification failed." },
      { status: 401, headers },
    );
  }



  if (normalizedNewPhone && normalizedNewPhone !== identity.phoneE164) {
    const { data: duplicate, error: lookupError } = await adminClient
      .from("app_identities")
      .select("user_id")
      .eq("phone_e164", normalizedNewPhone)
      .neq("user_id", identity.userId)
      .maybeSingle();

    if (lookupError) return NextResponse.json({ ok: false, error: "Could not check phone availability." }, { status: 503, headers });
    if (duplicate) {
      return NextResponse.json(
        { ok: false, error: "That phone number is already registered to another account." },
        { status: 409, headers },
      );
    }
  }

  const authUpdate: { password?: string; phone?: string; phone_confirm?: boolean } = {};
  if (newPassword) authUpdate.password = newPassword;
  if (normalizedNewPhone && normalizedNewPhone !== identity.phoneE164) {
    authUpdate.phone = normalizedNewPhone;
    authUpdate.phone_confirm = true;
  }

  if (!authUpdate.password && !authUpdate.phone) {
    return NextResponse.json({ ok: false, error: "Choose a different phone number." }, { status: 400, headers });
  }

  const { error: updateUserErr } = await adminClient.auth.admin.updateUserById(
    identity.userId,
    authUpdate,
  );

  if (updateUserErr) {
    return NextResponse.json(
      { ok: false, error: `Could not update credentials: ${updateUserErr.message}` },
      { status: 400, headers },
    );
  }

  // Auth and Postgres writes are separate. Never acknowledge a partial handover.
  const partial = () => NextResponse.json(
    { ok: false, error: "Credentials changed but verification is incomplete. Contact the operator before continuing." },
    { status: 503, headers },
  );
  const { data: revokedCount, error: revokeError } = await adminClient.rpc("revoke_user_sessions", {
    target_user_id: identity.userId,
  });
  if (normalizedNewPhone && normalizedNewPhone !== identity.phoneE164) {
    const { error: syncError } = await adminClient.from("app_identities")
      .update({ phone_e164: normalizedNewPhone }).eq("user_id", identity.userId).select("user_id").single();
    if (syncError) return partial();
  }
  if (revokeError || typeof revokedCount !== "number") return partial();

  const eventType =
    identity.role === "admin" && parsed.data.isHandover
      ? "owner_handover"
      : normalizedNewPhone
        ? "phone_rotated"
        : "password_rotated";

  const { error: auditError } = await adminClient.from("auth_audit_events").insert({
    event_type: eventType,
    actor_user_id: identity.userId,
    target_user_id: identity.userId,
    verification_method: normalizedNewPhone ? "manual_identity_check" : "reauth_password",
    note: parsed.data.verificationNote?.trim().slice(0, 200) ?? "User-initiated credential rotation",
  });
  if (auditError) return partial();
  if (eventType === "owner_handover") {
    const { error: stampError } = await adminClient.from("installation_settings")
      .update({ owner_handover_at: new Date().toISOString() }).eq("id", 1).select("id").single();
    if (stampError) return partial();
  }

  // Clear local browser cookies so caller re-authenticates cleanly with rotated credentials.
  const serverSupabase = await createSupabaseServerClient();
  await serverSupabase.auth.signOut({ scope: "local" });

  return NextResponse.json(
    {
      ok: true,
      requiresRelogin: true,
      redirectTo: "/login?rotated=1",
      phoneE164: normalizedNewPhone ?? identity.phoneE164,
    },
    { status: 200, headers },
  );
}
