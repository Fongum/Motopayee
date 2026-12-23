-- ============================================================
-- Migration 048 — No writes with the public key
--
-- Supabase grants anon and authenticated full write privileges on every table
-- in public, leaving row policies as the only barrier. Several policies let an
-- owner write whole rows, so a signed-in user holding only the public key could
-- skip the app and:
--   * set profiles.role to 'admin' on their own profile        (001)
--   * insert or update a listing as published and financeable  (002)
--   * move their own draft financing application to any status (003)
--
-- The app never writes this way: every write goes through /api with the service
-- role, and the browser client is used only for Supabase Auth (password reset).
-- So this removes the privilege, not just the policies.
--
-- 045-047 belong to open pull requests. This one depends on none of them and
-- should be applied first. Idempotent.
-- ============================================================

revoke insert, update, delete, truncate, references, trigger
  on all tables in schema public from anon, authenticated;

-- Tables added by later migrations start locked too.
alter default privileges in schema public
  revoke insert, update, delete, truncate, references, trigger on tables from anon, authenticated;

drop policy if exists "profiles_update_own"          on public.profiles;
drop policy if exists "listings_seller_insert"       on public.listings;
drop policy if exists "listings_seller_update_own"   on public.listings;
drop policy if exists "apps_buyer_insert"            on public.financing_applications;
drop policy if exists "apps_buyer_update_own"        on public.financing_applications;
drop policy if exists "import_requests_buyer_insert" on public.import_requests;

-- Admins keep reading profiles; they no longer write them with the public key.
drop policy if exists "admin_all_profiles"    on public.profiles;
drop policy if exists "admin_select_profiles" on public.profiles;
create policy "admin_select_profiles"
  on public.profiles for select
  using (public.current_profile_role() = 'admin');
