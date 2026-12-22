import { AlertTriangle, CheckCircle2, Server, ShieldCheck, Terminal } from "lucide-react";
import { getPublicEnvStatus, validateServerEnv } from "@/lib/env";

export const dynamic = "force-dynamic";

const STACK_ITEMS = [
  { name: "Next.js App Router", detail: "TypeScript strict + App Router shell" },
  { name: "Tailwind CSS", detail: "Mobile-first responsive layout" },
  { name: "Online Supabase SDK", detail: "@supabase/supabase-js & @supabase/ssr" },
  { name: "Vitest + Playwright", detail: "Unit & multi-viewport browser tests" },
] as const;

export default function HomePage() {
  const publicStatus = getPublicEnvStatus();
  const serverStatus = validateServerEnv(process.env, { requireServiceRole: false });
  const hasServiceRole = Boolean(serverStatus.data?.SUPABASE_SERVICE_ROLE_KEY);

  return (
    <>
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white"
              aria-hidden="true"
            >
              <Terminal className="h-4 w-4" />
            </span>
            <div>
              <p className="text-sm font-semibold text-slate-900">Brick 01 · Foundation Shell</p>
              <p className="text-xs text-slate-600">Local test loop &amp; online Supabase readiness</p>
            </div>
          </div>
          <nav aria-label="System endpoints" className="flex items-center gap-3 text-sm">
            <a
              href="/api/health"
              className="rounded-md border border-slate-300 px-3 py-1.5 font-medium text-slate-800 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
            >
              Health JSON
            </a>
          </nav>
        </div>
      </header>

      <main id="main-content" className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6">
        <section aria-labelledby="shell-heading" className="space-y-3">
          <p className="inline-flex items-center rounded-full bg-slate-200 px-3 py-1 text-xs font-medium text-slate-800">
            Brick 01 · No gym features yet
          </p>
          <h1 id="shell-heading" className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Application foundation &amp; environment verification
          </h1>
          <p className="max-w-2xl text-sm leading-6 text-slate-600 sm:text-base">
            This shell verifies strict TypeScript, responsive layout at phone and desktop sizes,
            test harnesses, and safe environment validation before building gym features in Brick 02+.
          </p>
        </section>

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
          <section
            aria-labelledby="env-status-heading"
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="env-status-heading" className="text-base font-semibold text-slate-900">
                  Environment Configuration
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  Key presence and format check (values are never displayed).
                </p>
              </div>
              {publicStatus.ok ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Configured
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-900">
                  <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                  Action needed
                </span>
              )}
            </div>

            {publicStatus.ok ? (
              <div className="mt-4 space-y-2 text-sm text-slate-700">
                <p className="rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-emerald-900">
                  Public Supabase settings are valid and ready for upcoming bricks.
                </p>
                <ul className="space-y-1.5 pt-1 text-xs text-slate-600">
                  <li>
                    <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-slate-900">
                      NEXT_PUBLIC_APP_URL
                    </code>{" "}
                    — valid
                  </li>
                  <li>
                    <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-slate-900">
                      NEXT_PUBLIC_SUPABASE_URL
                    </code>{" "}
                    — valid
                  </li>
                  <li>
                    <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-slate-900">
                      NEXT_PUBLIC_SUPABASE_ANON_KEY
                    </code>{" "}
                    — configured
                  </li>
                  <li>
                    <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-slate-900">
                      SUPABASE_SERVICE_ROLE_KEY
                    </code>{" "}
                    — {hasServiceRole ? "configured (server-only)" : "not set yet (needed in Brick 03/04)"}
                  </li>
                </ul>
              </div>
            ) : (
              <div
                role="alert"
                className="mt-4 space-y-3 rounded-lg border border-amber-300 bg-amber-50 p-3.5 text-sm text-amber-950"
              >
                <p className="font-medium">Missing or invalid environment settings:</p>
                <ul className="list-disc space-y-1 pl-5 text-xs leading-5">
                  {publicStatus.issues.map((issue) => (
                    <li key={issue.key}>
                      <code className="font-mono font-semibold">{issue.key}</code>: {issue.message}
                    </li>
                  ))}
                </ul>
                <p className="text-xs text-amber-900">
                  Copy <code className="font-mono">.env.example</code> to{" "}
                  <code className="font-mono">.env.local</code>, add keys from your online Supabase
                  project, then restart the server.
                </p>
              </div>
            )}
          </section>

          <section
            aria-labelledby="stack-heading"
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="stack-heading" className="text-base font-semibold text-slate-900">
                  Verified Stack &amp; Ports
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  Windows PowerShell workflow with hosted online Supabase.
                </p>
              </div>
              <ShieldCheck className="h-5 w-5 text-slate-700" aria-hidden="true" />
            </div>

            <ul className="mt-4 space-y-2.5">
              {STACK_ITEMS.map((item) => (
                <li
                  key={item.name}
                  className="flex items-start justify-between gap-3 rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-xs"
                >
                  <span className="font-medium text-slate-900">{item.name}</span>
                  <span className="text-right text-slate-600">{item.detail}</span>
                </li>
              ))}
            </ul>

            <div className="mt-4 flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700">
              <Server className="h-4 w-4 shrink-0 text-slate-600" aria-hidden="true" />
              <span>
                App port: <code className="font-mono font-semibold">3000</code> · Optional local
                Supabase ports: <code className="font-mono">54321–54323</code>
              </span>
            </div>
          </section>
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-4 text-xs text-slate-600 sm:px-6">
          <span>Foundation Shell · Brick 01</span>
          <span>See docs/WINDOWS_SETUP.md for setup and recovery</span>
        </div>
      </footer>
    </>
  );
}
