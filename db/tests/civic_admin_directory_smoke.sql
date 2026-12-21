-- Disposable PostgreSQL smoke test for Civic admin user/job/report moderation.
insert into neon_auth."user"(id,email) values
 ('00000000-0000-0000-0000-000000000001','admin@example.test'),
 ('00000000-0000-0000-0000-000000000002','owner@example.test'),
 ('00000000-0000-0000-0000-000000000003','reporter@example.test');
insert into public.directory_admins(user_id) values('00000000-0000-0000-0000-000000000001');
insert into public.directory_profiles(id,user_id,display_name,category,city,moderation_status,is_active)
values('00000000-0000-0000-0000-000000000021','00000000-0000-0000-0000-000000000002','Test Owner','Services','Test City','approved',true);
insert into public.directory_work_posts(id,owner_user_id,title,description,city)
values
 ('00000000-0000-0000-0000-000000000011','00000000-0000-0000-0000-000000000002','Test job one','A test job description','Test City'),
 ('00000000-0000-0000-0000-000000000012','00000000-0000-0000-0000-000000000002','Test job two','Another test job description','Test City');

select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000003',false);
select public.directory_report_work_post('00000000-0000-0000-0000-000000000011','spam','Smoke-test report');
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',false);

do $$
begin
  if not exists(select 1 from public.civic_admin_directory_users() where user_id='00000000-0000-0000-0000-000000000002') then
    raise exception 'Admin user directory did not return the Civic member';
  end if;
  if not exists(select 1 from public.civic_admin_directory_work_posts() where work_id='00000000-0000-0000-0000-000000000011') then
    raise exception 'Admin job directory did not return the work post';
  end if;
  if not exists(select 1 from public.civic_admin_work_reports() where work_id='00000000-0000-0000-0000-000000000011') then
    raise exception 'Admin work-report queue did not return the report';
  end if;
  perform public.civic_admin_review_work_report(
    (select id from public.directory_work_reports where work_id='00000000-0000-0000-0000-000000000011'),
    'actioned'
  );
  if (select moderation_status from public.directory_work_posts where id='00000000-0000-0000-0000-000000000011') <> 'suspended' then
    raise exception 'Actioned job report did not suspend the work post';
  end if;
  perform public.civic_admin_moderate_work_post('00000000-0000-0000-0000-000000000012','cancel');
  if (select moderation_status from public.directory_work_posts where id='00000000-0000-0000-0000-000000000012') <> 'rejected' then
    raise exception 'Cancel job did not remove it from public results';
  end if;
  perform public.civic_admin_moderate_user('00000000-0000-0000-0000-000000000002','suspend');
  if (select moderation_status from public.directory_profiles where user_id='00000000-0000-0000-0000-000000000002') <> 'suspended' then
    raise exception 'Suspend user did not suspend their Civic profile';
  end if;
  perform public.civic_admin_moderate_user('00000000-0000-0000-0000-000000000002','remove');
  if exists(select 1 from public.directory_profiles where user_id='00000000-0000-0000-0000-000000000002')
     or exists(select 1 from public.directory_work_posts where owner_user_id='00000000-0000-0000-0000-000000000002') then
    raise exception 'Remove from Civic did not delete the member Civic data';
  end if;
  if not exists(select 1 from neon_auth."user" where id='00000000-0000-0000-0000-000000000002') then
    raise exception 'Remove from Civic must retain the Neon Auth account';
  end if;
  if not exists(select 1 from public.civic_user_moderation where user_id='00000000-0000-0000-0000-000000000002' and status='removed') then
    raise exception 'Remove from Civic must block future Civic registration';
  end if;
  perform set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',false);
  begin
    perform public.directory_save_profile(
      '{"display_name":"Blocked member","category":"Services","city":"Test City"}'::jsonb,
      '{"latitude":5.3,"longitude":-4.0}'::jsonb,
      '[{"title":"Blocked service","category":"Services"}]'::jsonb
    );
    raise exception 'Removed user unexpectedly recreated a Civic profile';
  exception when insufficient_privilege then
    null;
  end;
  perform set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',false);
  perform public.civic_admin_moderate_user('00000000-0000-0000-0000-000000000002','restore');
  if exists(select 1 from public.civic_user_moderation where user_id='00000000-0000-0000-0000-000000000002') then
    raise exception 'Restore must remove the Civic moderation block';
  end if;
end $$;

select 'Civic admin directory moderation smoke test passed.' as result;
