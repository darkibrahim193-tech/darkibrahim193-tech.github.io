-- ============================================================
-- BINODON BILLBOARD — PHASE 5 SECURITY (NOT APPLIED)
-- Owner: DARK IBRAHIM
--
-- This file is shipped with the preview for review only.
-- Nothing here has been run against the live database.
-- Apply it in the Supabase SQL editor only after the owner
-- approves, after taking a database backup/export first.
-- It does not delete or rewrite existing customer data.
--
-- What it enforces server-side (the browser is never trusted):
--  1. A customer can only create a 'pending' order; any
--     client-sent status is overwritten.
--  2. Order price is derived in the database from
--     billboard_state (20 BDT start, +10 per takeover,
--     Asia/Dhaka midnight reset); client-sent price is ignored.
--  3. A customer update may only submit trx_id and move the
--     order to 'payment_pending'. Price, approval, publication
--     and every other field stay exactly as they were.
--  4. Only the owner email (or service_role) may approve,
--     publish, reject, or change a price.
--  5. One Transaction ID can be used on one order only
--     (unique index, case-insensitive).
-- ============================================================

-- 1) Server-side guard trigger on billboard_orders -----------
create or replace function public.billboard_orders_guard()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text := lower(coalesce(
    nullif(current_setting('request.jwt.claims', true), '')::jsonb
      ->> 'email', ''));
  v_role text := coalesce(
    nullif(current_setting('request.jwt.claims', true), '')::jsonb
      ->> 'role', '');
  v_is_owner boolean :=
    v_role = 'service_role'
    or v_email = 'ibrahim207080@gmail.com';
  v_today date := (now() at time zone 'Asia/Dhaka')::date;
  v_price integer;
begin
  if tg_op = 'INSERT' then
    if not v_is_owner then
      -- Customer: force pending, derive the price server-side.
      new.status := 'pending';
      new.trx_id := null;
      select case
               when s.state_date = v_today and s.price >= 20
                 then s.price
               else 20
             end
        into v_price
        from public.billboard_state s
       where s.id = 1;
      new.price := coalesce(v_price, 20);
      new.state_date := v_today;
    end if;
    return new;
  end if;

  -- UPDATE
  if not v_is_owner then
    -- Customer may only submit a Transaction ID. Everything
    -- else is pinned to the stored row, whatever was sent.
    new.user_id        := old.user_id;
    new.customer_email := old.customer_email;
    new.customer_name  := old.customer_name;
    new.phone          := old.phone;
    new.category       := old.category;
    new.message        := old.message;
    new.photo_url      := old.photo_url;
    new.price          := old.price;
    new.state_date     := old.state_date;
    if new.trx_id is distinct from old.trx_id
       and new.trx_id is not null then
      new.status := 'payment_pending';
    else
      new.status := old.status;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists billboard_orders_guard_trg
  on public.billboard_orders;
create trigger billboard_orders_guard_trg
  before insert or update on public.billboard_orders
  for each row execute function public.billboard_orders_guard();

-- 2) Defaults so the client may stop sending price/status ----
alter table public.billboard_orders
  alter column status set default 'pending';

-- 3) One Transaction ID, one order ---------------------------
-- If this fails, duplicate trx_id rows already exist: inspect
-- them first, never delete customer data to force it through.
create unique index if not exists billboard_orders_trx_unique
  on public.billboard_orders (lower(trx_id))
  where trx_id is not null and trx_id <> '';

-- 4) Verification queries (read-only; run after applying) ----
-- select tgname from pg_trigger
--  where tgrelid = 'public.billboard_orders'::regclass
--    and not tgisinternal;
-- select indexname from pg_indexes
--  where tablename = 'billboard_orders';
-- Manual test with two customer accounts:
--   a) insert an order with status 'approved', price 1
--      -> stored row must be 'pending' at the real price.
--   b) update own order to status 'published'
--      -> status must stay unchanged.
--   c) submit the same trx_id on a second order
--      -> must be rejected by the unique index.
--   d) read another customer's order with a customer token
--      -> must return no rows (RLS isolation).
