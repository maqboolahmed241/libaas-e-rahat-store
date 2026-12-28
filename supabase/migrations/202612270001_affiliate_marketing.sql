-- Libaas-e-Rahat Affiliate Marketing
-- Prepared for isolated branch review only. DO NOT apply to the live Supabase project
-- until the migration and frontend are reviewed and the owner explicitly approves.
begin;

create extension if not exists pgcrypto;

create table if not exists public.affiliate_partners (
  user_id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(btrim(full_name)) between 2 and 100),
  phone text not null check (char_length(regexp_replace(phone, '[^0-9]', '', 'g')) between 10 and 15),
  status text not null default 'pending' check (status in ('pending','approved','rejected','suspended')),
  referral_code text not null unique,
  payout_method text not null check (payout_method in ('easypaisa','jazzcash','bank')),
  payout_account_name text not null check (char_length(btrim(payout_account_name)) between 2 and 100),
  payout_account_number text not null check (char_length(btrim(payout_account_number)) between 5 and 80),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users(id)
);

create table if not exists public.affiliate_settings (
  id integer primary key default 1 check (id = 1),
  commission_rate numeric(5,2) not null default 5.00 check (commission_rate between 0 and 50),
  attribution_days integer not null default 30 check (attribution_days between 1 and 90),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id)
);
insert into public.affiliate_settings (id, commission_rate, attribution_days)
values (1, 5.00, 30)
on conflict (id) do nothing;

alter table public.store_orders
  add column if not exists affiliate_code text,
  add column if not exists affiliate_referral_at timestamptz,
  add column if not exists affiliate_referral_token uuid,
  add column if not exists affiliate_partner_id uuid references public.affiliate_partners(user_id) on delete set null;

-- The storefront supports explicit return/refund statuses so returned orders
-- can be excluded from commissions without overloading the cancelled state.
alter table public.store_orders drop constraint if exists store_orders_status_check;
alter table public.store_orders add constraint store_orders_status_check
  check (status in ('pending','confirmed','packed','shipped','delivered','cancelled','returned','refunded'));

-- Keep the existing admin-only status workflow while allowing return/refund states.
create or replace function public.admin_set_order_status(p_order_id uuid, p_status text)
returns table(order_id uuid, new_status text, stock_was_deducted boolean)
language plpgsql security definer
set search_path = public
as $function$
declare
  v_order public.store_orders%rowtype;
  v_item jsonb;
  v_product_id uuid;
  v_qty integer;
  v_stock integer;
begin
  -- Preserve the existing storefront permission model: any authenticated
  -- account already registered in store_admins may update order status.
  -- Affiliate administration remains restricted to owner/admin in
  -- affiliate_is_store_admin(); do not silently remove staff order duties.
  if auth.uid() is null or not exists (
    select 1 from public.store_admins a
    where a.user_id = auth.uid()
  ) then
    raise exception 'صرف مجاز ایڈمن آرڈر کا اسٹیٹس تبدیل کر سکتا ہے';
  end if;
  if p_status not in ('pending','confirmed','packed','shipped','delivered','cancelled','returned','refunded') then
    raise exception 'آرڈر اسٹیٹس درست نہیں';
  end if;
  select * into v_order from public.store_orders where id = p_order_id for update;
  if not found then raise exception 'آرڈر نہیں ملا'; end if;

  if p_status = 'delivered' and not v_order.stock_deducted then
    for v_item in select value from jsonb_array_elements(v_order.items)
    loop
      v_product_id := nullif(v_item->>'product_id','')::uuid;
      v_qty := greatest(1, coalesce((v_item->>'quantity')::integer,1));
      if v_product_id is not null then
        select stock into v_stock from public.products where id = v_product_id for update;
        if not found then raise exception 'آرڈر میں شامل ایک پروڈکٹ اب موجود نہیں'; end if;
        if v_stock < v_qty then
          raise exception 'اس پروڈکٹ کا موجودہ اسٹاک آرڈر کی مقدار سے کم ہے۔ پہلے اسٹاک درست کریں، پھر ڈیلیور کریں۔';
        end if;
        update public.products set stock = stock - v_qty, updated_at = now() where id = v_product_id;
      end if;
    end loop;
    update public.store_orders set status = p_status, stock_deducted = true where id = p_order_id;
    v_order.stock_deducted := true;
  else
    update public.store_orders set status = p_status where id = p_order_id;
  end if;
  return query select p_order_id, p_status, v_order.stock_deducted;
