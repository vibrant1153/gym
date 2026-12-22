# Ethiopian Gym Platform — Foundation

Single-owner, multi-branch gym website and reception PWA built incrementally following `Gym-Prompts/gym-prompts/MASTER.md` and `ROADMAP.md`.

## Quick Start (Windows PowerShell)

1. See [docs/WINDOWS_SETUP.md](docs/WINDOWS_SETUP.md) for prerequisites, online Supabase setup, ports, and Git workflow.
2. Install packages:
   ```powershell
   npm install
   npx playwright install chromium
   ```
3. Copy `.env.example` to `.env.local` and add your Supabase credentials.
4. Run verification checks:
   ```powershell
   npm run env:check
   npm run typecheck
   npm run lint
   npm run test
   npm run test:e2e
   npm run build
   ```
