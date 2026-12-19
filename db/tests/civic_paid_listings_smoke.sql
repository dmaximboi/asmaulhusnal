\set ON_ERROR_STOP on
-- Run after Civic migrations 001-010.
insert into public.directory_profiles(user_id,display_name,category,description,city)
values ('quota-service-user','Quota Service User','Services','','Abidjan')
on conflict(user_id) do nothing;
insert into public.directory_services(profile_id,title,category)
select id,'First free service','General' from public.directory_profiles where user_id='quota-service-user';
insert into public.directory_services(profile_id,title,category)
select id,'Second free service','General' from public.directory_profiles where user_id='quota-service-user';

do $$
begin
  begin
    insert into public.directory_services(profile_id,title,category)
    select id,'Third free service','General' from public.directory_profiles where user_id='quota-service-user';
    raise exception 'Expected free service quota to reject a third listing';
  exception when raise_exception then
    if sqlerrm not like '%FREE_LISTING_LIMIT%' then raise; end if;
  end;
end $$;

select public.civic_create_work_post('quota-work-user','First work','A sufficiently long work description','Abidjan',null,null,null);
select public.civic_create_work_post('quota-work-user','Second work','A sufficiently long work description','Abidjan',null,null,null);
do $$
begin
  begin
    perform public.civic_create_work_post('quota-work-user','Third work','A sufficiently long work description','Abidjan',null,null,null);
    raise exception 'Expected combined work quota to reject a third listing';
  exception when raise_exception then
    if sqlerrm not like '%FREE_LISTING_LIMIT%' then raise; end if;
  end;
end $$;

insert into public.civic_subscriptions(user_id,provider,status,current_period_end)
values('quota-work-user','test','active',now()+interval '30 days')
on conflict(user_id) do update set status='active',current_period_end=excluded.current_period_end;
select public.civic_create_work_post('quota-work-user','Paid work','A sufficiently long work description','Abidjan',null,null,null);
select 'Civic combined quota and paid entitlement smoke test passed' as result;