end;
$function$;

-- This RPC changes order status and therefore must not be callable anonymously.
revoke all on function public.admin_set_order_status(uuid,text) from public, anon;
grant execute on function public.admin_set_order_status(uuid,text) to authenticated, service_role;

create table if not exists public.affiliate_referral_clicks (
  token uuid primary key default gen_random_uuid(),
  partner_id uuid not null references public.affiliate_partners(user_id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists affiliate_referral_clicks_partner_created_idx
  on public.affiliate_referral_clicks(partner_id,created_at desc);

create table if not exists public.affiliate_commissions (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid not null references public.affiliate_partners(user_id) on delete restrict,
  order_id uuid not null unique references public.store_orders(id) on delete restrict,
  order_no text not null,
  sale_amount_pkr numeric(12,2) not null check (sale_amount_pkr >= 0),
  commission_rate numeric(5,2) not null check (commission_rate between 0 and 50),
  commission_amount_pkr numeric(12,2) not null check (commission_amount_pkr >= 0),
  status text not null default 'available' check (status in ('available','paid','void','recovery_required')),
  created_at timestamptz not null default now(),
  paid_at timestamptz,
  payout_reference text,
  amount_paid_pkr numeric(12,2) not null default 0 check (amount_paid_pkr >= 0)
);

create table if not exists public.affiliate_payout_requests (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid not null references public.affiliate_partners(user_id) on delete restrict,
  amount_pkr numeric(12,2) not null check (amount_pkr > 0),
  payout_method text not null check (payout_method in ('easypaisa','jazzcash','bank')),
  account_name text not null check (char_length(btrim(account_name)) between 2 and 100),
  account_number text not null check (char_length(btrim(account_number)) between 5 and 80),
  status text not null default 'pending' check (status in ('pending','approved','rejected','paid')),
  requested_at timestamptz not null default now(),
  processed_at timestamptz,
  processed_by uuid references auth.users(id),
  admin_note text
);

-- Prevent duplicate partner accounts using the same normalized mobile number.
create unique index if not exists affiliate_partners_phone_unique_idx
  on public.affiliate_partners (regexp_replace(phone, '[^0-9]', '', 'g'));

create index if not exists affiliate_partners_status_idx on public.affiliate_partners(status);
create index if not exists affiliate_commissions_partner_status_idx on public.affiliate_commissions(partner_id,status);
create index if not exists affiliate_payout_requests_partner_status_idx on public.affiliate_payout_requests(partner_id,status);

create or replace function public.affiliate_is_store_admin()
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.store_admins a
    where a.user_id = (select auth.uid())
      and lower(coalesce(a.role,'')) in ('owner','admin')
  );
$$;

create or replace function public.affiliate_assign_referral_code()
returns trigger
language plpgsql
set search_path = public, extensions
as $$
declare
  candidate text;
begin
  loop
    candidate := 'LR' || upper(substr(encode(gen_random_bytes(6), 'hex'), 1, 8));
    exit when not exists (
      select 1 from public.affiliate_partners p where p.referral_code = candidate
    );
  end loop;
  new.referral_code := candidate;
  new.status := 'pending';
  new.reviewed_at := null;
  new.reviewed_by := null;
  return new;
end;
$$;

drop trigger if exists affiliate_partner_registration_guard on public.affiliate_partners;
create trigger affiliate_partner_registration_guard
before insert on public.affiliate_partners
for each row execute function public.affiliate_assign_referral_code();

create or replace function public.record_affiliate_referral_click(requested_code text)
returns uuid
language plpgsql security definer
set search_path = public
as $$
declare
  matched_partner uuid;
  new_token uuid;
begin
  select p.user_id into matched_partner
  from public.affiliate_partners p
  where upper(p.referral_code) = upper(btrim(coalesce(requested_code,'')))
    and p.status = 'approved';
  if matched_partner is null then
    return null;
  end if;

  -- Reuse a recent click token for this partner to avoid needless rows on reloads.
  select c.token into new_token
  from public.affiliate_referral_clicks c
  where c.partner_id = matched_partner
    and c.created_at >= now() - interval '1 minute'
  order by c.created_at desc
  limit 1;
  if new_token is not null then
    return new_token;
  end if;

  insert into public.affiliate_referral_clicks(partner_id)
  values (matched_partner) returning token into new_token;
  return new_token;
end;
$$;

create or replace function public.affiliate_attach_order_referral()
returns trigger
language plpgsql security definer
set search_path = public
as $$
declare
  click_partner uuid;
  click_time timestamptz;
  partner_phone text;
  allowed_days integer;
begin
  new.affiliate_partner_id := null;
  new.affiliate_referral_at := null;
  if new.affiliate_referral_token is null then
    new.affiliate_code := null;
    return new;
  end if;

  select attribution_days into allowed_days
  from public.affiliate_settings where id=1;
  select c.partner_id,c.created_at,p.phone
    into click_partner,click_time,partner_phone
  from public.affiliate_referral_clicks c
  join public.affiliate_partners p on p.user_id=c.partner_id
  where c.token=new.affiliate_referral_token
    and p.status='approved'
    and c.created_at >= now()-make_interval(days => coalesce(allowed_days,30))
    and c.created_at <= now();

  if click_partner is null
     or regexp_replace(coalesce(partner_phone,''),'[^0-9]','','g')
        = regexp_replace(coalesce(new.phone,''),'[^0-9]','','g') then
    new.affiliate_code := null;
    new.affiliate_referral_token := null;
    return new;
  end if;

  select referral_code into new.affiliate_code
  from public.affiliate_partners where user_id=click_partner;
  new.affiliate_partner_id := click_partner;
  new.affiliate_referral_at := click_time;
  return new;
end;
$$;

drop trigger if exists store_orders_affiliate_referral on public.store_orders;
drop trigger if exists store_orders_affiliate_referral_update on public.store_orders;
create trigger store_orders_affiliate_referral
before insert on public.store_orders
for each row execute function public.affiliate_attach_order_referral();

-- Referral attribution is immutable after order creation.
create or replace function public.affiliate_preserve_order_referral()
returns trigger
language plpgsql
set search_path = public
as $func$
begin
  new.affiliate_code := old.affiliate_code;
  new.affiliate_referral_at := old.affiliate_referral_at;
  new.affiliate_referral_token := old.affiliate_referral_token;
  new.affiliate_partner_id := old.affiliate_partner_id;
  return new;
end;
$func$;

create trigger store_orders_affiliate_referral_update
before update on public.store_orders
for each row execute function public.affiliate_preserve_order_referral();

create or replace function public.affiliate_record_delivered_order()
returns trigger
language plpgsql security definer
set search_path = public
as $$
declare
  current_rate numeric(5,2);
  eligible_amount numeric(12,2);
begin
  if new.status = 'delivered' and old.status is distinct from 'delivered'
     and new.affiliate_partner_id is not null
     then
    select s.commission_rate into current_rate
    from public.affiliate_settings s where s.id = 1;

    eligible_amount := greatest(0, coalesce(new.subtotal,0) - coalesce(new.discount_amount,0));

    insert into public.affiliate_commissions (
      partner_id, order_id, order_no, sale_amount_pkr,
      commission_rate, commission_amount_pkr, status
    )
    values (
      new.affiliate_partner_id, new.id, new.order_no, eligible_amount,
      coalesce(current_rate,5.00),
      round(eligible_amount * coalesce(current_rate,5.00) / 100, 2),
      'available'
    )
    on conflict (order_id) do update
      set status='available',
          sale_amount_pkr=excluded.sale_amount_pkr,
          commission_rate=excluded.commission_rate,
          commission_amount_pkr=excluded.commission_amount_pkr
      where affiliate_commissions.status='void'
        and affiliate_commissions.amount_paid_pkr=0;
  elsif new.status in ('cancelled','returned','refunded') then
    update public.affiliate_commissions
       set status = case
         when status = 'paid' or amount_paid_pkr > 0 then 'recovery_required'
         else 'void'
       end
     where order_id = new.id;
  end if;
  return new;
end;
$$;

drop trigger if exists store_orders_affiliate_commission on public.store_orders;
create trigger store_orders_affiliate_commission
after update of status on public.store_orders
for each row execute function public.affiliate_record_delivered_order();

create or replace function public.request_affiliate_payout(
  requested_amount numeric,
  requested_method text,
  requested_account_name text,
  requested_account_number text
)
returns uuid
language plpgsql security definer
set search_path = public
as $$
declare
  partner_status text;
  available_amount numeric(12,2);
  reserved_amount numeric(12,2);
  new_request_id uuid;
begin
  -- Serialize payout requests per partner to prevent concurrent over-reservation.
  perform pg_advisory_xact_lock(hashtextextended((select auth.uid())::text, 0));

  select p.status into partner_status
  from public.affiliate_partners p
  where p.user_id = (select auth.uid());

  if partner_status is distinct from 'approved' then
    raise exception 'Affiliate account is not approved';
  end if;
  if requested_amount is null or requested_amount <= 0 then
    raise exception 'Enter a valid payout amount';
  end if;
  if requested_method not in ('easypaisa','jazzcash','bank') then
    raise exception 'Unsupported payout method';
  end if;
  if requested_account_name is null or char_length(btrim(requested_account_name)) not between 2 and 100
     or requested_account_number is null or char_length(btrim(requested_account_number)) not between 5 and 80 then
    raise exception 'Enter valid payout account details';
  end if;

  select coalesce(sum(c.commission_amount_pkr - c.amount_paid_pkr),0) into available_amount
  from public.affiliate_commissions c
  where c.partner_id = (select auth.uid()) and c.status = 'available';

  select coalesce(sum(r.amount_pkr),0) into reserved_amount
  from public.affiliate_payout_requests r
  where r.partner_id = (select auth.uid()) and r.status in ('pending','approved');

  if requested_amount > available_amount - reserved_amount then
    raise exception 'Requested amount exceeds available commission';
  end if;

  insert into public.affiliate_payout_requests (
    partner_id, amount_pkr, payout_method, account_name, account_number
  ) values (
    (select auth.uid()), requested_amount, requested_method,
    btrim(requested_account_name), btrim(requested_account_number)
  ) returning id into new_request_id;

  return new_request_id;
end;
$$;

create or replace function public.affiliate_finalize_paid_payout()
returns trigger
language plpgsql security definer
set search_path = public
as $$
declare
  remaining_amount numeric(12,2);
  commission_row record;
  take_amount numeric(12,2);
begin
  -- Serialize settlement with new payout requests for the same partner.
  perform pg_advisory_xact_lock(hashtextextended(new.partner_id::text, 0));

  if new.status is distinct from old.status then
    if old.status = 'paid' then
      raise exception 'A paid payout cannot be changed';
    elsif new.status = 'paid' and old.status <> 'approved' then
      raise exception 'Only an approved payout can be marked paid';
    elsif old.status <> 'pending' and new.status in ('approved','rejected') then
      raise exception 'Invalid payout status transition';
    elsif old.status <> 'approved' and new.status = 'pending' then
      raise exception 'Invalid payout status transition';
    end if;
  end if;

  if new.status = 'paid' and old.status is distinct from 'paid' then
    remaining_amount := new.amount_pkr;

    for commission_row in
      select id, commission_amount_pkr, amount_paid_pkr
      from public.affiliate_commissions
      where partner_id = new.partner_id
        and status = 'available'
        and amount_paid_pkr < commission_amount_pkr
      order by created_at, id
      for update
    loop
      exit when remaining_amount <= 0;
      take_amount := least(
        commission_row.commission_amount_pkr - commission_row.amount_paid_pkr,
        remaining_amount
      );
      update public.affiliate_commissions
         set amount_paid_pkr = amount_paid_pkr + take_amount,
             status = case
               when amount_paid_pkr + take_amount >= commission_amount_pkr then 'paid'
               else 'available'
             end,
             paid_at = case
               when amount_paid_pkr + take_amount >= commission_amount_pkr then now()
               else paid_at
             end,
             payout_reference = new.id::text
       where id = commission_row.id;
      remaining_amount := remaining_amount - take_amount;
    end loop;

    if remaining_amount > 0 then
      raise exception 'Payout exceeds remaining commission balance';
    end if;
    new.processed_at := coalesce(new.processed_at, now());
    new.processed_by := coalesce(new.processed_by, (select auth.uid()));
  end if;
  return new;
end;
$$;

drop trigger if exists affiliate_payout_mark_paid on public.affiliate_payout_requests;
create trigger affiliate_payout_mark_paid
before update of status on public.affiliate_payout_requests
for each row execute function public.affiliate_finalize_paid_payout();

-- A payout request's amount and destination are fixed at submission time.
create or replace function public.affiliate_preserve_payout_request()
returns trigger
language plpgsql
set search_path = public
as $payout$
begin
  new.partner_id := old.partner_id;
  new.amount_pkr := old.amount_pkr;
  new.payout_method := old.payout_method;
  new.account_name := old.account_name;
  new.account_number := old.account_number;
  new.requested_at := old.requested_at;
  return new;
end;
$payout$;

drop trigger if exists affiliate_payout_request_immutable on public.affiliate_payout_requests;
create trigger affiliate_payout_request_immutable
before update on public.affiliate_payout_requests
for each row execute function public.affiliate_preserve_payout_request();

alter table public.affiliate_partners enable row level security;
alter table public.affiliate_settings enable row level security;
alter table public.affiliate_commissions enable row level security;
alter table public.affiliate_payout_requests enable row level security;
alter table public.affiliate_referral_clicks enable row level security;

drop policy if exists "Partners can register own affiliate profile" on public.affiliate_partners;
create policy "Partners can register own affiliate profile"
on public.affiliate_partners for insert to authenticated
with check (user_id = (select auth.uid()) and status = 'pending');

drop policy if exists "Partners can read own affiliate profile" on public.affiliate_partners;
create policy "Partners can read own affiliate profile"
on public.affiliate_partners for select to authenticated
using (user_id = (select auth.uid()));

drop policy if exists "Store admins manage affiliate partners" on public.affiliate_partners;
create policy "Store admins manage affiliate partners"
on public.affiliate_partners for all to authenticated
using (public.affiliate_is_store_admin())
with check (public.affiliate_is_store_admin());

drop policy if exists "Partners read own affiliate commissions" on public.affiliate_commissions;
create policy "Partners read own affiliate commissions"
on public.affiliate_commissions for select to authenticated
using (partner_id = (select auth.uid()));

drop policy if exists "Store admins manage affiliate commissions" on public.affiliate_commissions;
create policy "Store admins manage affiliate commissions"
on public.affiliate_commissions for all to authenticated
using (public.affiliate_is_store_admin())
with check (public.affiliate_is_store_admin());

drop policy if exists "Store admins manage affiliate settings" on public.affiliate_settings;
create policy "Store admins manage affiliate settings"
on public.affiliate_settings for all to authenticated
using (public.affiliate_is_store_admin())
with check (public.affiliate_is_store_admin());

drop policy if exists "Partners can read affiliate settings" on public.affiliate_settings;
create policy "Partners can read affiliate settings"
on public.affiliate_settings for select to authenticated
using (exists (
  select 1 from public.affiliate_partners p
  where p.user_id = (select auth.uid()) and p.status = 'approved'
));

drop policy if exists "Partners read own payout requests" on public.affiliate_payout_requests;
create policy "Partners read own payout requests"
on public.affiliate_payout_requests for select to authenticated
using (partner_id = (select auth.uid()));

drop policy if exists "Store admins manage payout requests" on public.affiliate_payout_requests;
create policy "Store admins manage payout requests"
on public.affiliate_payout_requests for all to authenticated
using (public.affiliate_is_store_admin())
with check (public.affiliate_is_store_admin());

revoke all on function public.record_affiliate_referral_click(text) from public;
grant execute on function public.record_affiliate_referral_click(text) to anon, authenticated;
revoke all on function public.request_affiliate_payout(numeric,text,text,text) from public;
grant execute on function public.request_affiliate_payout(numeric,text,text,text) to authenticated;
revoke all on function public.affiliate_is_store_admin() from public;
grant execute on function public.affiliate_is_store_admin() to authenticated;

grant select, insert, update on public.affiliate_partners to authenticated;
grant select on public.affiliate_commissions to authenticated;
grant select, update on public.affiliate_settings to authenticated;
grant select, update on public.affiliate_payout_requests to authenticated;

commit;


-- Affiliate payout proof: private receipt storage and payment metadata.
alter table public.affiliate_payout_requests
  add column if not exists payment_transaction_id text,
  add column if not exists payment_account_service text,
  add column if not exists payment_account_holder text,
  add column if not exists payment_account_number text,
  add column if not exists payment_receipt_path text;

-- Keep payment proof immutable after a payout has been marked paid.
create or replace function public.affiliate_preserve_payout_request()
returns trigger
language plpgsql
set search_path = public
as $payout$
begin
  new.partner_id := old.partner_id;
  new.amount_pkr := old.amount_pkr;
  new.payout_method := old.payout_method;
  new.account_name := old.account_name;
  new.account_number := old.account_number;
  new.requested_at := old.requested_at;
  if old.status = 'paid' then
    new.payment_transaction_id := old.payment_transaction_id;
    new.payment_account_service := old.payment_account_service;
    new.payment_account_holder := old.payment_account_holder;
    new.payment_account_number := old.payment_account_number;
    new.payment_receipt_path := old.payment_receipt_path;
  end if;
  return new;
end;
$payout$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('affiliate-payment-receipts','affiliate-payment-receipts',false,5242880,
        array['image/jpeg','image/png','image/webp','application/pdf'])
on conflict (id) do update set public=false, file_size_limit=5242880,
  allowed_mime_types=array['image/jpeg','image/png','image/webp','application/pdf'];

drop policy if exists "Affiliate admins upload payout receipts" on storage.objects;
create policy "Affiliate admins upload payout receipts"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'affiliate-payment-receipts'
  and public.affiliate_is_store_admin()
  and (storage.foldername(name))[1] is not null
);

drop policy if exists "Affiliate users read own payout receipts" on storage.objects;
create policy "Affiliate users read own payout receipts"
on storage.objects for select to authenticated
using (
  bucket_id = 'affiliate-payment-receipts'
  and (
    public.affiliate_is_store_admin()
    or exists (
      select 1 from public.affiliate_payout_requests p
      where p.partner_id = auth.uid()
        and p.payment_receipt_path = storage.objects.name
    )
  )
);
