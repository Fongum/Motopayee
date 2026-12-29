-- ============================================================
-- Migration 050 — From a buyer's request to a collected fee
--
-- buyer_requests       what a buyer wants, one row per request. Until now a
--                      second request overwrote the first on the lead.
-- buyer_introductions  which vehicle was shown to which buyer, and the result.
--                      This is the evidence that a success fee is due.
-- vehicle_sales        final price, fee due and fee collected.
--
-- Depends on 049. Adds only. Idempotent. Apply BEFORE deploying the code.
-- ============================================================

create table if not exists public.buyer_requests (
  id              uuid primary key default gen_random_uuid(),
  lead_id         uuid not null references public.launch_leads (id) on delete cascade,
  -- The buyer's own words. Staff fill make, model and years during the call.
  details         text not null check (length(btrim(details)) between 1 and 300),
  make            text,
  model           text,
  year_min        integer check (year_min between 1960 and 2100),
  year_max        integer check (year_max between 1960 and 2100),
  budget_max_xaf  numeric(15, 0) check (budget_max_xaf > 0),
  city            text,
  timing          text check (timing in ('now', 'month', 'quarter', 'later')),
  financing       boolean not null default false,
  locale          text not null default 'fr' check (locale in ('fr', 'en')),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  constraint buyer_requests_years_check check (year_min is null or year_max is null or year_min <= year_max)
);
create index if not exists buyer_requests_lead_idx on public.buyer_requests (lead_id, created_at desc);

create table if not exists public.buyer_introductions (
  id              uuid primary key default gen_random_uuid(),
  lead_id         uuid not null references public.launch_leads (id) on delete restrict,
  listing_id      uuid not null references public.listings (id) on delete restrict,
  introduced_by   uuid not null references public.profiles (id) on delete restrict,
  viewing_at      timestamptz,
  viewing_result  text check (viewing_result in ('kept', 'no_show', 'cancelled')),
  lost_reason     text check (lost_reason in ('price', 'condition', 'documents', 'sold_elsewhere', 'bypassed_us', 'no_answer', 'other')),
  notes           text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  constraint buyer_introductions_once unique (lead_id, listing_id)
);
create index if not exists buyer_introductions_listing_idx on public.buyer_introductions (listing_id, created_at desc);

create table if not exists public.vehicle_sales (
  id                 uuid primary key default gen_random_uuid(),
  listing_id         uuid not null unique references public.listings (id) on delete restrict,
  -- Set only when the buyer is one MotoPayee introduced.
  introduction_id    uuid references public.buyer_introductions (id) on delete restrict,
  agreement_id       uuid references public.seller_agreements (id) on delete restrict,
  final_price_xaf    numeric(15, 0) not null check (final_price_xaf > 0),
  sold_on            date not null,
  fee_percent        numeric(4, 2) not null check (fee_percent >= 0 and fee_percent <= 10),
  fee_due_xaf        numeric(15, 0) not null check (fee_due_xaf >= 0),
  fee_collected_xaf  numeric(15, 0) not null default 0 check (fee_collected_xaf >= 0),
  fee_collected_on   date,
  fee_note           text,
  recorded_by        uuid not null references public.profiles (id) on delete restrict,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  constraint vehicle_sales_fee_check check (fee_collected_xaf <= fee_due_xaf)
);

alter table public.buyer_requests      enable row level security;
alter table public.buyer_introductions enable row level security;
alter table public.vehicle_sales       enable row level security;

revoke all on public.buyer_requests, public.buyer_introductions, public.vehicle_sales from anon, authenticated;

drop policy if exists "service_role_all_buyer_requests" on public.buyer_requests;
create policy "service_role_all_buyer_requests" on public.buyer_requests for all
  using (auth.role() = 'service_role') with check (auth.role() = 'service_role');
drop policy if exists "service_role_all_buyer_introductions" on public.buyer_introductions;
create policy "service_role_all_buyer_introductions" on public.buyer_introductions for all
  using (auth.role() = 'service_role') with check (auth.role() = 'service_role');
drop policy if exists "service_role_all_vehicle_sales" on public.vehicle_sales;
create policy "service_role_all_vehicle_sales" on public.vehicle_sales for all
  using (auth.role() = 'service_role') with check (auth.role() = 'service_role');

-- ─── Record a sale ───────────────────────────────────────────────────────────
-- The sale and the listing change together, so a vehicle can never leave the
-- site without its price, nor a sale exist for a vehicle still on offer.

create or replace function public.record_vehicle_sale(
  p_listing_id      uuid,
  p_final_price_xaf numeric,
  p_sold_on         date,
  p_recorded_by     uuid,
  p_introduction_id uuid default null
) returns public.vehicle_sales
language plpgsql
set search_path = public
as $$
declare
  v_status    text;
  v_agreement public.seller_agreements;
  v_fee       numeric := 0;
  v_sale      public.vehicle_sales;
