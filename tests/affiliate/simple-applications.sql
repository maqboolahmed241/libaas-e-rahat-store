begin;

-- The public role may submit a new application but cannot read or alter applications.
set local role anon;
insert into public.affiliate_applications
  (full_name, phone, payout_method, payout_account_name, payout_account_number)
values
  ('CI Test Partner', '03000000000', 'easypaisa', 'CI Test Partner', '03000000000');
reset role;

do $$
begin
  if not exists (
    select 1 from public.affiliate_applications
    where phone='03000000000' and status='pending'
  ) then
    raise exception 'Anonymous application insert did not persist';
  end if;
  if has_table_privilege('anon','public.affiliate_applications','SELECT')
     or has_table_privilege('anon','public.affiliate_applications','UPDATE') then
    raise exception 'Anonymous role has excessive application-table privileges';
  end if;
end $$;

-- An authorized store admin can read the submitted application.
insert into auth.users(id) values ('11111111-1111-4111-8111-111111111111')
on conflict do nothing;
insert into public.store_admins(user_id,role)
values ('11111111-1111-4111-8111-111111111111','owner')
on conflict (user_id) do update set role='owner';
select set_config('request.jwt.claim.sub','11111111-1111-4111-8111-111111111111',true);
set local role authenticated;
do $$
declare visible_count integer;
begin
  select count(*) into visible_count
  from public.affiliate_applications
  where phone='03000000000';
  if visible_count <> 1 then
    raise exception 'Authorized admin cannot read the submitted application';
  end if;
end $$;
reset role;

rollback;
