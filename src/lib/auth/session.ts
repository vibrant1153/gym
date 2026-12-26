import { redirect } from "next/navigation";
import type { AppRole } from "@/lib/db/types";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface AuthenticatedIdentity {
  userId: string;
  role: AppRole;
  phoneE164: string;
  isActive: boolean;
}

/**
 * Resolve the currently authenticated identity using server-verified
 * `supabase.auth.getUser()` (which validates active session presence in GoTrue).
 */
export async function getAuthenticatedIdentity(): Promise<AuthenticatedIdentity | null> {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return null;
    }

    const { data: identity, error: identityError } = await supabase
      .from("app_identities")
      .select("user_id, role, phone_e164, is_active")
      .eq("user_id", user.id)
      .maybeSingle();

    if (identityError || !identity || !identity.is_active) {
      return null;
    }

    return {
      userId: identity.user_id,
      role: identity.role as AppRole,
      phoneE164: identity.phone_e164,
      isActive: identity.is_active,
    };
  } catch {
    return null;
  }
}

/** Require an active authenticated user in a Server Component, else redirect to /login. */
export async function requireAuthenticatedPage(): Promise<AuthenticatedIdentity> {
  const identity = await getAuthenticatedIdentity();
  if (!identity) {
    redirect("/login");
  }
  return identity;
}

/** Require an active admin in a Server Component, redirecting customers to /portal. */
export async function requireAdminPage(): Promise<AuthenticatedIdentity> {
  const identity = await requireAuthenticatedPage();
  if (identity.role !== "admin") {
    redirect("/portal");
  }
  return identity;
}

export function getRoleHomePath(role: AppRole): "/admin" | "/portal" {
  return role === "admin" ? "/admin" : "/portal";
}
