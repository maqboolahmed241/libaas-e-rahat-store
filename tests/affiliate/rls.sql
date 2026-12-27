-- Additional RLS tests run against the disposable CI database after lifecycle.sql.
insert into auth.users(id) values
 ('10000000-0000-4000-8000-000000000001'),
 ('10000000-0000-4000-8000-000000000002'),
 ('10000000-0000-4000-8000-000000000003'),
 ('10000000-0000-4000-8000-000000000004')
on conflict do nothing;

insert into public.store_admins(user_id,role) values
 ('10000000-0000-4000-8000-000000000003','staff'),
 ('10000000-0000-4000-8000-000000000004','admin')
on conflict (user_id) do update set role=excluded.role;

insert into public.affiliate_partners(
 user_id,full_name,phone,payout_method,payout_account_name,payout_account_number
) values
 ('10000000-0000-4000-8000-000000000001','RLS Partner A','03001111111','easypaisa','Partner A','03001111111'),
 ('10000000-0000-4000-8000-000000000002','RLS Partner B','03002222222','jazzcash','Partner B','03002222222')
on conflict (user_id) do nothing;

update public.affiliate_partners set status='approved'
where user_id in ('10000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000002');

insert into public.store_orders(id,order_no,status,subtotal,discount_amount,delivery_fee,currency_code,phone)
values
 ('20000000-0000-4000-8000-000000000001','RLS-A','delivered',1000,0,0,'PKR','03003333333'),
 ('20000000-0000-4000-8000-000000000002','RLS-B','delivered',2000,0,0,'PKR','03004444444')
on conflict (id) do nothing;

insert into public.affiliate_commissions(
 partner_id,order_id,order_no,sale_amount_pkr,commission_rate,commission_amount_pkr
) values
 ('10000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000001','RLS-A',1000,5,50),
 ('10000000-0000-4000-8000-000000000002','20000000-0000-4000-8000-000000000002','RLS-B',2000,5,100)
on conflict (order_id) do nothing;

insert into public.affiliate_payout_requests(
 partner_id,amount_pkr,payout_method,account_name,account_number
) values
 ('10000000-0000-4000-8000-000000000001',50,'easypaisa','Partner A','03001111111'),
 ('10000000-0000-4000-8000-000000000002',100,'jazzcash','Partner B','03002222222');

insert into public.store_orders(id,order_no,status,subtotal,discount_amount,delivery_fee,total,currency_code,phone)
values
 ('20000000-0000-4000-8000-000000000011','RETURN-STATUS-TEST','delivered',1000,0,0,1000,'PKR','03005550111'),
 ('20000000-0000-4000-8000-000000000012','REFUND-STATUS-TEST','delivered',1000,0,0,1000,'PKR','03005550112')
on conflict (id) do nothing;

set role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',false);

do $$
declare n integer;
begin
 select count(*) into n from public.affiliate_partners;
 if n <> 1 then raise exception 'Partner must see only their own profile; saw %',n; end if;
 select count(*) into n from public.affiliate_commissions;
 if n <> 1 then raise exception 'Partner must see only their own commissions; saw %',n; end if;
 select count(*) into n from public.affiliate_payout_requests;
 if n <> 1 then raise exception 'Partner must see only their own payout requests; saw %',n; end if;

 update public.affiliate_partners set status='approved'
 where user_id='10000000-0000-4000-8000-000000000001' and status='approved';
 get diagnostics n = row_count;
 if n <> 0 then raise exception 'Partner unexpectedly updated their own approval status'; end if;

 update public.affiliate_payout_requests set status='paid'
 where partner_id='10000000-0000-4000-8000-000000000001';
 get diagnostics n = row_count;
 if n <> 0 then raise exception 'Partner unexpectedly updated payout status'; end if;
end $$;

select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000003',false);
do $$
declare is_admin boolean;
begin
 is_admin := public.affiliate_is_store_admin();
 if is_admin then raise exception 'Staff-only role must not be treated as an affiliate admin'; end if;
