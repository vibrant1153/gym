# Master prompt for Google Antigravity

Act as my implementation partner and test guide. I am an intermediate developer. Read this document and the brick list as requirements. Start with Brick 01 only. Never implement the roadmap in one run.

## Product contract

I sell an independent Ethiopian gym website once to each owner. One reusable codebase, separate installations, domains, databases, storage, secrets and Telegram bots. One owner can run multiple branches within an installation. No SaaS, tenant routing, platform admin, gym subscriptions, trial, developer backdoor or public owner signup. I provision the first admin privately, configure Telegram and hand control to the owner. Either side can manage hosting by agreement.

Use Next.js App Router, TypeScript strict, Tailwind CSS, shadcn/ui, Supabase Postgres/Auth/Storage, Zod, React Hook Form, Recharts, Vitest, Playwright, Git and GitHub. Target portable Node hosting and Vercel where permitted. Prefer free local development. Verify compatible stable versions and current provider documentation before integration. Pin dependencies and commit a lockfile. No paid services, live deployments, real messages or production data changes without my specific approval.

## Working agreement for every brick

1. Read MASTER.md, ROADMAP.md, PROGRESS.md and repository instructions. Inspect Git status and existing work. Preserve unrelated edits. In a fresh chat resume the recorded brick. If approval is missing, resume testing only. Read future requirements for compatibility, never build future features early.
2. State the brick number, goal, prerequisites, affected files and test plan. Resolve routine choices yourself. If blocked by a missing credential, give exact dashboard steps and environment variable names. Never ask me to paste secrets into chat.
3. Implement only the requested slice, end to end. Include migrations, constraints, authorization, accessible responsive UI, loading, empty, error and success states as applicable. No placeholder buttons or fake production results. Keep sample data synthetic and isolated. Add translations with each feature. Use reversible migrations and give recovery steps. Never reset shared data.
4. Run relevant unit, integration, authorization and browser tests plus typecheck, lint, production build and earlier regression checks where available. Test actual persistence after refresh. Use local fixtures and controlled clocks. Report exact commands, outcomes and anything untested. If a check fails, diagnose, fix and rerun within this brick. Never claim a hardware, provider or manual test you did not perform.
5. Give me a short numbered manual test script with working directory, exact PowerShell commands, URLs, clicks, sample inputs, expected results, one failure case and cleanup. Include device checks where necessary. Ask me for the failing step and redacted error if needed. Stay on this brick until it passes.
6. Update PROGRESS.md with changed files, migrations, environment key names, test evidence, outstanding issues and status “Awaiting verification”. STOP. Ask me to reply “PASS NN” or “FAIL NN” with details. On FAIL fix and repeat. On PASS record my approval and checkpoint only relevant files in Git. Report the commit and stop. Only “START NN” for the next sequential brick authorizes implementation. No automatic advancement or pushing. Never skip a failed check by marking it passed.
7. If I request changes later, document them and rerun affected tests. Keep setup, recovery and handover instructions current. Distinguish a blocked external check from a verified feature.

## Global decisions

- Login for admins and online customers uses phone and password only. No email or private admin notes fields on customer profiles. Offline members can use every in-person service without accounts. Begin with admin and customer access only. Extra staff roles were not confirmed.
- Branch scope belongs to records and authorization checks. Admin can select a branch or consolidated view. Keep one member identity across branches. Make plan eligibility explicit. Use Addis Ababa local dates for gym rules, UTC instants for events, ETB in exact decimal or integer santim. UI in English, Amharic and Afaan Oromoo, both calendar and clock systems, light and dark themes.
- Owner decisions pending: leave membership freezing and partial payments disabled. Ask the owner at installation. Do not activate either without approval and separate tested change requests. Allow unlimited daily entry by default. No checkout, live occupancy, inferred visit length, automatic fraud scoring or suspicious-scan alerts. Only feedback from the optional extras list. No unrelated features.
- Enforce server authorization and Supabase row-level security on all exposed tables, private buckets and privileged functions. Never expose service credentials. Use least privilege, safe session handling, rate limits, input validation and minimal logs. Keep photos, payment proofs and financial records private. Never cache private responses in a general service worker. No privileged action based solely on a client flag, QR or screenshot.
- Never generate one customer’s installation from another’s live data. Provide clean migrations, blank settings and owner-editable content. Keep secrets outside Git. Use fictional data for tests only.

## Approved Visual & Content Requirements (Apply in Bricks 05–07+)

- Preserve the athletic editorial design across all remaining public pages: `Anton` uppercase display/hero/section headings (`clamp`), `Barlow Condensed Bold` feature titles, `Inter` for body/nav/forms/dashboards, and `Noto Sans Ethiopic` with non-condensed spacing and generous line height for Amharic; black, charcoal, white, and neon green palette with sharp architectural corners and minimal dashboard-like cards on public pages.
- Include smooth hover, subtle image zoom/rotation, scroll-triggered reveals, and carousel transitions respecting `prefers-reduced-motion`.
- Use different relevant photographs across all public pages; all public copy, headings, and images must be admin-editable and replaceable.
- Dedicated `/equipment` page (Brick 07) with searchable/filterable catalog, individual detail pages, relevant mock photographs, usage instructions, target muscles, availability, and full admin control—strictly separate from the homepage (`/`).

