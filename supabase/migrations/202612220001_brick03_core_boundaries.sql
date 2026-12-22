-- Brick 03: Database and branch boundaries
-- Target: PostgreSQL 15+ / Supabase (online or local)
-- Notes:
--   - Global tables: installation_settings, app_identities, member_profiles
--   - Branch-specific tables: branches, member_branches
--   - No email or private admin notes columns on member_profiles.
--   - Owner-pending flags (freeze_enabled, partial_payments_enabled) default to false.

begin;

-- Updated-at trigger helper
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1. Installation-wide singleton settings (Global)
create table if not exists public.installation_settings (
  id smallint primary key default 1 check (id = 1),
  gym_name text not null default '',
  default_theme text not null default 'dark' check (default_theme in ('dark', 'light')),
  default_locale text not null default 'en' check (default_locale in ('en', 'am', 'om')),
  accent_color text not null default '#39ff14' check (accent_color ~ '^#[0-9a-fA-F]{6}$'),
  freeze_enabled boolean not null default false,
  partial_payments_enabled boolean not null default false,
  setup_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_installation_settings_updated_at on public.installation_settings;
create trigger trg_installation_settings_updated_at
before update on public.installation_settings
for each row execute function public.set_updated_at();

insert into public.installation_settings (id)
values (1)
on conflict (id) do nothing;

-- 2. Branches within this single-owner installation (Branch-specific)
create table if not exists public.branches (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null check (char_length(trim(name)) > 0),
  contact_phone text check (contact_phone is null or contact_phone ~ '^\+251[1-9][0-9]{8}$'),
  address text,
  is_active boolean not null default true,
  is_primary boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists branches_one_primary_idx
  on public.branches (is_primary)
  where is_primary = true;

drop trigger if exists trg_branches_updated_at on public.branches;
create trigger trg_branches_updated_at
before update on public.branches
for each row execute function public.set_updated_at();

-- 3. Authenticated identities mapped to Supabase auth.users (Global)
-- Begin with admin and customer roles only; login uses normalized +251 phone.
create table if not exists public.app_identities (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('admin', 'customer')),
  phone_e164 text not null unique check (phone_e164 ~ '^\+251[79][0-9]{8}$'),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_app_identities_updated_at on public.app_identities;
create trigger trg_app_identities_updated_at
before update on public.app_identities
for each row execute function public.set_updated_at();

-- 4. Member profiles (Global identity across branches; supports offline accountless members)
-- Strictly excludes email and private admin notes columns.
create table if not exists public.member_profiles (
  id uuid primary key default gen_random_uuid(),
  member_code text not null unique check (char_length(trim(member_code)) > 0),
  identity_user_id uuid unique references public.app_identities(user_id) on delete set null,
  full_name text not null check (char_length(trim(full_name)) > 0),
  phone_e164 text not null unique check (phone_e164 ~ '^\+251[79][0-9]{8}$'),
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'active', 'suspended', 'rejected')),
  joined_addis_date date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_member_profiles_updated_at on public.member_profiles;
create trigger trg_member_profiles_updated_at
before update on public.member_profiles
for each row execute function public.set_updated_at();

-- 5. Branch associations for each member (Branch-specific)
create table if not exists public.member_branches (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.member_profiles(id) on delete cascade,
  branch_id uuid not null references public.branches(id) on delete restrict,
  is_home_branch boolean not null default false,
  association_status text not null default 'active'
    check (association_status in ('active', 'inactive')),
  assigned_addis_date date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (member_id, branch_id)
);

create unique index if not exists member_branches_one_home_idx
  on public.member_branches (member_id)
  where is_home_branch = true;

create index if not exists member_branches_branch_id_idx
  on public.member_branches (branch_id);

drop trigger if exists trg_member_branches_updated_at on public.member_branches;
create trigger trg_member_branches_updated_at
before update on public.member_branches
for each row execute function public.set_updated_at();

-- Helper functions for RLS (SECURITY DEFINER with explicit search_path)
create or replace function public.is_active_admin()
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1
    from public.app_identities ai
    where ai.user_id = auth.uid()
      and ai.role = 'admin'
      and ai.is_active = true
  );
