-- Additional payout payment proof fields and private receipt storage.
alter table public.affiliate_payout_requests
  add column if not exists payment_transaction_id text,
  add column if not exists payment_account_service text,
  add column if not exists payment_account_holder text,
  add column if not exists payment_account_number text,
  add column if not exists payment_receipt_path text;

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
with check (bucket_id='affiliate-payment-receipts'
  and public.affiliate_is_store_admin()
  and (storage.foldername(name))[1] is not null);

drop policy if exists "Affiliate users read own payout receipts" on storage.objects;
create policy "Affiliate users read own payout receipts"
on storage.objects for select to authenticated
using (bucket_id='affiliate-payment-receipts'
  and (public.affiliate_is_store_admin()
    or exists (select 1 from public.affiliate_payout_requests p
      where p.partner_id=auth.uid()
        and p.payment_receipt_path=storage.objects.name)));


drop policy if exists "Affiliate admins delete payout receipts" on storage.objects;
create policy "Affiliate admins delete payout receipts"
on storage.objects for delete to authenticated
using (bucket_id='affiliate-payment-receipts' and public.affiliate_is_store_admin());
