-- Reversible rollback for Brick 03: Database and branch boundaries
-- WARNING: Dropping these tables removes all data stored in them.
-- Never run on a database containing live owner/member records without exporting first.

begin;

drop policy if exists customer_select_own_branches on public.member_branches;
drop policy if exists admin_all_member_branches on public.member_branches;

drop policy if exists customer_select_own_profile on public.member_profiles;
drop policy if exists admin_all_member_profiles on public.member_profiles;

drop policy if exists user_select_own_identity on public.app_identities;
drop policy if exists admin_all_identities on public.app_identities;

drop policy if exists customer_select_active_branches on public.branches;
drop policy if exists admin_all_branches on public.branches;

drop policy if exists admin_all_installation_settings on public.installation_settings;

drop table if exists public.member_branches;
drop table if exists public.member_profiles;
drop table if exists public.app_identities;
drop table if exists public.branches;
drop table if exists public.installation_settings;

drop function if exists public.current_member_id();
drop function if exists public.is_active_admin();
drop function if exists public.set_updated_at();

commit;
