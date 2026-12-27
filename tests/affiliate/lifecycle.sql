do $$
declare
  v_partner uuid := gen_random_uuid();
  v_token uuid;
  v_customer uuid := gen_random_uuid();
  v_admin uuid := gen_random_uuid();
  v_code text;
  v_order uuid;
  v_commission numeric(12,2);
  v_payout uuid;
  v_status text;
  v_paid numeric(12,2);
begin
  insert into auth.users(id) values (v_partner),(v_customer),(v_admin);
  insert into public.store_admins(user_id, role) values (v_admin,'owner');

  perform set_config('request.jwt.claim.sub', v_partner::text, true);
  insert into public.affiliate_partners(
    user_id, full_name, phone, payout_method, payout_account_name, payout_account_number
  ) values (v_partner,'Test Partner','03001234567','easypaisa','Test Partner','03001234567')
  returning referral_code into v_code;

  if not exists (
    select 1 from public.affiliate_partners where user_id=v_partner and status='pending'
  ) then raise exception 'New partner must start pending'; end if;

  if public.record_affiliate_referral_click(v_code) is not null then
    raise exception 'Pending partner must not receive active referral clicks';
  end if;

  begin
    insert into public.affiliate_partners(
      user_id,full_name,phone,payout_method,payout_account_name,payout_account_number
    ) values (gen_random_uuid(),'Duplicate Phone','0300-1234567','easypaisa','Duplicate','03001234567');
    raise exception 'Duplicate normalized partner phone was accepted';
  exception when unique_violation then
    null;
  end;

  perform set_config('request.jwt.claim.sub', v_admin::text, true);
  update public.affiliate_partners set status='approved' where user_id=v_partner;

  perform set_config('request.jwt.claim.sub', v_customer::text, true);
  v_token := public.record_affiliate_referral_click(v_code);
  insert into public.store_orders(order_no,status,subtotal,discount_amount,delivery_fee,currency_code,phone,affiliate_code,affiliate_referral_at,affiliate_referral_token)
  values ('TEST-VOID','pending',2000,200,300,'PKR','03009998888',v_code,now(),v_token)
  returning id into v_order;

  if (select affiliate_partner_id from public.store_orders where id=v_order) is distinct from v_partner
    then raise exception 'Valid approved referral was not attached'; end if;

  -- A later checkout update cannot replace the original attribution.
  update public.store_orders set affiliate_code=null, affiliate_partner_id=null where id=v_order;
  if (select affiliate_partner_id from public.store_orders where id=v_order) is distinct from v_partner
    then raise exception 'Referral attribution changed after order creation'; end if;

  update public.store_orders set status='delivered' where id=v_order;
  select commission_amount_pkr into v_commission from public.affiliate_commissions where order_id=v_order;
  if v_commission <> 90 then raise exception 'Expected 5%% of PKR 1,800 = 90; got %',v_commission; end if;

  update public.store_orders set status='cancelled' where id=v_order;
  if (select status from public.affiliate_commissions where order_id=v_order) <> 'void'
    then raise exception 'Unpaid commission should be void after cancellation'; end if;

  -- New order: test partial payout and then full settlement.
  v_token := public.record_affiliate_referral_click(v_code);
  insert into public.store_orders(order_no,status,subtotal,discount_amount,delivery_fee,currency_code,phone,affiliate_code,affiliate_referral_at,affiliate_referral_token)
  values ('TEST-PAYOUT','pending',2000,0,500,'PKR','03009998888',v_code,now(),v_token)
  returning id into v_order;
  update public.store_orders set status='delivered' where id=v_order;

  perform set_config('request.jwt.claim.sub', v_partner::text, true);
  v_payout := public.request_affiliate_payout(40,'easypaisa','Test Partner','03001234567');
  perform set_config('request.jwt.claim.sub', v_admin::text, true);
  update public.affiliate_payout_requests set status='approved' where id=v_payout;
  update public.affiliate_payout_requests set status='paid' where id=v_payout;
  select amount_paid_pkr,status into v_paid,v_status
    from public.affiliate_commissions where order_id=v_order;
  if v_paid <> 40 or v_status <> 'available' then
    raise exception 'Partial payout accounting failed: paid %, status %',v_paid,v_status;
  end if;

  -- A returned order with a partial payout must also be flagged for recovery.
  update public.store_orders set status='returned' where id=v_order;
  if (select status from public.affiliate_commissions where order_id=v_order) <> 'recovery_required'
    then raise exception 'Partially paid returned commission must be flagged for recovery'; end if;

  -- A fresh order tests full payout and full-paid reversal independently.
  v_token := public.record_affiliate_referral_click(v_code);
  insert into public.store_orders(order_no,status,subtotal,discount_amount,delivery_fee,currency_code,phone,affiliate_code,affiliate_referral_at,affiliate_referral_token)
  values ('TEST-FULL-PAYOUT','pending',2000,0,500,'PKR','03009998888',v_code,now(),v_token)
  returning id into v_order;
  update public.store_orders set status='delivered' where id=v_order;

  perform set_config('request.jwt.claim.sub', v_partner::text, true);
  v_payout := public.request_affiliate_payout(100,'bank','Test Partner','TEST-IBAN-12345');
  perform set_config('request.jwt.claim.sub', v_admin::text, true);
  update public.affiliate_payout_requests set status='approved' where id=v_payout;
  update public.affiliate_payout_requests set status='paid' where id=v_payout;
  select amount_paid_pkr,status into v_paid,v_status
    from public.affiliate_commissions where order_id=v_order;
  if v_paid <> 100 or v_status <> 'paid' then
    raise exception 'Final payout settlement failed: paid %, status %',v_paid,v_status;
  end if;

  -- Fully paid commission reversal must be flagged for manual recovery.
  update public.store_orders set status='returned' where id=v_order;
  if (select status from public.affiliate_commissions where order_id=v_order) <> 'recovery_required'
    then raise exception 'Paid returned commission must be flagged for recovery'; end if;

  -- Unpaid returned and refunded orders must both void commissions.
  v_token := public.record_affiliate_referral_click(v_code);
  insert into public.store_orders(order_no,status,subtotal,discount_amount,currency_code,phone,affiliate_code,affiliate_referral_token)
  values ('TEST-UNPAID-RETURN','pending',1500,0,'PKR','03006667771',v_code,v_token)
  returning id into v_order;
  update public.store_orders set status='delivered' where id=v_order;
  update public.store_orders set status='returned' where id=v_order;
  if (select status from public.affiliate_commissions where order_id=v_order) <> 'void'
    then raise exception 'Unpaid returned commission must be void'; end if;

  v_token := public.record_affiliate_referral_click(v_code);
  insert into public.store_orders(order_no,status,subtotal,discount_amount,currency_code,phone,affiliate_code,affiliate_referral_token)
  values ('TEST-UNPAID-REFUND','pending',1500,0,'PKR','03006667772',v_code,v_token)
  returning id into v_order;
  update public.store_orders set status='delivered' where id=v_order;
  update public.store_orders set status='refunded' where id=v_order;
  if (select status from public.affiliate_commissions where order_id=v_order) <> 'void'
    then raise exception 'Unpaid refunded commission must be void'; end if;

  -- A fully paid refunded order must be flagged for recovery as well.
  v_token := public.record_affiliate_referral_click(v_code);
  insert into public.store_orders(order_no,status,subtotal,discount_amount,currency_code,phone,affiliate_code,affiliate_referral_token)
  values ('TEST-PAID-REFUND','pending',2000,0,'PKR','03006667773',v_code,v_token)
  returning id into v_order;
  update public.store_orders set status='delivered' where id=v_order;
  perform set_config('request.jwt.claim.sub', v_partner::text, true);
  v_payout := public.request_affiliate_payout(100,'jazzcash','Test Partner','03001234567');
  perform set_config('request.jwt.claim.sub', v_admin::text, true);
  update public.affiliate_payout_requests set status='approved' where id=v_payout;
  update public.affiliate_payout_requests set status='paid' where id=v_payout;
  update public.store_orders set status='refunded' where id=v_order;
  if (select status from public.affiliate_commissions where order_id=v_order) <> 'recovery_required'
    then raise exception 'Paid refunded commission must be flagged for recovery'; end if;

  -- Self-referral must not attach.
  v_token := public.record_affiliate_referral_click(v_code);
  insert into public.store_orders(order_no,status,subtotal,discount_amount,currency_code,phone,affiliate_code,affiliate_referral_at,affiliate_referral_token)
  values ('TEST-SELF','pending',1000,0,'PKR','03001234567',v_code,now(),v_token)
  returning id into v_order;
  if (select affiliate_partner_id from public.store_orders where id=v_order) is not null
    then raise exception 'Self-referral was not blocked'; end if;

  -- Client timestamps are ignored; server records the actual order insertion time.
  v_token := public.record_affiliate_referral_click(v_code);
  insert into public.store_orders(order_no,status,subtotal,discount_amount,currency_code,phone,affiliate_code,affiliate_referral_at,affiliate_referral_token)
  values ('TEST-TIMESTAMP','pending',1000,0,'PKR','03005556666',v_code,now()-interval '31 days',v_token)
  returning id into v_order;
  if (select affiliate_partner_id from public.store_orders where id=v_order) is distinct from v_partner
    then raise exception 'Valid approved referral was rejected due to a client timestamp'; end if;
  if (select affiliate_referral_at from public.store_orders where id=v_order) < now()-interval '1 minute'
     or (select affiliate_referral_at from public.store_orders where id=v_order) > now()+interval '1 minute'
    then raise exception 'Referral timestamp was not replaced with server time'; end if;

  update public.store_orders set affiliate_code='LRINVALID1' where id=v_order;
  if (select affiliate_partner_id from public.store_orders where id=v_order) is distinct from v_partner
    then raise exception 'Attribution changed after order creation'; end if;

  -- A server-issued click token older than 30 days must not attach.
  v_token := public.record_affiliate_referral_click(v_code);
  update public.affiliate_referral_clicks set created_at=now()-interval '31 days' where token=v_token;
  insert into public.store_orders(order_no,status,subtotal,discount_amount,currency_code,phone,affiliate_code,affiliate_referral_token)
  values ('TEST-EXPIRED-TOKEN','pending',1000,0,'PKR','03005558888',v_code,v_token)
  returning id into v_order;
  if (select affiliate_partner_id from public.store_orders where id=v_order) is not null
    then raise exception 'Expired server referral token was accepted'; end if;

  -- A click inside the configured rolling 30-day period remains eligible.
  v_token := public.record_affiliate_referral_click(v_code);
  update public.affiliate_referral_clicks set created_at=now()-interval '29 days' where token=v_token;
  insert into public.store_orders(order_no,status,subtotal,discount_amount,currency_code,phone,affiliate_code,affiliate_referral_token)
  values ('TEST-VALID-29-DAYS','pending',1000,0,'PKR','03005559999',v_code,v_token)
  returning id into v_order;
  if (select affiliate_partner_id from public.store_orders where id=v_order) is distinct from v_partner
    then raise exception 'Referral inside the 30-day window was rejected'; end if;

  raise notice 'Affiliate lifecycle tests passed';
end $$;
