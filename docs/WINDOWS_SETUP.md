# Windows Setup, Ports, Supabase & Git Workflow

This project targets Windows PowerShell for local development and uses **hosted (online) Supabase** as the primary free development backend (with optional local Supabase CLI + Docker documented below).

## 1. Prerequisites (Windows)

- **Node.js**: v24.x (LTS or current stable; verified with `v24.16.0`) and `npm` (`11.x`)
- **Git**: Git for Windows (`2.x`)
- **Online Supabase account** (Free tier): [https://supabase.com](https://supabase.com)
- **Playwright Chromium browser**: Installed via `npx playwright install chromium` after `npm install`

## 2. Local Ports Reference

| Service | Default Port | URL | Notes |
| --- | --- | --- | --- |
| Next.js Dev / Prod Server | `3000` | `http://localhost:3000` | Primary web app & Playwright target |
| Next.js Health Endpoint | `3000` | `http://localhost:3000/api/health` | Returns `200` when public env is valid, `503` when missing |
| Optional Local Supabase API | `54321` | `http://127.0.0.1:54321` | Only if using Docker + `npx supabase start` |
| Optional Local Postgres | `54322` | `postgresql://127.0.0.1:54322/postgres` | Only if using local Supabase |
| Optional Local Supabase Studio | `54323` | `http://127.0.0.1:54323` | Only if using local Supabase |

## 3. Environment Setup (Hosted Online Supabase)

1. Install dependencies from the project root:
   ```powershell
   npm install
   npx playwright install chromium
   ```
2. Copy `.env.example` to `.env.local`:
   ```powershell
   Copy-Item .env.example .env.local
   ```
3. In the [Supabase Dashboard](https://supabase.com/dashboard), create a free project (or open your dedicated project for this installation).
4. Go to **Project Settings -> Data API / API Keys** and copy:
   - **Project URL** -> `NEXT_PUBLIC_SUPABASE_URL`
   - **Anon / Publishable key** -> `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **Service Role / Secret key** -> `SUPABASE_SERVICE_ROLE_KEY` (server-only; required starting in Brick 03/04; **never** expose in `NEXT_PUBLIC_*` or commit to Git)
5. Validate your environment without printing secrets:
   ```powershell
   npm run env:check
   ```

### Optional: Local Supabase Prerequisites (Not Required When Using Online Supabase)

If you ever want to run Supabase offline on Windows:
1. Install **Docker Desktop for Windows** (with WSL 2 backend enabled) and start it.
2. Run `npx supabase init` (or use `supabase/` once migrations are added in Brick 03) and `npx supabase start`.
3. Copy the printed local `API URL`, `anon key`, and `service_role key` into `.env.local`.

## 4. Daily Commands (PowerShell)

```powershell
# Start development server (defaults to port 3000; pass --port if 3000 is busy)
npm run dev
npm run dev -- --port 3005

# If port 3000 is already occupied on your machine, inspect the process:
Get-NetTCPConnection -LocalPort 3000 | Select-Object LocalAddress,LocalPort,State,OwningProcess

# Validate environment configuration
npm run env:check

# Typecheck, lint, unit tests, browser tests, production build
npm run typecheck
npm run lint
npm run test
npm run test:e2e
npm run build
```

## 5. Git Workflow (Brick-by-Brick)

1. Never commit `.env.local` or any real secrets (`.gitignore` excludes `.env*` except `.env.example`).
2. Keep `package-lock.json` committed so dependency versions remain pinned and reproducible across installations.
3. Work strictly one brick at a time:
   - Implement and run all automated checks.
   - Run the manual test checklist.
   - Only after `PASS NN`, update `Gym-Prompts/gym-prompts/PROGRESS.md` and create a clean Git checkpoint commit for that brick.
