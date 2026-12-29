-- =============================================================================
-- NEXA TV — Securely Assign the First Administrator Account
-- =============================================================================
-- Run this in Supabase Dashboard -> SQL Editor AFTER:
--   1. Creating your admin user in Authentication -> Users
--   2. Running supabase/migrations/001_initial_schema.sql
--      (and supabase/migrations/002_fix_admin_rbac.sql if upgrading)
--
-- IMPORTANT:
--   - Replace 'your-admin-email@example.com' with your REAL Supabase Auth email.
--   - Do NOT commit real admin emails or secrets to Git.
--   - Only assign role = 'admin' to trusted administrator accounts.
-- =============================================================================

-- Step 1: Inspect Auth users and confirm your account exists and is confirmed
select
  id,
  email,
  email_confirmed_at,
  last_sign_in_at,
  created_at
from auth.users
order by created_at desc;

-- Step 2: Assign role = 'admin' to your intended account (replace the email!)
insert into public.user_roles (user_id, role)
select id, 'admin'
from auth.users
where lower(email) = lower('your-admin-email@example.com')
on conflict (user_id) do update
set role = excluded.role;

-- Step 3: Verify the assignment (must return 1 row with role = 'admin')
select
  u.email,
  ur.user_id,
  ur.role,
  ur.created_at
from public.user_roles ur
join auth.users u on u.id = ur.user_id
where ur.role = 'admin';

-- Step 4: Confirm RLS is STILL enabled on every public table (all should be true)
select
  tablename,
  rowsecurity
from pg_tables
where schemaname = 'public'
  and tablename in ('user_roles', 'channels', 'categories', 'countries')
order by tablename;
