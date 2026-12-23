-- ============================================================
-- Migration 047 — Preferred language
--
-- The language a person reads: SMS to customers, and screens for staff, who may
-- speak only French or only English. NULL means they have not chosen; the app
-- treats that as French.
--
-- 045 and 046 belong to open pull requests, hence the gap.
-- Idempotent.
-- ============================================================

alter table public.profiles add column if not exists preferred_language text;

alter table public.profiles drop constraint if exists profiles_preferred_language_check;
alter table public.profiles add constraint profiles_preferred_language_check
  check (preferred_language in ('fr', 'en'));

comment on column public.profiles.preferred_language is
  'fr or en. NULL = not chosen, treated as French.';
