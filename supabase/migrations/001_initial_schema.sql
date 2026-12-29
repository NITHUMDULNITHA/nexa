-- =============================================================================
-- NEXA TV — Supabase Database Schema, RBAC, Row Level Security & Storage Policies
-- =============================================================================
-- Run this script in your Supabase Dashboard -> SQL Editor (or via Supabase CLI).
-- Security notes:
--   - Public users can ONLY read active channels, categories, and countries.
--   - Only authenticated users with role = 'admin' in public.user_roles can
--     create, update, or delete channels, categories, countries, or logos.
--   - Never expose the Supabase service_role key in frontend code.
-- =============================================================================

-- Enable pgcrypto for gen_random_uuid()
create extension if not exists pgcrypto;

-- -----------------------------------------------------------------------------
-- 1. Role-Based Access Control (user_roles)
-- -----------------------------------------------------------------------------
create table if not exists public.user_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'viewer' check (role in ('admin', 'viewer')),
  created_at timestamptz not null default now()
);

alter table public.user_roles enable row level security;

-- Helper function used across RLS policies (SECURITY DEFINER avoids recursion)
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

-- Explicit least-privilege schema & table grants (RLS policies enforce access)
grant usage on schema public to anon, authenticated;
grant select on public.user_roles to authenticated;

-- Users can read only their own role row (non-recursive, zero privilege leakage)
drop policy if exists "Users can read own role" on public.user_roles;
create policy "Users can read own role"
  on public.user_roles
  for select
  to authenticated
  using (user_id = auth.uid());

-- Prevent client-side privilege escalation (assign admins via SQL / service role only)
drop policy if exists "No client role writes" on public.user_roles;
create policy "No client role writes"
  on public.user_roles
  for all
  to authenticated
  using (false)
  with check (false);

-- -----------------------------------------------------------------------------
-- 2. Categories Table
-- -----------------------------------------------------------------------------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(trim(name)) between 2 and 60),
  slug text not null unique check (char_length(trim(slug)) between 2 and 80),
  created_at timestamptz not null default now()
);

alter table public.categories enable row level security;

drop policy if exists "Public can read categories" on public.categories;
create policy "Public can read categories"
  on public.categories
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins can insert categories" on public.categories;
create policy "Admins can insert categories"
  on public.categories
  for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "Admins can update categories" on public.categories;
create policy "Admins can update categories"
  on public.categories
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins can delete categories" on public.categories;
create policy "Admins can delete categories"
  on public.categories
  for delete
  to authenticated
  using (public.is_admin());

-- -----------------------------------------------------------------------------
-- 3. Countries Table
-- -----------------------------------------------------------------------------
create table if not exists public.countries (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(trim(name)) between 2 and 60),
  code text not null unique check (char_length(trim(code)) between 2 and 4),
  created_at timestamptz not null default now()
);

alter table public.countries enable row level security;

drop policy if exists "Public can read countries" on public.countries;
create policy "Public can read countries"
  on public.countries
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins can insert countries" on public.countries;
create policy "Admins can insert countries"
  on public.countries
  for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "Admins can update countries" on public.countries;
create policy "Admins can update countries"
  on public.countries
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins can delete countries" on public.countries;
create policy "Admins can delete countries"
  on public.countries
  for delete
  to authenticated
  using (public.is_admin());

-- -----------------------------------------------------------------------------
-- 4. Channels Table (Core TV Streaming Catalog)
-- -----------------------------------------------------------------------------
create table if not exists public.channels (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 2 and 80),
  logo_url text not null default '' check (
    logo_url = '' or logo_url ~* '^https?://'
  ),
  stream_url text not null check (
    stream_url ~* '^https?://'
  ),
  country text not null check (char_length(trim(country)) between 2 and 60),
  category text not null check (char_length(trim(category)) between 2 and 60),
  is_active boolean not null default true,
  description text check (description is null or char_length(description) <= 280),
  accent_color text default '#1d8eff',
  created_at timestamptz not null default now()
);

create index if not exists idx_channels_active on public.channels (is_active);
create index if not exists idx_channels_category on public.channels (category);
create index if not exists idx_channels_country on public.channels (country);

alter table public.channels enable row level security;

grant select on public.categories, public.countries, public.channels to anon, authenticated;
grant insert, update, delete on public.categories, public.countries, public.channels to authenticated;

-- Public users can ONLY read active channels; admins can read all channels
drop policy if exists "Public can read active channels" on public.channels;
create policy "Public can read active channels"
  on public.channels
  for select
  to anon, authenticated
  using (is_active = true or public.is_admin());

-- Only admins can insert channels
drop policy if exists "Admins can insert channels" on public.channels;
create policy "Admins can insert channels"
  on public.channels
  for insert
  to authenticated
  with check (public.is_admin());

-- Only admins can update channels
drop policy if exists "Admins can update channels" on public.channels;
create policy "Admins can update channels"
  on public.channels
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Only admins can delete channels
drop policy if exists "Admins can delete channels" on public.channels;
create policy "Admins can delete channels"
  on public.channels
  for delete
  to authenticated
  using (public.is_admin());

-- -----------------------------------------------------------------------------
-- 5. Enable Realtime Sync for Customer Website
-- -----------------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'channels'
  ) then
    alter publication supabase_realtime add table public.channels;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'categories'
  ) then
    alter publication supabase_realtime add table public.categories;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'countries'
  ) then
    alter publication supabase_realtime add table public.countries;
  end if;
end $$;

-- -----------------------------------------------------------------------------
-- 6. Storage Bucket for Channel Logos
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'channel-logos',
  'channel-logos',
  true,
  2097152, -- 2 MB
  array['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml']
)
on conflict (id) do update
set
  public = true,
  file_size_limit = 2097152,
  allowed_mime_types = array['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'];

drop policy if exists "Public can view channel logos" on storage.objects;
create policy "Public can view channel logos"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'channel-logos');

drop policy if exists "Admins can upload channel logos" on storage.objects;
create policy "Admins can upload channel logos"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'channel-logos' and public.is_admin());

drop policy if exists "Admins can update channel logos" on storage.objects;
create policy "Admins can update channel logos"
  on storage.objects
  for update
  to authenticated
  using (bucket_id = 'channel-logos' and public.is_admin())
  with check (bucket_id = 'channel-logos' and public.is_admin());

drop policy if exists "Admins can delete channel logos" on storage.objects;
create policy "Admins can delete channel logos"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'channel-logos' and public.is_admin());

-- -----------------------------------------------------------------------------
-- 7. How to Grant Admin Role (run manually after creating your auth user)
-- -----------------------------------------------------------------------------
-- Replace the email below with your Supabase Auth user email:
--
--   insert into public.user_roles (user_id, role)
--   select id, 'admin' from auth.users where email = 'admin@yourdomain.com'
--   on conflict (user_id) do update set role = 'admin';
