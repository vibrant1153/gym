import { NextRequest } from "next/server";
import { beforeEach, expect, it, vi } from "vitest";
import { POST } from "@/app/api/auth/rotate-credentials/route";

const mocks = vi.hoisted(() => ({
  login: vi.fn(), update: vi.fn(), revoke: vi.fn(), audit: vi.fn(),
  stamp: vi.fn(), logout: vi.fn(), identity: vi.fn(),
}));
vi.mock("@/lib/auth/session", () => ({ getAuthenticatedIdentity: mocks.identity }));
vi.mock("@/lib/auth/rate-limit", () => ({ checkRateLimit: () => ({ allowed: true }) }));
vi.mock("@/lib/env", () => ({ requirePublicEnv: () => ({}) }));
vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({ auth: { signInWithPassword: mocks.login } }),
}));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: () => ({ auth: { signOut: mocks.logout } }),
}));
vi.mock("@/lib/supabase/admin", () => ({
  createSupabaseAdminClient: () => ({
    auth: { admin: { getUserById: async () => ({data:{user:{email:"unit@login.invalid"}}}), updateUserById: mocks.update } },
    rpc: mocks.revoke,
    from: (table: string) => {
      if (table === "auth_audit_events") return { insert: mocks.audit };
      if (table !== "installation_settings") throw Error("Unexpected write");
      return { update: () => ({ eq: () => ({ select: () => ({ single: mocks.stamp }) }) }) };
    },
  }),
}));
beforeEach(() => {
  vi.resetAllMocks();
  mocks.identity.mockResolvedValue({ userId: "owner", role: "admin", phoneE164: "+251911111111" });
  mocks.login.mockResolvedValue({ data: { user: { id: "owner" } }, error: null });
  mocks.revoke.mockResolvedValue({ data: 1, error: null });
  for (const mock of [mocks.update, mocks.audit, mocks.stamp]) mock.mockResolvedValue({ error: null });
});
const rotate = (newPassword = "TestOnly-45678", isHandover = true) =>
  POST(new NextRequest("http://localhost/api/auth/rotate-credentials", {
    method: "POST", body: JSON.stringify({ currentPassword: "TestOnly-12345", newPassword, isHandover }),
  }));

it("requires a fresh password for handover", async () => {
  expect((await rotate("")).status).toBe(400);
  expect(mocks.update).not.toHaveBeenCalled();
});
it("rejects a mismatched reauthentication identity", async () => {
  mocks.login.mockResolvedValue({ data: { user: { id: "other" } }, error: null });
  expect((await rotate()).status).toBe(401);
  expect(mocks.update).not.toHaveBeenCalled();
});
it.each(["revoke", "audit", "stamp"] as const)("reports incomplete %s", async key => {
  mocks[key].mockResolvedValue({ error: { message: "test failure" } });
  const response = await rotate();
  expect(response.status).toBe(503);
  expect((await response.json()).ok).toBe(false);
  if (key !== "stamp") expect(mocks.stamp).not.toHaveBeenCalled();
});
it("revokes the old sessions before acknowledging handover", async () => {
  expect((await rotate()).status).toBe(200);
  expect(mocks.revoke).toHaveBeenCalledWith("revoke_user_sessions", { target_user_id: "owner" });
  expect(mocks.stamp).toHaveBeenCalledOnce();
  expect(mocks.logout).toHaveBeenCalledOnce();
});
it("keeps routine changes separate from handover", async () => {
  expect((await rotate(undefined, false)).status).toBe(200);
  expect(mocks.stamp).not.toHaveBeenCalled();
});