end $$;
do $$
declare n integer;
begin
 select count(*) into n from public.affiliate_partners;
 if n <> 0 then raise exception 'Unrelated user can read affiliate partner records'; end if;
 select count(*) into n from public.affiliate_commissions;
 if n <> 0 then raise exception 'Unrelated user can read affiliate commissions'; end if;
 select count(*) into n from public.affiliate_payout_requests;
 if n <> 0 then raise exception 'Unrelated user can read payout requests'; end if;
end $$;

-- Only owner/admin roles can manage affiliate payouts; request details stay immutable.
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000004',false);
do $$
declare is_admin boolean; n integer;
begin
 is_admin := public.affiliate_is_store_admin();
 if not is_admin then raise exception 'Admin role should be authorized'; end if;

 update public.affiliate_payout_requests
 set status='approved', amount_pkr=9999, account_number='HACKED', payout_method='bank'
 where partner_id='10000000-0000-4000-8000-000000000001';
 select count(*) into n from public.affiliate_payout_requests
 where partner_id='10000000-0000-4000-8000-000000000001'
   and amount_pkr=50 and account_number='03001111111' and payout_method='easypaisa'
   and status='approved';
 if n <> 1 then raise exception 'Admin update changed immutable payout request details'; end if;
end $$;

-- Only store owner/admin may set returned/refunded order states through the
-- existing admin RPC; partner and staff accounts must be rejected.
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',false);
do $$ begin
  begin
    perform * from public.admin_set_order_status('20000000-0000-4000-8000-000000000011','returned');
    raise exception 'Affiliate partner unexpectedly changed store order status';
  exception when others then
    if sqlerrm = 'Affiliate partner unexpectedly changed store order status' then raise; end if;
  end;
end $$;

select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000003',false);
do $$ begin
  begin
    perform * from public.admin_set_order_status('20000000-0000-4000-8000-000000000011','returned');
    raise exception 'Staff unexpectedly changed store order status';
  exception when others then
    if sqlerrm = 'Staff unexpectedly changed store order status' then raise; end if;
  end;
end $$;

select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000004',false);
select * from public.admin_set_order_status('20000000-0000-4000-8000-000000000011','returned');
select * from public.admin_set_order_status('20000000-0000-4000-8000-000000000012','refunded');

-- Verify resulting rows with the test runner role; authenticated admins use the RPC,
-- and the fixture intentionally does not grant direct store_orders table access.
reset role;
do $$ begin
  if (select status from public.store_orders where id='20000000-0000-4000-8000-000000000011') <> 'returned'
     or (select status from public.store_orders where id='20000000-0000-4000-8000-000000000012') <> 'refunded' then
    raise exception 'Authorized admin could not save returned/refunded statuses';
  end if;
end $$;

reset role;
reset request.jwt.claim.sub;

-- Verify that anonymous users cannot read private affiliate records and that
-- authenticated users cannot write ledger rows or invoke payout as anonymous.
do $$
begin
  if has_table_privilege('anon','public.affiliate_partners','select')
     or has_table_privilege('anon','public.affiliate_commissions','select')
     or has_table_privilege('anon','public.affiliate_payout_requests','select') then
    raise exception 'Anonymous role unexpectedly has direct read access to affiliate records';
  end if;

  if has_table_privilege('authenticated','public.affiliate_commissions','insert')
     or has_table_privilege('authenticated','public.affiliate_commissions','update')
     or has_table_privilege('authenticated','public.affiliate_commissions','delete') then
    raise exception 'Authenticated role unexpectedly has direct write access to commission ledger';
  end if;

  if has_function_privilege('anon','public.request_affiliate_payout(numeric,text,text,text)','execute') then
    raise exception 'Anonymous role unexpectedly can request affiliate payouts';
  end if;

  if not has_function_privilege('anon','public.record_affiliate_referral_click(text)','execute') then
    raise exception 'Anonymous role must be able to record a valid public referral click';
  end if;
end $$;
