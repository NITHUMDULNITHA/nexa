-- =============================================================================
-- NEXA TV — Safe RBAC & Admin Login Repair Migration (RLS Remains Enabled)
-- =============================================================================
-- Safe to run repeatedly on an existing Supabase project.
-- Does NOT disable Row Level Security (RLS), delete data, or grant admin to all users.
-- =============================================================================

-- 1. Ensure public.user_roles table exists with strict role constraint
create table if not exists public.user_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'viewer' check (role in ('admin', 'viewer')),
  created_at timestamptz not null default now()
);

-- Enforce RLS (never disabled)
alter table public.user_roles enable row level security;

-- 2. Recreate server-side admin verification function (SECURITY DEFINER)
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles
    where user_id = auth.uid()
      and role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- 3. Explicit least-privilege grants (actual access is restricted by RLS)
grant usage on schema public to anon, authenticated;
grant select on public.user_roles to authenticated;

do $$
begin
  if exists (select 1 from pg_tables where schemaname = 'public' and tablename = 'categories') then
    grant select on public.categories to anon, authenticated;
    grant insert, update, delete on public.categories to authenticated;
  end if;

  if exists (select 1 from pg_tables where schemaname = 'public' and tablename = 'countries') then
    grant select on public.countries to anon, authenticated;
    grant insert, update, delete on public.countries to authenticated;
  end if;

  if exists (select 1 from pg_tables where schemaname = 'public' and tablename = 'channels') then
    grant select on public.channels to anon, authenticated;
    grant insert, update, delete on public.channels to authenticated;
  end if;
end $$;

-- 4. Non-recursive RLS policies on public.user_roles
--    Each signed-in user can ONLY read their own role; no client can modify roles.
drop policy if exists "Users can read own role" on public.user_roles;
create policy "Users can read own role"
  on public.user_roles
  for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists "No client role writes" on public.user_roles;
create policy "No client role writes"
  on public.user_roles
  for all
  to authenticated
  using (false)
  with check (false);

-- 5. Confirm RLS remains enabled on all application tables
do $$
begin
  if exists (select 1 from pg_tables where schemaname = 'public' and tablename = 'channels') then
    alter table public.channels enable row level security;
  end if;
  if exists (select 1 from pg_tables where schemaname = 'public' and tablename = 'categories') then
    alter table public.categories enable row level security;
  end if;
  if exists (select 1 from pg_tables where schemaname = 'public' and tablename = 'countries') then
    alter table public.countries enable row level security;
  end if;
end $$;

-- 6. Reload PostgREST schema cache so RPC and policy changes apply immediately
notify pgrst, 'reload schema';
