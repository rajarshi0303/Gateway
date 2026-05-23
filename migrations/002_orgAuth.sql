-- 1. Role enum
create type public.org_role as enum ('admin', 'member');

-- 2. Organizations
create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 3 and 50),
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Memberships (one org per user for now)
create table public.organization_members (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.org_role not null default 'member',
  created_at timestamptz not null default now(),
  unique (user_id)  -- MVP: one org per user
);

create index on public.organization_members (organization_id);

-- 4. RLS
alter table public.organizations enable row level security;
alter table public.organization_members enable row level security;

-- Helper: is the current user a member of this org?
create or replace function public.is_org_member(p_org uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.organization_members
    where organization_id = p_org and user_id = auth.uid()
  );
$$;

-- Helper: is the current user an admin of this org?
create or replace function public.is_org_admin(p_org uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.organization_members
    where organization_id = p_org and user_id = auth.uid() and role = 'admin'
  );
$$;

create policy "members read their org"
  on public.organizations for select
  using (public.is_org_member(id));

create policy "admins update their org"
  on public.organizations for update
  using (public.is_org_admin(id));

create policy "members read their memberships"
  on public.organization_members for select
  using (user_id = auth.uid() or public.is_org_member(organization_id));

create policy "admins manage memberships"
  on public.organization_members for all
  using (public.is_org_admin(organization_id))
  with check (public.is_org_admin(organization_id));

-- 5. Transactional org creation RPC
create or replace function public.create_organization(p_name text)
returns uuid
language plpgsql security definer set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_org_id uuid;
begin
  if v_uid is null then
    raise exception 'not authenticated';
  end if;

  if exists (select 1 from public.organization_members where user_id = v_uid) then
    raise exception 'user already belongs to an organization';
  end if;

  if char_length(p_name) < 3 or char_length(p_name) > 50 then
    raise exception 'organization name must be 3-50 characters';
  end if;

  insert into public.organizations (name, created_by)
  values (p_name, v_uid)
  returning id into v_org_id;

  insert into public.organization_members (organization_id, user_id, role)
  values (v_org_id, v_uid, 'admin');

  return v_org_id;
end;
$$;

-- Lock down RPC: Postgres grants EXECUTE to PUBLIC by default; only authenticated users may call this.
revoke execute on function public.create_organization(text) from public;
revoke execute on function public.create_organization(text) from anon;
grant execute on function public.create_organization(text) to authenticated;

-- 6. Auto-refresh updated_at on UPDATE (shared helper; also wired to profiles from migration 001)
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger organizations_set_updated_at
  before update on public.organizations
  for each row execute function public.set_updated_at();

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();
