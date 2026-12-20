-- Civic work-post moderation and reporting.
-- New work posts remain private until a moderator approves them.
-- All moderation actions are checked in SECURITY DEFINER functions and audited.

alter table public.directory_work_posts
  add column if not exists moderation_status text not null default 'pending';

alter table public.directory_work_posts
  alter column moderation_status set default 'pending';

create index if not exists directory_work_posts_moderation_created_idx
  on public.directory_work_posts(moderation_status, created_at desc);

create table if not exists public.civic_work_reports (
  id uuid primary key default gen_random_uuid(),
  work_id uuid not null references public.directory_work_posts(id) on delete cascade,
  reporter_user_id text not null,
  reason text not null check (reason in ('spam','fraud','incorrect','abuse','other')),
  details text not null default '' check (char_length(details) <= 1000),
  moderation_status text not null default 'pending' check (moderation_status in ('pending','dismissed','actioned')),
  created_at timestamptz not null default now(),
  unique(work_id, reporter_user_id)
);

alter table public.civic_work_reports enable row level security;
revoke all on public.civic_work_reports from public, anonymous, authenticated;

create table if not exists public.civic_work_report_rate_limits (
  user_id text primary key,
  window_started_at timestamptz not null default now(),
  attempt_count integer not null default 0 check (attempt_count >= 0)
);
revoke all on public.civic_work_report_rate_limits from public,anonymous,authenticated;

create or replace function public.civic_report_work_post(
  target_work_id uuid,
  reporter_user_id text,
  report_reason text,
  report_details text default ''
) returns void
language plpgsql security definer set search_path=public,pg_temp as $$
declare reporter text := nullif(trim(reporter_user_id),''); attempts integer;
begin
  if reporter is null then
    raise exception 'Authentication required' using errcode='42501';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(reporter,42));
  insert into public.civic_work_report_rate_limits(user_id,window_started_at,attempt_count)
  values(reporter,now(),1)
  on conflict(user_id) do update
    set window_started_at=case when now()-civic_work_report_rate_limits.window_started_at>interval '10 minutes' then now() else civic_work_report_rate_limits.window_started_at end,
        attempt_count=case when now()-civic_work_report_rate_limits.window_started_at>interval '10 minutes' then 1 else civic_work_report_rate_limits.attempt_count+1 end
  returning attempt_count into attempts;
  if attempts>10 then
    raise exception 'REPORT_RATE_LIMIT' using errcode='P0001';
  end if;
  if report_reason not in ('spam','fraud','incorrect','abuse','other') then
    raise exception 'Choose a valid report reason' using errcode='22023';
  end if;
  if not exists (
    select 1 from public.directory_work_posts
    where id=target_work_id and moderation_status='approved'
  ) then
    raise exception 'Work post is not available' using errcode='P0002';
  end if;
  if exists (
    select 1 from public.directory_work_posts
    where id=target_work_id and owner_user_id=reporter
  ) then
    raise exception 'You cannot report your own work post' using errcode='42501';
  end if;
  insert into public.civic_work_reports(work_id,reporter_user_id,reason,details)
  values(target_work_id,reporter,report_reason,left(coalesce(report_details,''),1000))
  on conflict on constraint civic_work_reports_work_id_reporter_user_id_key do update
    set reason=excluded.reason,details=excluded.details,moderation_status='pending',created_at=now();
end;
$$;
revoke all on function public.civic_report_work_post(uuid,text,text,text) from public,anonymous,authenticated;

create or replace function public.civic_admin_work_queue()
returns table(
  work_id uuid, owner_user_id text, owner_email text, title text,
  description text, city text, neighbourhood text, created_at timestamptz
)
language plpgsql stable security definer set search_path=public,pg_temp as $$
begin
  if not public.is_directory_admin() then
    raise exception 'Moderator access required' using errcode='42501';
  end if;
  return query
  select w.id,w.owner_user_id,u.email,w.title,w.description,w.city,w.neighbourhood,w.created_at
  from public.directory_work_posts w
  left join neon_auth."user" u on u.id::text=w.owner_user_id
  where w.moderation_status='pending'
  order by w.created_at asc
  limit 500;
end;
$$;
revoke all on function public.civic_admin_work_queue() from public,anonymous;
grant execute on function public.civic_admin_work_queue() to authenticated;

