-- Shared server-side quotas for Civic profile photo uploads.
-- The API passes salted hashes only; raw user IDs and client IPs are never stored.
create table if not exists public.civic_upload_rate_limits (
  scope text not null check (scope in ('user', 'ip')),
  key_hash text not null check (key_hash ~ '^[a-f0-9]{64}$'),
  window_started_at timestamptz not null,
  hit_count integer not null check (hit_count > 0),
  primary key (scope, key_hash)
);

create index if not exists civic_upload_rate_limits_window_idx
  on public.civic_upload_rate_limits (window_started_at);

revoke all on public.civic_upload_rate_limits from public, anonymous, authenticated;

create or replace function public.civic_consume_upload_quota(
  user_key_hash text,
  ip_key_hash text
)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  current_time timestamptz := clock_timestamp();
  user_hits integer;
  ip_hits integer;
begin
  if user_key_hash is null or ip_key_hash is null\n     or user_key_hash !~ '^[a-f0-9]{64}    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if reason not in ('spam', 'fraud', 'incorrect', 'abuse', 'other') then
    raise exception 'Choose a valid report reason' using errcode = '22023';
  end if;
  if not exists (
    select 1 from public.directory_profiles p
    where p.id = target_profile_id
      and p.moderation_status = 'approved'
      and p.is_active = true
  ) then
    raise exception 'That listing cannot be reported' using errcode = 'P0002';
  end if;
  if target_service_id is not null and not exists (
    select 1 from public.directory_services s
    where s.id = target_service_id
      and s.profile_id = target_profile_id
      and s.moderation_status = 'approved'
      and s.is_active = true
  ) then
    raise exception 'That service is not an active, approved service on this listing' using errcode = '22023';
  end if;

  insert into public.directory_reports (
    profile_id, service_id, reporter_user_id, reason, details
  ) values (
    target_profile_id,
    target_service_id,
    current_user_id,
    reason,
    left(coalesce(details, ''), 1000)
  )
  returning id into report_id;

  return report_id;
end;
$$;

revoke all on function public.directory_report_listing(uuid, text, text, uuid)
  from public, anonymous;
grant execute on function public.directory_report_listing(uuid, text, text, uuid)
  to authenticated;
 or ip_key_hash !~ '^[a-f0-9]{64}
    raise exception 'Invalid rate-limit key' using errcode = '22023';
  end if;

  delete from public.civic_upload_rate_limits
  where window_started_at < current_time - interval '1 day';

  insert into public.civic_upload_rate_limits (scope, key_hash, window_started_at, hit_count)
  values ('user', user_key_hash, current_time, 1)
  on conflict (scope, key_hash) do update
  set window_started_at = case
        when public.civic_upload_rate_limits.window_started_at <= current_time - interval '10 minutes'
          then current_time
        else public.civic_upload_rate_limits.window_started_at
      end,
      hit_count = case
        when public.civic_upload_rate_limits.window_started_at <= current_time - interval '10 minutes'
          then 1
        else public.civic_upload_rate_limits.hit_count + 1
      end
  returning hit_count into user_hits;

  insert into public.civic_upload_rate_limits (scope, key_hash, window_started_at, hit_count)
  values ('ip', ip_key_hash, current_time, 1)
  on conflict (scope, key_hash) do update
  set window_started_at = case
        when public.civic_upload_rate_limits.window_started_at <= current_time - interval '10 minutes'
          then current_time
        else public.civic_upload_rate_limits.window_started_at
      end,
      hit_count = case
        when public.civic_upload_rate_limits.window_started_at <= current_time - interval '10 minutes'
          then 1
        else public.civic_upload_rate_limits.hit_count + 1
      end
  returning hit_count into ip_hits;

  return user_hits <= 8 and ip_hits <= 20;
end;
$$;

revoke all on function public.civic_consume_upload_quota(text, text)
  from public, anonymous, authenticated;

-- Reports must go through the owner-checked SECURITY DEFINER RPC. Direct table
-- inserts bypass the listing/service relationship checks and are not needed by
-- the client, which already calls directory_report_listing().
revoke insert on public.directory_reports from authenticated;

