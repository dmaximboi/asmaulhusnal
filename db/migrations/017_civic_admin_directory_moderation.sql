-- Civic moderator directory: account, job-post and job-report review.
-- This does not delete Neon Auth identities. "Remove from Civic" deletes only
-- Civic profile/services/location and that user's Civic work posts.
alter table public.civic_admin_audit_log
  add column if not exists target_user_id text,
  add column if not exists work_id uuid;

create table if not exists public.civic_user_moderation (
  user_id text primary key,
  status text not null check(status in ('suspended','removed')),
  reason text not null default '',
  moderated_by text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.civic_user_moderation enable row level security;
revoke all on public.civic_user_moderation from public,anonymous,authenticated;

create or replace function public.civic_block_moderated_profile()
returns trigger language plpgsql security definer set search_path=public,pg_temp as $civic$
begin
  if auth.user_id()=new.user_id and exists(select 1 from public.civic_user_moderation m where m.user_id=new.user_id) then
    raise exception 'Civic access has been suspended or removed by a moderator' using errcode='42501';
  end if;
  return new;
end;
$civic$;
drop trigger if exists civic_block_moderated_profile on public.directory_profiles;
create trigger civic_block_moderated_profile before insert or update
on public.directory_profiles for each row execute function public.civic_block_moderated_profile();
revoke all on function public.civic_block_moderated_profile() from public,anonymous,authenticated;

create table if not exists public.directory_work_reports (
  id uuid primary key default gen_random_uuid(),
  work_id uuid not null references public.directory_work_posts(id) on delete cascade,
  reporter_user_id text not null,
  reason text not null check(reason in ('spam','fraud','incorrect','abuse','other')),
  details text not null default '' check(char_length(details)<=1000),
  moderation_status text not null default 'pending'
    check(moderation_status in ('pending','dismissed','actioned')),
  created_at timestamptz not null default now()
);
create index if not exists directory_work_reports_pending_idx
  on public.directory_work_reports(moderation_status,created_at desc);
alter table public.directory_work_reports enable row level security;
revoke all on public.directory_work_reports from public,anonymous,authenticated;

create or replace function public.directory_report_work_post(
  target_work_id uuid, reason text, details text default ''
) returns uuid
language plpgsql security definer set search_path=public,pg_temp as $$
declare current_user_id text:=auth.user_id(); report_id uuid;
begin
  if current_user_id is null then raise exception 'Authentication required' using errcode='42501'; end if;
  if reason not in ('spam','fraud','incorrect','abuse','other') then
    raise exception 'Choose a valid report reason' using errcode='22023';
  end if;
  if not exists(select 1 from public.directory_work_posts w where w.id=target_work_id and w.moderation_status='approved') then
    raise exception 'That work post cannot be reported' using errcode='P0002';
  end if;
  if exists(select 1 from public.directory_work_posts w where w.id=target_work_id and w.owner_user_id=current_user_id) then
    raise exception 'You cannot report your own work post' using errcode='42501';
  end if;
  insert into public.directory_work_reports(work_id,reporter_user_id,reason,details)
  values(target_work_id,current_user_id,reason,left(coalesce(details,''),1000))
  returning id into report_id;
  return report_id;
end;
$$;
revoke all on function public.directory_report_work_post(uuid,text,text) from public,anonymous;
grant execute on function public.directory_report_work_post(uuid,text,text) to authenticated;

create or replace function public.civic_admin_directory_users()
returns table(user_id text,email text,display_name text,profile_status text,civic_status text,service_listings bigint,work_posts bigint,member_reports bigint,last_activity timestamptz)
language plpgsql stable security definer set search_path=public,pg_temp as $$
begin
  if not public.is_directory_admin() then raise exception 'Moderator access required' using errcode='42501'; end if;
  return query
  with account_ids as (
    select u.id::text uid from neon_auth."user" u
    union select p.user_id from public.directory_profiles p
    union select w.owner_user_id from public.directory_work_posts w
  )
  select a.uid,u.email,p.display_name,p.moderation_status,m.status,
    (select count(*) from public.directory_services s join public.directory_profiles sp on sp.id=s.profile_id where sp.user_id=a.uid),
    (select count(*) from public.directory_work_posts w where w.owner_user_id=a.uid),
    (select count(*) from public.directory_reports r join public.directory_profiles rp on rp.id=r.profile_id where rp.user_id=a.uid)
      +(select count(*) from public.directory_work_reports wr where wr.reporter_user_id=a.uid),
    greatest(p.updated_at,(select max(w.created_at) from public.directory_work_posts w where w.owner_user_id=a.uid))
  from account_ids a
  left join neon_auth."user" u on u.id::text=a.uid
  left join public.directory_profiles p on p.user_id=a.uid
  left join public.civic_user_moderation m on m.user_id=a.uid
  order by greatest(p.updated_at,(select max(w.created_at) from public.directory_work_posts w where w.owner_user_id=a.uid)) desc nulls last
  limit 1000;
end;
$$;
revoke all on function public.civic_admin_directory_users() from public,anonymous;
grant execute on function public.civic_admin_directory_users() to authenticated;

create or replace function public.civic_admin_directory_work_posts()
returns table(work_id uuid,title text,description text,city text,neighbourhood text,owner_user_id text,owner_email text,moderation_status text,created_at timestamptz,views bigint,applications bigint,open_reports bigint)
language plpgsql stable security definer set search_path=public,pg_temp as $$
begin
  if not public.is_directory_admin() then raise exception 'Moderator access required' using errcode='42501'; end if;
  return query select w.id,w.title,w.description,w.city,w.neighbourhood,w.owner_user_id,u.email,w.moderation_status,w.created_at,
    (select count(*) from public.civic_work_post_events e where e.work_id=w.id and e.event_type='view'),
    (select count(*) from public.directory_work_applications a where a.work_id=w.id),
    (select count(*) from public.directory_work_reports r where r.work_id=w.id and r.moderation_status='pending')
  from public.directory_work_posts w left join neon_auth."user" u on u.id::text=w.owner_user_id
  order by w.created_at desc limit 1000;
end;
$$;
revoke all on function public.civic_admin_directory_work_posts() from public,anonymous;
grant execute on function public.civic_admin_directory_work_posts() to authenticated;

create or replace function public.civic_admin_work_reports()
returns table(report_id uuid,work_id uuid,title text,owner_user_id text,owner_email text,reason text,details text,reporter_user_id text,created_at timestamptz)
language plpgsql stable security definer set search_path=public,pg_temp as $$
begin
  if not public.is_directory_admin() then raise exception 'Moderator access required' using errcode='42501'; end if;
  return query select r.id,r.work_id,w.title,w.owner_user_id,u.email,r.reason,r.details,r.reporter_user_id,r.created_at
  from public.directory_work_reports r join public.directory_work_posts w on w.id=r.work_id
  left join neon_auth."user" u on u.id::text=w.owner_user_id
  where r.moderation_status='pending' order by r.created_at desc limit 500;
end;
$$;
revoke all on function public.civic_admin_work_reports() from public,anonymous;
grant execute on function public.civic_admin_work_reports() to authenticated;

create or replace function public.civic_admin_review_work_report(target_report_id uuid,decision text)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare selected_work uuid;
begin
  if not public.is_directory_admin() then raise exception 'Moderator access required' using errcode='42501'; end if;
  if decision not in ('dismissed','actioned') then raise exception 'Invalid report decision' using errcode='22023'; end if;
  update public.directory_work_reports set moderation_status=decision
  where id=target_report_id and moderation_status='pending' returning work_id into selected_work;
  if selected_work is null then raise exception 'Open work report not found' using errcode='P0002'; end if;
  if decision='actioned' then
    update public.directory_work_posts set moderation_status='suspended' where id=selected_work;
  end if;
  insert into public.civic_admin_audit_log(admin_user_id,action,work_id,metadata)
  values(auth.user_id(),'review_work_report',selected_work,jsonb_build_object('report_id',target_report_id,'decision',decision));
end;
$$;
revoke all on function public.civic_admin_review_work_report(uuid,text) from public,anonymous;
grant execute on function public.civic_admin_review_work_report(uuid,text) to authenticated;

create or replace function public.civic_admin_moderate_work_post(target_work_id uuid,action text)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
begin
  if not public.is_directory_admin() then raise exception 'Moderator access required' using errcode='42501'; end if;
  if action not in ('cancel','delete') then raise exception 'Invalid job action' using errcode='22023'; end if;
  if action='cancel' then
    update public.directory_work_posts set moderation_status='rejected' where id=target_work_id;
    if not found then raise exception 'Work post not found' using errcode='P0002'; end if;
  else
    if not exists(select 1 from public.directory_work_posts where id=target_work_id) then
      raise exception 'Work post not found' using errcode='P0002';
    end if;
    delete from public.directory_work_posts where id=target_work_id;
  end if;
  insert into public.civic_admin_audit_log(admin_user_id,action,work_id,metadata)
  values(auth.user_id(),'moderate_work_post',target_work_id,jsonb_build_object('decision',action));
end;
$$;
revoke all on function public.civic_admin_moderate_work_post(uuid,text) from public,anonymous;
grant execute on function public.civic_admin_moderate_work_post(uuid,text) to authenticated;

create or replace function public.civic_admin_moderate_user(target_user_id text,action text)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare target_profile uuid;
begin
  if not public.is_directory_admin() then raise exception 'Moderator access required' using errcode='42501'; end if;
  if target_user_id is null or length(target_user_id)<1 or length(target_user_id)>200 then
    raise exception 'Invalid user' using errcode='22023';
  end if;
  if exists(select 1 from public.directory_admins where user_id=target_user_id) then
    raise exception 'Administrator accounts cannot be removed through Civic moderation' using errcode='42501';
  end if;
  select id into target_profile from public.directory_profiles where user_id=target_user_id;
  if action in ('suspend','remove') then
    insert into public.civic_user_moderation(user_id,status,reason,moderated_by,updated_at)
    values(target_user_id,case when action='remove' then 'removed' else 'suspended' end,'Moderator action',auth.user_id(),now())
    on conflict(user_id) do update set status=excluded.status,moderated_by=excluded.moderated_by,updated_at=now();
    if action='suspend' then
      update public.directory_profiles set moderation_status='suspended',is_active=false,reviewed_by=auth.user_id(),reviewed_at=now()
      where user_id=target_user_id;
      update public.directory_work_posts set moderation_status='suspended' where owner_user_id=target_user_id;
    else
      delete from public.directory_work_posts where owner_user_id=target_user_id;
      delete from public.directory_profiles where user_id=target_user_id;
    end if;
  elsif action='restore' then
    delete from public.civic_user_moderation where user_id=target_user_id;
    update public.directory_profiles set moderation_status='pending',is_active=false,is_verified=false,reviewed_by=null,reviewed_at=null
    where user_id=target_user_id;
    update public.directory_work_posts set moderation_status='rejected' where owner_user_id=target_user_id;
  else
    raise exception 'Invalid user action' using errcode='22023';
  end if;
  insert into public.civic_admin_audit_log(admin_user_id,action,profile_id,target_user_id,metadata)
  values(auth.user_id(),'moderate_civic_user',target_profile,target_user_id,jsonb_build_object('decision',action,'auth_account_retained',true));
end;
$$;
revoke all on function public.civic_admin_moderate_user(text,text) from public,anonymous;
grant execute on function public.civic_admin_moderate_user(text,text) to authenticated;

notify pgrst,'reload schema';

comment on function public.civic_admin_moderate_user(text,text) is
  'Moderator action on Civic directory data only; the Neon Auth identity is retained.';
comment on function public.civic_admin_moderate_work_post(uuid,text) is
  'Moderator can cancel a job post from public search or permanently delete its Civic record.';

comment on table public.civic_user_moderation is 'Blocks suspended or removed identities from creating new Civic profiles or job posts; Neon Auth login remains intact.';
