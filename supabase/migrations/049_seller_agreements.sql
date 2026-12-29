-- ============================================================
-- Migration 049 — What the seller agreed to, before publication
--
-- Nothing recorded that a seller had allowed MotoPayee to show their vehicle
-- or accepted a success fee, so a listing could be published without either.
--
-- Agreements are only ever added. A correction is a new row and the newest one
-- applies, so the terms of an earlier deal cannot change afterwards.
--
-- 045 and 046 belong to open pull requests; this depends on neither.
-- Adds only. Idempotent. Apply BEFORE deploying the code that uses it.
-- ============================================================

create table if not exists public.seller_agreements (
  id               uuid primary key default gen_random_uuid(),
  listing_id       uuid not null references public.listings (id) on delete restrict,
  agreed_by_name   text not null check (length(btrim(agreed_by_name)) >= 2),
  -- The owner, or someone the owner authorised to sell.
  signer_capacity  text not null check (signer_capacity in ('owner', 'authorised')),
  agreed_on        date not null,
  text_allowed     boolean not null,
  photos_allowed   boolean not null,
  -- Percentage of the final sale price, due only when our buyer completes it.
  fee_percent      numeric(4, 2) not null check (fee_percent >= 0 and fee_percent <= 10),
  proof_type       text not null check (proof_type in ('whatsapp', 'signed_form')),
  -- Where to find the proof: a form number, or the number and time of a message.
  proof_reference  text not null check (length(btrim(proof_reference)) >= 3),
  recorded_by      uuid not null references public.profiles (id) on delete restrict,
  created_at       timestamptz not null default now()
);

create index if not exists seller_agreements_listing_idx
  on public.seller_agreements (listing_id, created_at desc);

-- Names and proof references are for staff, through the service role only.
alter table public.seller_agreements enable row level security;
revoke all on public.seller_agreements from anon, authenticated;

drop policy if exists "service_role_all_seller_agreements" on public.seller_agreements;
create policy "service_role_all_seller_agreements"
  on public.seller_agreements for all
  using (auth.role() = 'service_role')
  with check (auth.role() = 'service_role');

alter table public.listings
  -- The status alone does not prove this: an inspection moves a listing to
  -- 'inspected' from any status, including a draft nobody verified.
  add column if not exists ownership_verified_at     timestamptz,
  add column if not exists availability_confirmed_at timestamptz;

create index if not exists listings_availability_idx
  on public.listings (availability_confirmed_at nulls first)
  where status = 'published';

-- Only the audit log proves an earlier verification. A listing without an
-- entry is verified again by staff from its admin page.
update public.listings l
set ownership_verified_at = a.verified_at
from (
  select entity_id, max(created_at) as verified_at
  from public.audit_logs
  where entity_type = 'listings' and action = 'listing_status_ownership_verified'
  group by entity_id
) a
where a.entity_id = l.id and l.ownership_verified_at is null;
