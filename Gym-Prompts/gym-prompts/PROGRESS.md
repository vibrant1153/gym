# Progress

Record evidence and approvals below each entry.

- [x] 01 Foundation and local test loop
  - **Status**: Approved (`PASS 01` — verified via user screenshot on 2026-12-22)
  - **Backend mode**: Hosted (online) Supabase selected by user (optional local Supabase prerequisites documented)
  - **Changed / added files**: `.env.example`, `.gitignore`, `README.md`, `components.json`, `docs/WINDOWS_SETUP.md`, `eslint.config.mjs`, `next.config.ts`, `package.json`, `package-lock.json`, `playwright.config.ts`, `postcss.config.mjs`, `scripts/check-env.mjs`, `scripts/run-e2e.mjs`, `src/app/api/health/route.ts`, `src/app/globals.css`, `src/app/icon.svg`, `src/app/layout.tsx`, `src/app/page.tsx`, `src/lib/env.ts`, `src/lib/supabase/client.ts`, `src/lib/supabase/server.ts`, `src/lib/utils.ts`, `supabase/README.md`, `tests/e2e/shell.spec.ts`, `tests/unit/env.test.ts`, `tsconfig.json`, `vitest.config.mts`, `Gym-Prompts/gym-prompts/PROGRESS.md`
  - **Migrations**: None (schema begins in Brick 03)
  - **Environment key names**: `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
  - **Test evidence**:
    - `npm run env:check` (before configuring `.env.local`): exited `1` with helpful missing-key diagnostics and zero secret values printed.
    - `npm run env:check` (with configured `.env.local`): exited `0`, confirming valid `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` with all secret values redacted.
    - `npm run dev -- --port 3005`: `/api/health` returned HTTP `200`, and user screenshot confirmed `/` renders the green **Configured** state cleanly.
    - `npm run typecheck` (`tsc --noEmit`): passed (`0` errors).
    - `npm run lint` (`eslint .`): passed (`0` warnings/errors).
    - `npm run test` (`vitest run`): `5 passed` in `tests/unit/env.test.ts` (including secret non-leakage check).
    - `npm run build` (`next build`): passed (compiled `/`, `/_not-found`, `/api/health`, `/icon.svg` with `.env.local`).
    - `npm run test:e2e` (`node scripts/run-e2e.mjs`): `4 passed` across `chromium-desktop` (`1280x800`) and `chromium-mobile` (`390x844`) on port `3100` (zero console/page errors, zero horizontal overflow).
    - Live configured-server probe (`next start --port 3102`): `/api/health` returned HTTP `200` (`"ok":true,"status":"configured"`), `/` rendered `"Public Supabase settings are valid"` and `"configured (server-only)"`, and `git status --short` confirmed `.env.local` is ignored.
  - **Notes / outstanding items**:
    - Security reminder: rotate the `SUPABASE_SERVICE_ROLE_KEY` (`sb_secret_...`) shared in chat via Supabase Dashboard before Brick 03/04 or production handover, and update `.env.local` locally.
    - Bundled Playwright Chromium download encountered a transient TLS error (`ERR_SSL_DECRYPTION_FAILED_OR_BAD_RECORD_MAC`), so `playwright.config.ts` falls back to system Chrome (`C:\Program Files\Google\Chrome\Application\chrome.exe`) when bundled Chromium is absent.
- [ ] 02 Branding, themes and Ethiopian localization
- [ ] 03 Database and branch boundaries
- [ ] 04 Phone login and owner handover
- [ ] 05 Owner settings and branches
- [ ] 06 Public pages and content editor
- [ ] 07 Dedicated equipment catalog
- [ ] 08 Plan builder and membership rules
- [ ] 09 Registration and customer portal
- [ ] 10 Cash, renewals and receipts
- [ ] 11 Transfer proof and admin approval
- [ ] 12 Digital and printed QR cards
- [ ] 13 Reception scanner and check-in
- [ ] 14 Offline reception
- [ ] 15 Telegram automation
- [ ] 16 Expenses and business reports
- [ ] 17 Feedback and full acceptance testing
- [ ] 18 Hosting, monitoring and repeatable sale
