-- Reversible rollback for Brick 04: Phone login and owner handover

begin;

drop function if exists public.revoke_user_sessions(uuid);

drop policy if exists admin_select_auth_audit_events on public.auth_audit_events;
drop table if exists public.auth_audit_events;

alter table public.app_identities
  drop column if exists sessions_invalidated_at;

alter table public.installation_settings
  drop column if exists owner_handover_at,
  drop column if exists admin_bootstrapped_at;

commit;