$$;

create or replace function public.current_member_id()
returns uuid
language sql
stable
security definer
set search_path = public, auth
as $$
  select mp.id
  from public.member_profiles mp
  where mp.identity_user_id = auth.uid()
  limit 1;
$$;

revoke all on function public.is_active_admin() from public;
grant execute on function public.is_active_admin() to authenticated, service_role;

revoke all on function public.current_member_id() from public;
grant execute on function public.current_member_id() to authenticated, service_role;

-- Explicit table privilege boundaries: deny anonymous access to all private tables
revoke all on public.installation_settings from anon, public;
revoke all on public.branches from anon, public;
revoke all on public.app_identities from anon, public;
revoke all on public.member_profiles from anon, public;
revoke all on public.member_branches from anon, public;

grant select, insert, update, delete on public.installation_settings to authenticated, service_role;
grant select, insert, update, delete on public.branches to authenticated, service_role;
grant select, insert, update, delete on public.app_identities to authenticated, service_role;
grant select, insert, update, delete on public.member_profiles to authenticated, service_role;
grant select, insert, update, delete on public.member_branches to authenticated, service_role;

-- Enable and force Row-Level Security on every table
alter table public.installation_settings enable row level security;
alter table public.installation_settings force row level security;

alter table public.branches enable row level security;
alter table public.branches force row level security;

alter table public.app_identities enable row level security;
alter table public.app_identities force row level security;

alter table public.member_profiles enable row level security;
alter table public.member_profiles force row level security;

alter table public.member_branches enable row level security;
alter table public.member_branches force row level security;

-- RLS Policies: installation_settings
drop policy if exists admin_all_installation_settings on public.installation_settings;
create policy admin_all_installation_settings
  on public.installation_settings
  for all
  to authenticated
  using (public.is_active_admin())
  with check (public.is_active_admin());

-- RLS Policies: branches
drop policy if exists admin_all_branches on public.branches;
create policy admin_all_branches
  on public.branches
  for all
  to authenticated
  using (public.is_active_admin())
  with check (public.is_active_admin());

drop policy if exists customer_select_active_branches on public.branches;
create policy customer_select_active_branches
  on public.branches
  for select
  to authenticated
  using (
    is_active = true
    and exists (
      select 1
      from public.app_identities ai
      where ai.user_id = auth.uid()
        and ai.is_active = true
    )
  );

-- RLS Policies: app_identities (customers can only read their own row; no self-promotion)
drop policy if exists admin_all_identities on public.app_identities;
create policy admin_all_identities
  on public.app_identities
  for all
  to authenticated
  using (public.is_active_admin())
  with check (public.is_active_admin());

drop policy if exists user_select_own_identity on public.app_identities;
create policy user_select_own_identity
  on public.app_identities
  for select
  to authenticated
  using (user_id = auth.uid());

-- RLS Policies: member_profiles (customers can only read their own profile; cannot read/mutate others)
drop policy if exists admin_all_member_profiles on public.member_profiles;
create policy admin_all_member_profiles
  on public.member_profiles
  for all
  to authenticated
  using (public.is_active_admin())
  with check (public.is_active_admin());

drop policy if exists customer_select_own_profile on public.member_profiles;
create policy customer_select_own_profile
  on public.member_profiles
  for select
  to authenticated
  using (identity_user_id = auth.uid());

-- RLS Policies: member_branches (customers can only read their own branch associations)
drop policy if exists admin_all_member_branches on public.member_branches;
create policy admin_all_member_branches
  on public.member_branches
  for all
  to authenticated
  using (public.is_active_admin())
  with check (public.is_active_admin());

drop policy if exists customer_select_own_branches on public.member_branches;
create policy customer_select_own_branches
  on public.member_branches
  for select
  to authenticated
  using (member_id = public.current_member_id());

commit;
