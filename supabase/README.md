# Supabase Setup Notes

This installation uses **online (hosted) Supabase** during development and production.

- Versioned SQL migrations, RLS policies, and isolated test fixtures will be added starting in **Brick 03** (`supabase/migrations/`).
- No database tables or gym domain entities exist in **Brick 01**.
- Never commit database passwords, `SUPABASE_SERVICE_ROLE_KEY`, or `.env.local` to Git.
- Keep separate Supabase projects per gym owner installation—never share a project or copy live customer data between installations.