create or replace function public.directory_report_listing(
  target_profile_id uuid,
  reason text,
  details text default '',
  target_service_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  current_user_id text := auth.user_id();
  report_id uuid;
begin
  if current_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if reason not in ('spam', 'fraud', 'incorrect', 'abuse', 'other') then
    raise exception 'Choose a valid report reason' using errcode = '22023';
  end if;
  if not exists (
    select 1 from public.directory_profiles p
    where p.id = target_profile_id
      and p.moderation_status = 'approved'
      and p.is_active = true
  ) then
    raise exception 'That listing cannot be reported' using errcode = 'P0002';
  end if;
  if target_service_id is not null and not exists (
    select 1 from public.directory_services s
    where s.id = target_service_id
      and s.profile_id = target_profile_id
      and s.moderation_status = 'approved'
      and s.is_active = true
  ) then
    raise exception 'That service is not an active, approved service on this listing' using errcode = '22023';
  end if;

  insert into public.directory_reports (
    profile_id, service_id, reporter_user_id, reason, details
  ) values (
    target_profile_id,
    target_service_id,
    current_user_id,
    reason,
    left(coalesce(details, ''), 1000)
  )
  returning id into report_id;

  return report_id;
end;
$$;

revoke all on function public.directory_report_listing(uuid, text, text, uuid)
  from public, anonymous;
grant execute on function public.directory_report_listing(uuid, text, text, uuid)
  to authenticated;
 then
    raise exception 'Invalid rate-limit key' using errcode = '22023';
  end if;

  delete from public.civic_upload_rate_limits
  where window_started_at < current_time - interval '1 day';

  insert into public.civic_upload_rate_limits (scope, key_hash, window_started_at, hit_count)
  values ('user', user_key_hash, current_time, 1)
  on conflict (scope, key_hash) do update
  set window_started_at = case
        when public.civic_upload_rate_limits.window_started_at <= current_time - interval '10 minutes'
          then current_time
        else public.civic_upload_rate_limits.window_started_at
      end,
      hit_count = case
        when public.civic_upload_rate_limits.window_started_at <= current_time - interval '10 minutes'
          then 1
        else public.civic_upload_rate_limits.hit_count + 1
      end
  returning hit_count into user_hits;

  insert into public.civic_upload_rate_limits (scope, key_hash, window_started_at, hit_count)
  values ('ip', ip_key_hash, current_time, 1)
  on conflict (scope, key_hash) do update
  set window_started_at = case
        when public.civic_upload_rate_limits.window_started_at <= current_time - interval '10 minutes'
          then current_time
        else public.civic_upload_rate_limits.window_started_at
      end,
      hit_count = case
        when public.civic_upload_rate_limits.window_started_at <= current_time - interval '10 minutes'
          then 1
        else public.civic_upload_rate_limits.hit_count + 1
      end
  returning hit_count into ip_hits;

  return user_hits <= 8 and ip_hits <= 20;
end;
$$;

revoke all on function public.civic_consume_upload_quota(text, text)
  from public, anonymous, authenticated;

-- Reports must go through the owner-checked SECURITY DEFINER RPC. Direct table
-- inserts bypass the listing/service relationship checks and are not needed by
-- the client, which already calls directory_report_listing().
revoke insert on public.directory_reports from authenticated;

create or replace function public.directory_report_listing(
  target_profile_id uuid,
  reason text,
  details text default '',
  target_service_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  current_user_id text := auth.user_id();
  report_id uuid;
begin
  if current_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if reason not in ('spam', 'fraud', 'incorrect', 'abuse', 'other') then
    raise exception 'Choose a valid report reason' using errcode = '22023';
  end if;
  if not exists (
    select 1 from public.directory_profiles p
    where p.id = target_profile_id
      and p.moderation_status = 'approved'
      and p.is_active = true
  ) then
    raise exception 'That listing cannot be reported' using errcode = 'P0002';
  end if;
  if target_service_id is not null and not exists (
    select 1 from public.directory_services s
    where s.id = target_service_id
      and s.profile_id = target_profile_id
      and s.moderation_status = 'approved'
      and s.is_active = true
  ) then
    raise exception 'That service is not an active, approved service on this listing' using errcode = '22023';
  end if;

  insert into public.directory_reports (
    profile_id, service_id, reporter_user_id, reason, details
  ) values (
    target_profile_id,
    target_service_id,
    current_user_id,
    reason,
    left(coalesce(details, ''), 1000)
  )
  returning id into report_id;

  return report_id;
end;
$$;

revoke all on function public.directory_report_listing(uuid, text, text, uuid)
  from public, anonymous;
grant execute on function public.directory_report_listing(uuid, text, text, uuid)
  to authenticated;
 or ip_key_hash !~ '^[a-f0-9]{64}    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if reason not in ('spam', 'fraud', 'incorrect', 'abuse', 'other') then
    raise exception 'Choose a valid report reason' using errcode = '22023';
  end if;
  if not exists (
    select 1 from public.directory_profiles p
    where p.id = target_profile_id
      and p.moderation_status = 'approved'
      and p.is_active = true
  ) then
    raise exception 'That listing cannot be reported' using errcode = 'P0002';
  end if;
  if target_service_id is not null and not exists (
    select 1 from public.directory_services s
    where s.id = target_service_id
      and s.profile_id = target_profile_id
      and s.moderation_status = 'approved'
      and s.is_active = true
  ) then
    raise exception 'That service is not an active, approved service on this listing' using errcode = '22023';
  end if;

  insert into public.directory_reports (
    profile_id, service_id, reporter_user_id, reason, details
  ) values (
    target_profile_id,
    target_service_id,
    current_user_id,
    reason,
    left(coalesce(details, ''), 1000)
  )
  returning id into report_id;

  return report_id;
end;
$$;

revoke all on function public.directory_report_listing(uuid, text, text, uuid)
  from public, anonymous;
grant execute on function public.directory_report_listing(uuid, text, text, uuid)
  to authenticated;
 or ip_key_hash !~ '^[a-f0-9]{64}
    raise exception 'Invalid rate-limit key' using errcode = '22023';
  end if;

  delete from public.civic_upload_rate_limits
  where window_started_at < current_time - interval '1 day';

  insert into public.civic_upload_rate_limits (scope, key_hash, window_started_at, hit_count)
  values ('user', user_key_hash, current_time, 1)
  on conflict (scope, key_hash) do update
  set window_started_at = case
        when public.civic_upload_rate_limits.window_started_at <= current_time - interval '10 minutes'
          then current_time
        else public.civic_upload_rate_limits.window_started_at
      end,
      hit_count = case
        when public.civic_upload_rate_limits.window_started_at <= current_time - interval '10 minutes'
          then 1
        else public.civic_upload_rate_limits.hit_count + 1
      end
  returning hit_count into user_hits;

  insert into public.civic_upload_rate_limits (scope, key_hash, window_started_at, hit_count)
  values ('ip', ip_key_hash, current_time, 1)
  on conflict (scope, key_hash) do update
  set window_started_at = case
        when public.civic_upload_rate_limits.window_started_at <= current_time - interval '10 minutes'
          then current_time
        else public.civic_upload_rate_limits.window_started_at
      end,
      hit_count = case
        when public.civic_upload_rate_limits.window_started_at <= current_time - interval '10 minutes'
          then 1
        else public.civic_upload_rate_limits.hit_count + 1
      end
  returning hit_count into ip_hits;

  return user_hits <= 8 and ip_hits <= 20;
end;
$$;

revoke all on function public.civic_consume_upload_quota(text, text)
  from public, anonymous, authenticated;

-- Reports must go through the owner-checked SECURITY DEFINER RPC. Direct table
-- inserts bypass the listing/service relationship checks and are not needed by
-- the client, which already calls directory_report_listing().
revoke insert on public.directory_reports from authenticated;

create or replace function public.directory_report_listing(
  target_profile_id uuid,
  reason text,
  details text default '',
  target_service_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  current_user_id text := auth.user_id();
  report_id uuid;
begin
  if current_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if reason not in ('spam', 'fraud', 'incorrect', 'abuse', 'other') then
    raise exception 'Choose a valid report reason' using errcode = '22023';
  end if;
  if not exists (
    select 1 from public.directory_profiles p
    where p.id = target_profile_id
      and p.moderation_status = 'approved'
      and p.is_active = true
  ) then
    raise exception 'That listing cannot be reported' using errcode = 'P0002';
  end if;
  if target_service_id is not null and not exists (
    select 1 from public.directory_services s
    where s.id = target_service_id
      and s.profile_id = target_profile_id
      and s.moderation_status = 'approved'
      and s.is_active = true
  ) then
    raise exception 'That service is not an active, approved service on this listing' using errcode = '22023';
  end if;

  insert into public.directory_reports (
    profile_id, service_id, reporter_user_id, reason, details
  ) values (
    target_profile_id,
    target_service_id,
    current_user_id,
    reason,
    left(coalesce(details, ''), 1000)
  )
  returning id into report_id;

  return report_id;
end;
$$;

revoke all on function public.directory_report_listing(uuid, text, text, uuid)
  from public, anonymous;
grant execute on function public.directory_report_listing(uuid, text, text, uuid)
  to authenticated;
 then
    raise exception 'Invalid rate-limit key' using errcode = '22023';
  end if;

  delete from public.civic_upload_rate_limits
  where window_started_at < current_time - interval '1 day';

  insert into public.civic_upload_rate_limits (scope, key_hash, window_started_at, hit_count)
  values ('user', user_key_hash, current_time, 1)
  on conflict (scope, key_hash) do update
  set window_started_at = case
        when public.civic_upload_rate_limits.window_started_at <= current_time - interval '10 minutes'
          then current_time
        else public.civic_upload_rate_limits.window_started_at
      end,
      hit_count = case
        when public.civic_upload_rate_limits.window_started_at <= current_time - interval '10 minutes'
          then 1
        else public.civic_upload_rate_limits.hit_count + 1
      end
  returning hit_count into user_hits;

  insert into public.civic_upload_rate_limits (scope, key_hash, window_started_at, hit_count)
  values ('ip', ip_key_hash, current_time, 1)
  on conflict (scope, key_hash) do update
  set window_started_at = case
        when public.civic_upload_rate_limits.window_started_at <= current_time - interval '10 minutes'
          then current_time
        else public.civic_upload_rate_limits.window_started_at
      end,
      hit_count = case
        when public.civic_upload_rate_limits.window_started_at <= current_time - interval '10 minutes'
          then 1
        else public.civic_upload_rate_limits.hit_count + 1
      end
  returning hit_count into ip_hits;

  return user_hits <= 8 and ip_hits <= 20;
end;
$$;

revoke all on function public.civic_consume_upload_quota(text, text)
  from public, anonymous, authenticated;

-- Reports must go through the owner-checked SECURITY DEFINER RPC. Direct table
-- inserts bypass the listing/service relationship checks and are not needed by
-- the client, which already calls directory_report_listing().
revoke insert on public.directory_reports from authenticated;

create or replace function public.directory_report_listing(
  target_profile_id uuid,
  reason text,
  details text default '',
  target_service_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  current_user_id text := auth.user_id();
  report_id uuid;
begin
  if current_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if reason not in ('spam', 'fraud', 'incorrect', 'abuse', 'other') then
    raise exception 'Choose a valid report reason' using errcode = '22023';
  end if;
  if not exists (
    select 1 from public.directory_profiles p
    where p.id = target_profile_id
      and p.moderation_status = 'approved'
      and p.is_active = true
  ) then
    raise exception 'That listing cannot be reported' using errcode = 'P0002';
  end if;
  if target_service_id is not null and not exists (
    select 1 from public.directory_services s
    where s.id = target_service_id
      and s.profile_id = target_profile_id
      and s.moderation_status = 'approved'
      and s.is_active = true
  ) then
    raise exception 'That service is not an active, approved service on this listing' using errcode = '22023';
  end if;

  insert into public.directory_reports (
    profile_id, service_id, reporter_user_id, reason, details
  ) values (
    target_profile_id,
    target_service_id,
    current_user_id,
    reason,
    left(coalesce(details, ''), 1000)
  )
  returning id into report_id;

  return report_id;
end;
$$;

revoke all on function public.directory_report_listing(uuid, text, text, uuid)
  from public, anonymous;
grant execute on function public.directory_report_listing(uuid, text, text, uuid)
  to authenticated;
 then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if reason not in ('spam', 'fraud', 'incorrect', 'abuse', 'other') then
    raise exception 'Choose a valid report reason' using errcode = '22023';
  end if;
  if not exists (
    select 1 from public.directory_profiles p
    where p.id = target_profile_id
      and p.moderation_status = 'approved'
      and p.is_active = true
  ) then
    raise exception 'That listing cannot be reported' using errcode = 'P0002';
  end if;
  if target_service_id is not null and not exists (
    select 1 from public.directory_services s
    where s.id = target_service_id
      and s.profile_id = target_profile_id
      and s.moderation_status = 'approved'
      and s.is_active = true
  ) then
    raise exception 'That service is not an active, approved service on this listing' using errcode = '22023';
  end if;

  insert into public.directory_reports (
    profile_id, service_id, reporter_user_id, reason, details
  ) values (
    target_profile_id,
    target_service_id,
    current_user_id,
    reason,
    left(coalesce(details, ''), 1000)
  )
  returning id into report_id;

  return report_id;
end;
$$;

revoke all on function public.directory_report_listing(uuid, text, text, uuid)
  from public, anonymous;
grant execute on function public.directory_report_listing(uuid, text, text, uuid)
  to authenticated;
 or ip_key_hash !~ '^[a-f0-9]{64}
    raise exception 'Invalid rate-limit key' using errcode = '22023';
  end if;

  delete from public.civic_upload_rate_limits
  where window_started_at < current_time - interval '1 day';

  insert into public.civic_upload_rate_limits (scope, key_hash, window_started_at, hit_count)
  values ('user', user_key_hash, current_time, 1)
  on conflict (scope, key_hash) do update
  set window_started_at = case
        when public.civic_upload_rate_limits.window_started_at <= current_time - interval '10 minutes'
          then current_time
        else public.civic_upload_rate_limits.window_started_at
      end,
      hit_count = case
        when public.civic_upload_rate_limits.window_started_at <= current_time - interval '10 minutes'
          then 1
        else public.civic_upload_rate_limits.hit_count + 1
      end
  returning hit_count into user_hits;

  insert into public.civic_upload_rate_limits (scope, key_hash, window_started_at, hit_count)
  values ('ip', ip_key_hash, current_time, 1)
  on conflict (scope, key_hash) do update
  set window_started_at = case
        when public.civic_upload_rate_limits.window_started_at <= current_time - interval '10 minutes'
          then current_time
        else public.civic_upload_rate_limits.window_started_at
      end,
      hit_count = case
        when public.civic_upload_rate_limits.window_started_at <= current_time - interval '10 minutes'
          then 1
        else public.civic_upload_rate_limits.hit_count + 1
      end
  returning hit_count into ip_hits;

  return user_hits <= 8 and ip_hits <= 20;
end;
$$;

revoke all on function public.civic_consume_upload_quota(text, text)
  from public, anonymous, authenticated;

-- Reports must go through the owner-checked SECURITY DEFINER RPC. Direct table
-- inserts bypass the listing/service relationship checks and are not needed by
-- the client, which already calls directory_report_listing().
revoke insert on public.directory_reports from authenticated;

create or replace function public.directory_report_listing(
  target_profile_id uuid,
  reason text,
  details text default '',
  target_service_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  current_user_id text := auth.user_id();
  report_id uuid;
begin
  if current_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if reason not in ('spam', 'fraud', 'incorrect', 'abuse', 'other') then
    raise exception 'Choose a valid report reason' using errcode = '22023';
  end if;
  if not exists (
    select 1 from public.directory_profiles p
    where p.id = target_profile_id
      and p.moderation_status = 'approved'
      and p.is_active = true
  ) then
    raise exception 'That listing cannot be reported' using errcode = 'P0002';
  end if;
  if target_service_id is not null and not exists (
    select 1 from public.directory_services s
    where s.id = target_service_id
      and s.profile_id = target_profile_id
      and s.moderation_status = 'approved'
      and s.is_active = true
  ) then
    raise exception 'That service is not an active, approved service on this listing' using errcode = '22023';
  end if;

  insert into public.directory_reports (
    profile_id, service_id, reporter_user_id, reason, details
  ) values (
    target_profile_id,
    target_service_id,
    current_user_id,
    reason,
    left(coalesce(details, ''), 1000)
  )
  returning id into report_id;

  return report_id;
end;
$$;

revoke all on function public.directory_report_listing(uuid, text, text, uuid)
  from public, anonymous;
grant execute on function public.directory_report_listing(uuid, text, text, uuid)
  to authenticated;
 then
    raise exception 'Invalid rate-limit key' using errcode = '22023';
  end if;

  delete from public.civic_upload_rate_limits
  where window_started_at < current_time - interval '1 day';

  insert into public.civic_upload_rate_limits (scope, key_hash, window_started_at, hit_count)
  values ('user', user_key_hash, current_time, 1)
  on conflict (scope, key_hash) do update
  set window_started_at = case
        when public.civic_upload_rate_limits.window_started_at <= current_time - interval '10 minutes'
          then current_time
        else public.civic_upload_rate_limits.window_started_at
      end,
      hit_count = case
        when public.civic_upload_rate_limits.window_started_at <= current_time - interval '10 minutes'
          then 1
        else public.civic_upload_rate_limits.hit_count + 1
      end
  returning hit_count into user_hits;

  insert into public.civic_upload_rate_limits (scope, key_hash, window_started_at, hit_count)
  values ('ip', ip_key_hash, current_time, 1)
  on conflict (scope, key_hash) do update
  set window_started_at = case
        when public.civic_upload_rate_limits.window_started_at <= current_time - interval '10 minutes'
          then current_time
        else public.civic_upload_rate_limits.window_started_at
      end,
      hit_count = case
        when public.civic_upload_rate_limits.window_started_at <= current_time - interval '10 minutes'
          then 1
        else public.civic_upload_rate_limits.hit_count + 1
      end
  returning hit_count into ip_hits;

  return user_hits <= 8 and ip_hits <= 20;
end;
$$;

revoke all on function public.civic_consume_upload_quota(text, text)
  from public, anonymous, authenticated;

-- Reports must go through the owner-checked SECURITY DEFINER RPC. Direct table
-- inserts bypass the listing/service relationship checks and are not needed by
-- the client, which already calls directory_report_listing().
revoke insert on public.directory_reports from authenticated;

create or replace function public.directory_report_listing(
  target_profile_id uuid,
  reason text,
  details text default '',
  target_service_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  current_user_id text := auth.user_id();
  report_id uuid;
begin
  if current_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if reason not in ('spam', 'fraud', 'incorrect', 'abuse', 'other') then
    raise exception 'Choose a valid report reason' using errcode = '22023';
  end if;
  if not exists (
    select 1 from public.directory_profiles p
    where p.id = target_profile_id
      and p.moderation_status = 'approved'
      and p.is_active = true
  ) then
    raise exception 'That listing cannot be reported' using errcode = 'P0002';
  end if;
  if target_service_id is not null and not exists (
    select 1 from public.directory_services s
    where s.id = target_service_id
      and s.profile_id = target_profile_id
      and s.moderation_status = 'approved'
      and s.is_active = true
  ) then
    raise exception 'That service is not an active, approved service on this listing' using errcode = '22023';
  end if;

  insert into public.directory_reports (
    profile_id, service_id, reporter_user_id, reason, details
  ) values (
    target_profile_id,
    target_service_id,
    current_user_id,
    reason,
    left(coalesce(details, ''), 1000)
  )
  returning id into report_id;

  return report_id;
end;
$$;

revoke all on function public.directory_report_listing(uuid, text, text, uuid)
  from public, anonymous;
grant execute on function public.directory_report_listing(uuid, text, text, uuid)
  to authenticated;
