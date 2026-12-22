# Supabase Migrations & Verification

This installation uses **online (hosted) Supabase** as its primary database (with full compatibility for local Supabase CLI migrations).

- **Brick 03 forward migration**: `supabase/migrations/202612220001_brick03_core_boundaries.sql`
- **Reversible rollback**: `supabase/migrations/rollback/202612220001_brick03_core_boundaries.down.sql`
- **Architecture & ER Diagram**: See [`docs/DATABASE_ARCHITECTURE.md`](../docs/DATABASE_ARCHITECTURE.md)

## Apply & Verify Brick 03 (Online Supabase)

1. Open Supabase Dashboard → **SQL Editor → New query** and run `supabase/migrations/202612220001_brick03_core_boundaries.sql`.
2. Run the automated direct-API RLS verification suite:
   ```powershell
   npm run db:verify-rls
   ```
- Never commit database passwords, `SUPABASE_SERVICE_ROLE_KEY`, or `.env.local` to Git.
- Never share a Supabase project or copy live customer data across installations.
