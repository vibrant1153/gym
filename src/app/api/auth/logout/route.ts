import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST() {
  const headers = { "Cache-Control": "private, no-store" };

  try {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut({ scope: "local" });
  } catch {
    // Still return clean logout response to clear client state
  }

  return NextResponse.json({ ok: true, redirectTo: "/login" }, { status: 200, headers });
}
