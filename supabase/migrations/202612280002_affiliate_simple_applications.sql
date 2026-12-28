-- Simple public affiliate application intake; no Auth account is created.
begin;
create table if not exists public.affiliate_applications (
 id uuid primary key default gen_random_uuid(),
 full_name text not null check (char_length(btrim(full_name)) between 2 and 100),
 phone text not null check (char_length(regexp_replace(phone,'[^0-9]','','g')) between 10 and 15),
 payout_method text not null check (payout_method in ('easypaisa','jazzcash','bank')),
 payout_account_name text not null check (char_length(btrim(payout_account_name)) between 2 and 100),
 payout_account_number text not null check (char_length(btrim(payout_account_number)) between 5 and 80),
 partner_user_id uuid unique references auth.users(id) on delete set null,
 status text not null default 'pending' check (status in ('pending','processing','approved','rejected')),
 created_at timestamptz not null default now(),
 reviewed_at timestamptz,
 reviewed_by uuid references auth.users(id)
);
drop index if exists public.affiliate_applications_phone_unique_idx;
create unique index if not exists affiliate_applications_phone_active_unique_idx on public.affiliate_applications (regexp_replace(phone,'[^0-9]','','g')) where status in ('pending','processing','approved');
create index if not exists affiliate_applications_status_created_idx on public.affiliate_applications(status,created_at desc);
alter table public.affiliate_applications enable row level security;
drop policy if exists "Public can submit affiliate applications" on public.affiliate_applications;
create policy "Public can submit affiliate applications" on public.affiliate_applications for insert to anon,authenticated
 with check (status='pending' and partner_user_id is null and reviewed_at is null and reviewed_by is null);
drop policy if exists "Store admins read affiliate applications" on public.affiliate_applications;
create policy "Store admins read affiliate applications" on public.affiliate_applications for select to authenticated using (public.affiliate_is_store_admin());
drop policy if exists "Store admins review affiliate applications" on public.affiliate_applications;
create policy "Store admins review affiliate applications" on public.affiliate_applications for update to authenticated using (public.affiliate_is_store_admin()) with check (public.affiliate_is_store_admin());
revoke all on public.affiliate_applications from public, anon, authenticated;
grant select, update on public.affiliate_applications to authenticated;
create or replace function public.reject_existing_affiliate_partner_application()
returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if exists(select 1 from public.affiliate_partners p where regexp_replace(p.phone,'[^0-9]','','g')=regexp_replace(new.phone,'[^0-9]','','g')) then
  raise exception 'یہ موبائل نمبر پہلے سے پارٹنر اکاؤنٹ کے ساتھ موجود ہے';
 end if;
 return new;
end; $$;
revoke all on function public.reject_existing_affiliate_partner_application() from public,anon,authenticated;
drop trigger if exists affiliate_application_existing_partner_guard on public.affiliate_applications;
create trigger affiliate_application_existing_partner_guard before insert on public.affiliate_applications
for each row execute function public.reject_existing_affiliate_partner_application();
grant insert (full_name,phone,payout_method,payout_account_name,payout_account_number) on public.affiliate_applications to anon,authenticated;
commit;