begin
  select status into v_status from public.listings where id = p_listing_id for update;
  if v_status is null then
    raise exception 'listing_not_found';
  elsif v_status <> 'published' then
    raise exception 'listing_not_published';
  end if;

  select * into v_agreement from public.seller_agreements
  where listing_id = p_listing_id order by created_at desc limit 1;

  if p_introduction_id is not null then
    perform 1 from public.buyer_introductions where id = p_introduction_id and listing_id = p_listing_id;
    if not found then
      raise exception 'introduction_mismatch';
    elsif v_agreement.id is null then
      raise exception 'agreement_missing';
    end if;
    v_fee := v_agreement.fee_percent;
  end if;

  insert into public.vehicle_sales
    (listing_id, introduction_id, agreement_id, final_price_xaf, sold_on, fee_percent, fee_due_xaf, recorded_by)
  values
    (p_listing_id, p_introduction_id, v_agreement.id, p_final_price_xaf, p_sold_on, v_fee,
     round(p_final_price_xaf * v_fee / 100), p_recorded_by)
  returning * into v_sale;

  update public.listings set status = 'sold', sold_at = p_sold_on::timestamptz where id = p_listing_id;
  return v_sale;
end;
$$;

-- ─── Pilot counts, by city ───────────────────────────────────────────────────
-- Counted here because the API returns at most 1000 rows per query.

create or replace function public.pilot_funnel(p_since date default null)
returns table (city text, stage text, total numeric)
language sql stable
set search_path = public
as $$
  with raw as (
    select l.city, 'sellers_reached' as stage, 1::numeric as n from public.launch_leads l
      where l.lead_type in ('seller', 'dealer') and l.status <> 'new' and (p_since is null or l.created_at >= p_since)
    union all
    select s.city, 'sellers_agreed', 1 from (
      select distinct on (li.seller_id) li.seller_id, li.city from public.seller_agreements a
      join public.listings li on li.id = a.listing_id
      where p_since is null or a.created_at >= p_since
      order by li.seller_id, a.created_at) s
    union all
    select li.city, 'cars_published', 1 from public.listings li
      where li.published_at is not null and (p_since is null or li.published_at >= p_since)
    union all
    select l.city, 'buyers', 1 from public.launch_leads l
      where l.lead_type = 'buyer' and (p_since is null or l.created_at >= p_since)
    union all
    -- 'converted' is left out: staff also use it for a finished finance file.
    select l.city, 'buyers_qualified', 1 from public.launch_leads l
      where l.lead_type = 'buyer' and (p_since is null or l.created_at >= p_since)
        and (l.status in ('qualified', 'ready_for_listing') or exists (select 1 from public.buyer_introductions i where i.lead_id = l.id))
    union all
    select li.city, 'introductions', 1 from public.buyer_introductions i join public.listings li on li.id = i.listing_id
      where p_since is null or i.created_at >= p_since
    union all
    select li.city, 'viewings_kept', 1 from public.buyer_introductions i join public.listings li on li.id = i.listing_id
      where i.viewing_result = 'kept' and (p_since is null or i.viewing_at >= p_since)
    union all
    select li.city, x.stage, x.n from public.vehicle_sales v
      join public.listings li on li.id = v.listing_id
      cross join lateral (values
        ('sales', 1::numeric),
        ('sales_ours', case when v.introduction_id is null then 0 else 1 end),
        ('fees_due', v.fee_due_xaf),
        ('fees_collected', v.fee_collected_xaf)) as x (stage, n)
      where p_since is null or v.sold_on >= p_since
  )
  -- City is typed by hand, so spelling and capitals vary.
  select case
      when lower(btrim(raw.city)) like 'buea%' or lower(btrim(raw.city)) like 'buéa%' then 'buea'
      when lower(btrim(raw.city)) like 'douala%' then 'douala'
      when coalesce(btrim(raw.city), '') = '' then 'unknown'
      else 'other' end,
    raw.stage, sum(raw.n)
  from raw group by 1, 2;
$$;

revoke execute on function public.record_vehicle_sale(uuid, numeric, date, uuid, uuid) from public;
revoke execute on function public.record_vehicle_sale(uuid, numeric, date, uuid, uuid) from anon, authenticated;
grant  execute on function public.record_vehicle_sale(uuid, numeric, date, uuid, uuid) to service_role;
revoke execute on function public.pilot_funnel(date) from public;
revoke execute on function public.pilot_funnel(date) from anon, authenticated;
grant  execute on function public.pilot_funnel(date) to service_role;
