-- Brick 04: Phone login, one-time admin bootstrap, session revocation, and owner handover

begin;

alter table public.installation_settings
  add column if not exists admin_bootstrapped_at timestamptz,
  add column if not exists owner_handover_at timestamptz;

alter table public.app_identities
  add column if not exists sessions_invalidated_at timestamptz not null default now();

create table if not exists public.auth_audit_events (
  id uuid primary key default gen_random_uuid(),
  event_type text not null check (
    event_type in (
      'admin_bootstrap',
      'password_rotated',
      'phone_rotated',
      'owner_handover',
      'operator_recovery',
      'sessions_revoked'
    )
  ),
  actor_user_id uuid references auth.users(id) on delete set null,
  target_user_id uuid references auth.users(id) on delete set null,
  verification_method text not null check (
    verification_method in ('cli_private', 'reauth_password', 'manual_identity_check', 'sms_otp')
  ),
  note text,
  created_at timestamptz not null default now()
);

create index if not exists auth_audit_events_target_idx
  on public.auth_audit_events (target_user_id, created_at desc);

revoke all on public.auth_audit_events from anon, public;
grant select, insert on public.auth_audit_events to authenticated, service_role;

alter table public.auth_audit_events enable row level security;
alter table public.auth_audit_events force row level security;

drop policy if exists admin_select_auth_audit_events on public.auth_audit_events;
create policy admin_select_auth_audit_events
  on public.auth_audit_events
  for select
  to authenticated
  using (public.is_active_admin());

-- Server-only session revocation helper: deletes active sessions for target_user_id
-- in auth.sessions (immediately invalidating existing JWTs in supabase.auth.getUser)
-- and updates app_identities.sessions_invalidated_at.
create or replace function public.revoke_user_sessions(target_user_id uuid)
returns integer
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  deleted_count integer := 0;
begin
  delete from auth.sessions
  where user_id = target_user_id;
  get diagnostics deleted_count = row_count;

  update public.app_identities
  set sessions_invalidated_at = now()
  where user_id = target_user_id;

  return deleted_count;
end;
$$;

revoke all on function public.revoke_user_sessions(uuid) from public, anon, authenticated;
grant execute on function public.revoke_user_sessions(uuid) to service_role;

commit;