create or replace function public.civic_admin_review_work_post(target_work_id uuid, decision text)
returns void
language plpgsql security definer set search_path=public,pg_temp as $$
begin
  if not public.is_directory_admin() then
    raise exception 'Moderator access required' using errcode='42501';
  end if;
  if decision not in ('approved','rejected','suspended') then
    raise exception 'Invalid moderation decision' using errcode='22023';
  end if;
  update public.directory_work_posts
  set moderation_status=decision
  where id=target_work_id and moderation_status in ('pending','approved','suspended');
  if not found then raise exception 'Work post not found' using errcode='P0002'; end if;
  insert into public.civic_admin_audit_log(admin_user_id,action,metadata)
  values(auth.user_id(),'review_work_post',jsonb_build_object('work_id',target_work_id,'decision',decision));
end;
$$;
revoke all on function public.civic_admin_review_work_post(uuid,text) from public,anonymous;
grant execute on function public.civic_admin_review_work_post(uuid,text) to authenticated;

create or replace function public.civic_admin_work_reports()
returns table(
  report_id uuid, work_id uuid, owner_user_id text, owner_email text, reporter_user_id text, reporter_email text,
  title text, reason text, details text, created_at timestamptz
)
language plpgsql stable security definer set search_path=public,pg_temp as $$
begin
  if not public.is_directory_admin() then
    raise exception 'Moderator access required' using errcode='42501';
  end if;
  return query
  select r.id,r.work_id,w.owner_user_id,u.email,r.reporter_user_id,ru.email,w.title,r.reason,r.details,r.created_at
  from public.civic_work_reports r
  join public.directory_work_posts w on w.id=r.work_id
  left join neon_auth."user" u on u.id::text=w.owner_user_id
  left join neon_auth."user" ru on ru.id::text=r.reporter_user_id
  where r.moderation_status='pending'
  order by r.created_at desc
  limit 500;
end;
$$;
revoke all on function public.civic_admin_work_reports() from public,anonymous;
grant execute on function public.civic_admin_work_reports() to authenticated;

create or replace function public.civic_admin_delete_reported_work(target_work_id uuid)
returns void
language plpgsql security definer set search_path=public,pg_temp as $$
begin
  if not public.is_directory_admin() then
    raise exception 'Moderator access required' using errcode='42501';
  end if;
  if not exists(
    select 1 from public.civic_work_reports
    where work_id=target_work_id and moderation_status='pending'
  ) then
    raise exception 'Work post has no open report' using errcode='P0002';
  end if;
  insert into public.civic_admin_audit_log(admin_user_id,action,metadata)
  values(auth.user_id(),'delete_reported_work_post',jsonb_build_object('work_id',target_work_id));
  delete from public.directory_work_posts where id=target_work_id;
  if not found then raise exception 'Work post not found' using errcode='P0002'; end if;
end;
$$;
revoke all on function public.civic_admin_delete_reported_work(uuid) from public,anonymous;
grant execute on function public.civic_admin_delete_reported_work(uuid) to authenticated;

notify pgrst, 'reload schema';


create or replace function public.civic_admin_review_work_report(target_report_id uuid, decision text)
returns void
language plpgsql security definer set search_path=public,pg_temp as $$
begin
  if not public.is_directory_admin() then
    raise exception 'Moderator access required' using errcode='42501';
  end if;
  if decision not in ('dismissed','actioned') then
    raise exception 'Invalid report decision' using errcode='22023';
  end if;
  update public.civic_work_reports
  set moderation_status=decision
  where id=target_report_id and moderation_status='pending';
  if not found then raise exception 'Open work report not found' using errcode='P0002'; end if;
  insert into public.civic_admin_audit_log(admin_user_id,action,report_id,metadata)
  values(auth.user_id(),'review_work_report',target_report_id,jsonb_build_object('decision',decision));
end;
$$;
revoke all on function public.civic_admin_review_work_report(uuid,text) from public,anonymous;
grant execute on function public.civic_admin_review_work_report(uuid,text) to authenticated;


create or replace function public.civic_admin_work_summary()
returns table(
  total_work_posts bigint,
  pending_work_posts bigint,
  approved_work_posts bigint,
  open_work_reports bigint,
  total_work_views bigint,
  total_work_applications bigint
)
language plpgsql stable security definer set search_path=public,pg_temp as $$
begin
  if not public.is_directory_admin() then
    raise exception 'Moderator access required' using errcode='42501';
  end if;
  return query
  select
    (select count(*) from public.directory_work_posts),
    (select count(*) from public.directory_work_posts where moderation_status='pending'),
    (select count(*) from public.directory_work_posts where moderation_status='approved'),
    (select count(*) from public.civic_work_reports where moderation_status='pending'),
    (select count(*) from public.civic_work_post_events where event_type='view'),
    (select count(*) from public.directory_work_applications);
end;
$$;
revoke all on function public.civic_admin_work_summary() from public,anonymous;
grant execute on function public.civic_admin_work_summary() to authenticated;
