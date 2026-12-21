-- Civic work-post owner edit window, single active post, and richer private app diagnostics.
-- Apply to preview first; production only after preview verification.

alter table public.directory_work_posts
  add column if not exists updated_at timestamptz not null default now();

create index if not exists directory_work_posts_one_active_per_owner
  on public.directory_work_posts(owner_user_id)
  where moderation_status = 'approved';

create or replace function public.civic_create_work_post(
  target_user_id text,
  post_title text,
  post_description text,
  post_city text,
  post_neighbourhood text,
  post_lat double precision,
  post_lon double precision
) returns uuid
language plpgsql security definer set search_path=public,pg_temp as $$
declare new_id uuid; current_hits integer;
begin
  perform pg_advisory_xact_lock(hashtextextended(target_user_id, 19));
  if exists (
    select 1 from public.directory_work_posts
    where owner_user_id=target_user_id and moderation_status='approved'
  ) then
    raise exception 'ACTIVE_WORK_POST_EXISTS: one active work post is allowed per account' using errcode='P0001';
  end if;
  insert into public.civic_work_post_rate_limits(user_id,window_started_at,hit_count)
  values(target_user_id,now(),1)
  on conflict(user_id) do update set
    window_started_at=case when public.civic_work_post_rate_limits.window_started_at <= now()-interval '10 minutes' then now() else public.civic_work_post_rate_limits.window_started_at end,
    hit_count=case when public.civic_work_post_rate_limits.window_started_at <= now()-interval '10 minutes' then 1 else public.civic_work_post_rate_limits.hit_count+1 end
  returning hit_count into current_hits;
  if current_hits > 5 then raise exception 'WORK_RATE_LIMIT: too many work post attempts' using errcode='P0001'; end if;
  perform public.civic_assert_listing_quota(target_user_id);
  insert into public.directory_work_posts(owner_user_id,title,description,city,neighbourhood,map_latitude,map_longitude)
  values(target_user_id,left(trim(post_title),120),left(trim(post_description),800),left(trim(post_city),100),
    nullif(left(trim(coalesce(post_neighbourhood,'')),100),''),post_lat,post_lon)
  returning id into new_id;
  return new_id;
end;
$$;

create or replace function public.civic_update_work_post(
  target_work_id uuid,
  post_title text,
  post_description text,
  post_city text,
  post_neighbourhood text,
  post_lat double precision,
  post_lon double precision
) returns void
language plpgsql security definer set search_path=public,pg_temp as $$
declare current_user_id text := auth.user_id();
begin
  if current_user_id is null then raise exception 'Authentication required' using errcode='42501'; end if;
  if char_length(btrim(coalesce(post_title,''))) < 3
     or char_length(btrim(coalesce(post_description,''))) < 8
     or char_length(btrim(coalesce(post_city,''))) < 2 then
    raise exception 'A title, description and location are required' using errcode='22023';
  end if;
  update public.directory_work_posts
  set title=left(btrim(post_title),120),
      description=left(btrim(post_description),800),
      city=left(btrim(post_city),100),
      neighbourhood=nullif(left(btrim(coalesce(post_neighbourhood,'')),100),''),
      map_latitude=post_lat,
      map_longitude=post_lon,
      updated_at=now()
  where id=target_work_id
    and owner_user_id=current_user_id
    and moderation_status='approved'
    and created_at > now() - interval '1 hour';
  if not found then
    raise exception 'WORK_EDIT_WINDOW_CLOSED: this work post can only be edited by its owner during the first hour' using errcode='42501';
  end if;
end;
$$;
revoke all on function public.civic_update_work_post(uuid,text,text,text,text,double precision,double precision) from public,anonymous;
grant execute on function public.civic_update_work_post(uuid,text,text,text,text,double precision,double precision) to authenticated;

alter table public.asma_app_reports
  add column if not exists device_info jsonb not null default '{}'::jsonb;

create or replace function public.asma_submit_app_report(
  client_key_hash text,
  report_kind text,
  report_details text,
  report_app_build integer,
  report_app_name text,
  report_platform text,
  report_device_info jsonb default '{}'::jsonb
) returns uuid
language plpgsql security definer set search_path=public,pg_temp as $$
declare v_id uuid;
begin
  if report_kind not in ('bug','content') then raise exception 'Invalid report kind' using errcode='22023'; end if;
  if report_platform not in ('web','android','windows','unknown') then raise exception 'Invalid report platform' using errcode='22023'; end if;
  if report_details is null or char_length(btrim(report_details)) < 8 or char_length(report_details) > 2000 then
    raise exception 'Invalid report details' using errcode='22023';
  end if;
  if not public.asma_consume_app_report_quota(client_key_hash) then raise exception 'Report quota exceeded' using errcode='P0001'; end if;
  insert into public.asma_app_reports(reporter_key_hash,kind,details,app_build,app_name,platform,device_info)
  values(
    client_key_hash,report_kind,left(btrim(report_details),2000),report_app_build,
    nullif(left(btrim(coalesce(report_app_name,'')),32),''),report_platform,
    case when jsonb_typeof(report_device_info)='object' then report_device_info else '{}'::jsonb end
  ) returning id into v_id;
  return v_id;
end;
$$;
revoke all on function public.asma_submit_app_report(text,text,text,integer,text,text,jsonb) from public,anonymous,authenticated;

drop function if exists public.asma_moderation_app_reports();
create function public.asma_moderation_app_reports()
returns table(
  report_id uuid,kind text,details text,app_build integer,app_name text,
  platform text,device_info jsonb,created_at timestamptz
)
language plpgsql security definer set search_path=public,pg_temp as $$
begin
  if not public.is_directory_admin() then raise exception 'Moderator access required' using errcode='42501'; end if;
  return query
    select r.id,r.kind,r.details,r.app_build,r.app_name,r.platform,r.device_info,r.created_at
    from public.asma_app_reports r
    where r.moderation_status='pending'
    order by r.created_at desc
    limit 100;
end;
$$;
revoke all on function public.asma_moderation_app_reports() from public,anonymous;
grant execute on function public.asma_moderation_app_reports() to authenticated;

notify pgrst,'reload schema';
