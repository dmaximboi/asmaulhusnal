-- Civic age declaration and Bachs three-day grace smoke tests.
\set ON_ERROR_STOP on

select set_config('request.jwt.claim.sub','civic-age-user-16',false);
select public.civic_confirm_age((current_date - interval '16 years')::date);
select 1 / (case when exists(select 1 from public.civic_age_attestations where user_id='civic-age-user-16') then 1 else 0 end);

do $$
begin
  perform public.civic_confirm_age((current_date - interval '15 years')::date);
  raise exception 'Underage Civic declaration was accepted';
exception when sqlstate '22023' then
  null;
end $$;

do $$
begin
  perform public.civic_assert_listing_quota('civic-age-user-not-confirmed');
  raise exception 'Listing quota accepted a user without age attestation';
exception when sqlstate '42501' then
  null;
end $$;

insert into public.civic_subscriptions(
  user_id,provider,provider_subscription_id,status,current_period_start,current_period_end,past_due_since
) values (
  'civic-grace-user','bachs','sub-civic-grace-test','past_due',
  now()-interval '1 month',now()-interval '1 day',now()-interval '2 days'
) on conflict(user_id) do update set
  provider=excluded.provider,provider_subscription_id=excluded.provider_subscription_id,
  status=excluded.status,current_period_start=excluded.current_period_start,
  current_period_end=excluded.current_period_end,past_due_since=excluded.past_due_since;

select 1 / (case when public.civic_user_has_paid_listing_access('civic-grace-user') then 1 else 0 end);

update public.civic_subscriptions set past_due_since=now()-interval '4 days'
where user_id='civic-grace-user';
select 1 / (case when not public.civic_user_has_paid_listing_access('civic-grace-user') then 1 else 0 end);

update public.civic_subscriptions set status='active',current_period_end=now()+interval '1 month',past_due_since=null
where user_id='civic-grace-user';
select 1 / (case when public.civic_user_has_paid_listing_access('civic-grace-user') then 1 else 0 end);

update public.civic_subscriptions set status='trialing',current_period_end=now()+interval '1 month'
where user_id='civic-grace-user';
select 1 / (case when public.civic_user_has_paid_listing_access('civic-grace-user') then 1 else 0 end);
