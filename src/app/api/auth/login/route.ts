import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { tryNormalizeEthiopianMobile } from "@/lib/auth/phone";
import { checkRateLimit } from "@/lib/auth/rate-limit";
import { getRoleHomePath } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const loginSchema = z.object({
  phone: z.string().min(1),
  password: z.string().min(1),
});

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || "local";
}

export async function POST(request: NextRequest) {
  const headers = { "Cache-Control": "private, no-store" };

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request payload." }, { status: 400, headers });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Phone number and password are required." },
      { status: 400, headers },
    );
  }

  const phoneResult = tryNormalizeEthiopianMobile(parsed.data.phone);
  if (!phoneResult.ok) {
    return NextResponse.json(
      { ok: false, error: "Enter a valid Ethiopian mobile number (09... or +2519...)." },
      { status: 400, headers },
    );
  }

  const ip = getClientIp(request);
  const limit = checkRateLimit(`login:${ip}:${phoneResult.e164}`, 10, 10 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many login attempts. Please wait and try again." },
      {
        status: 429,
        headers: { ...headers, "Retry-After": String(limit.retryAfterSeconds) },
      },
    );
  }

  try {
    // Resolve a stable, random Auth alias only on the server. Never accept one from the caller.
    const admin = createSupabaseAdminClient();
    const lookup = await admin.from("app_identities").select("user_id")
      .eq("phone_e164", phoneResult.e164).maybeSingle();
    if (lookup.error) throw lookup.error;
    const account = lookup.data ? await admin.auth.admin.getUserById(lookup.data.user_id) : null;
    if (account?.error) throw account.error;
    const email = account?.data.user?.email ?? crypto.randomUUID() + "@login.invalid";
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password: parsed.data.password,
    });

    if (error || !data.user) {
      if (error?.status === 429 || (error?.status ?? 0) >= 500 || error?.code === "email_provider_disabled") {
        return NextResponse.json({ ok: false, error: "Sign-in is temporarily unavailable." }, { status: 503, headers });
      }
      return NextResponse.json(
        { ok: false, error: "Invalid phone number or password." },
        { status: 401, headers },
      );
    }

    const { data: identity, error: identityErr } = await supabase
      .from("app_identities")
      .select("role, is_active, phone_e164")
      .eq("user_id", data.user.id)
      .maybeSingle();

    if (identityErr || !identity || !identity.is_active || data.user.id !== lookup.data?.user_id || identity.phone_e164 !== phoneResult.e164) {
      await supabase.auth.signOut({ scope: "local" });
      return NextResponse.json(
        { ok: false, error: "Account is inactive or not provisioned." },
        { status: 403, headers },
      );
    }

    const role = identity.role === "admin" ? "admin" : "customer";
    return NextResponse.json(
      {
        ok: true,
        role,
        phoneE164: identity.phone_e164,
        redirectTo: getRoleHomePath(role),
      },
      { status: 200, headers },
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: "Unable to complete login right now." },
      { status: 500, headers },
    );
  }
}
