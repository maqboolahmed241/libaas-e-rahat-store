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
 status text not null default 'pending' check (status in ('pending','approved','rejected')),
 created_at timestamptz not null default now(),
 reviewed_at timestamptz,
 reviewed_by uuid references auth.users(id)
);
drop index if exists public.affiliate_applications_phone_unique_idx;
create unique index if not exists affiliate_applications_phone_active_unique_idx on public.affiliate_applications (regexp_replace(phone,'[^0-9]','','g')) where status in ('pending','approved');
create index if not exists affiliate_applications_status_created_idx on public.affiliate_applications(status,created_at desc);
alter table public.affiliate_applications enable row level security;
drop policy if exists "Store admins read affiliate applications" on public.affiliate_applications;
create policy "Store admins read affiliate applications" on public.affiliate_applications for select to authenticated using (public.affiliate_is_store_admin());
drop policy if exists "Store admins review affiliate applications" on public.affiliate_applications;
create policy "Store admins review affiliate applications" on public.affiliate_applications for update to authenticated using (public.affiliate_is_store_admin()) with check (public.affiliate_is_store_admin());
revoke all on public.affiliate_applications from public, anon, authenticated;
grant select, update on public.affiliate_applications to authenticated;
create or replace function public.submit_affiliate_application(p_full_name text,p_phone text,p_payout_method text,p_account_name text,p_account_number text)
returns uuid language plpgsql security definer set search_path=public as $$
declare v_id uuid; v_phone text;
begin
 if char_length(btrim(coalesce(p_full_name,''))) not between 2 and 100 then raise exception 'درست پورا نام درج کریں'; end if;
 v_phone := regexp_replace(coalesce(p_phone,''),'[^0-9]','','g');
 if char_length(v_phone) not between 10 and 15 then raise exception 'درست موبائل نمبر درج کریں'; end if;
 if p_payout_method not in ('easypaisa','jazzcash','bank') then raise exception 'ادائیگی کا طریقہ درست منتخب کریں'; end if;
 if char_length(btrim(coalesce(p_account_name,''))) not between 2 and 100 then raise exception 'درست اکاؤنٹ ہولڈر کا نام درج کریں'; end if;
 if char_length(btrim(coalesce(p_account_number,''))) not between 5 and 80 then raise exception 'درست اکاؤنٹ نمبر یا IBAN درج کریں'; end if;
 perform pg_advisory_xact_lock(hashtextextended(v_phone, 0));
 if exists(select 1 from public.affiliate_applications where regexp_replace(phone,'[^0-9]','','g')=v_phone and status in ('pending','approved')) then raise exception 'اس موبائل نمبر کی درخواست پہلے سے موجود ہے یا منظور شدہ پارٹنر ہے'; end if;
 if exists(select 1 from public.affiliate_partners where regexp_replace(phone,'[^0-9]','','g')=v_phone) then raise exception 'یہ موبائل نمبر پہلے سے پارٹنر اکاؤنٹ کے ساتھ موجود ہے'; end if;
 insert into public.affiliate_applications(full_name,phone,payout_method,payout_account_name,payout_account_number)
 values(btrim(p_full_name),btrim(p_phone),p_payout_method,btrim(p_account_name),btrim(p_account_number)) returning id into v_id;
 return v_id;
end; $$;
revoke all on function public.submit_affiliate_application(text,text,text,text,text) from public;
grant execute on function public.submit_affiliate_application(text,text,text,text,text) to anon,authenticated;
commit;