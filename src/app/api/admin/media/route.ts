import { NextResponse, type NextRequest } from "next/server";
import { getAuthenticatedIdentity } from "@/lib/auth/session";
import { siteMediaCollectionSchema } from "@/lib/media/gallery";
import {
  getSiteMediaConfig,
  resetSiteMediaConfig,
  saveSiteMediaConfig,
} from "@/lib/media/store";

export async function GET() {
  const headers = { "Cache-Control": "private, no-store" };
  const identity = await getAuthenticatedIdentity();
  if (!identity) {
    return NextResponse.json({ ok: false, error: "Authentication required." }, { status: 401, headers });
  }
  if (identity.role !== "admin") {
    return NextResponse.json({ ok: false, error: "Admin role required." }, { status: 403, headers });
  }

  const items = await getSiteMediaConfig();
  return NextResponse.json({ ok: true, items }, { status: 200, headers });
}

export async function PUT(request: NextRequest) {
  const headers = { "Cache-Control": "private, no-store" };
  const identity = await getAuthenticatedIdentity();
  if (!identity) {
    return NextResponse.json({ ok: false, error: "Authentication required." }, { status: 401, headers });
  }
  if (identity.role !== "admin") {
    return NextResponse.json({ ok: false, error: "Admin role required." }, { status: 403, headers });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON payload." }, { status: 400, headers });
  }

  const payload = body as { reset?: boolean; items?: unknown };
  if (payload?.reset === true) {
    const items = await resetSiteMediaConfig();
    return NextResponse.json({ ok: true, items }, { status: 200, headers });
  }

  const parsed = siteMediaCollectionSchema.safeParse(payload?.items);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid media configuration.",
      },
      { status: 400, headers },
    );
  }

  const saved = await saveSiteMediaConfig(parsed.data);
  return NextResponse.json({ ok: true, items: saved }, { status: 200, headers });
}
