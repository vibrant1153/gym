import { NextResponse } from "next/server";
import { getPublicEnvStatus } from "@/lib/env";

export const dynamic = "force-dynamic";

export async function GET() {
  const status = getPublicEnvStatus();

  return NextResponse.json(
    {
      ok: status.ok,
      status: status.ok ? "configured" : "missing_configuration",
      missingKeys: status.missingKeys,
      issues: status.issues.map(({ key, code, message }) => ({ key, code, message })),
      checkedAt: new Date().toISOString(),
    },
    { status: status.ok ? 200 : 503 },
  );
}
