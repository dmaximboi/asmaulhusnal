-- In-app bug reports from Settings, reviewed in the Civic workspace.
-- Submissions go through the Netlify app-report function (DATABASE_URL).
-- Moderators read and close rows through SECURITY DEFINER RPCs.

create table if not exists public.asma_app_report_quota (
  key_hash text primary key check (key_hash ~ '^[a-f0-9]{64}$'),
  window_started_at timestamptz not null,
  hit_count integer not null check (hit_count > 0)
);

revoke all on public.asma_app_report_quota from public, anonymous, authenticated;

create table if not exists public.asma_app_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_key_hash text not null check (reporter_key_hash ~ '^[a-f0-9]{64}$'),
  kind text not null check (kind in ('bug', 'content')),
  details text not null check (char_length(details) between 8 and 2000),
  app_build integer,
  app_name text,
  platform text not null check (platform in ('web', 'android', 'windows', 'unknown')),
  moderation_status text not null default 'pending'
    check (moderation_status in ('pending', 'reviewed', 'dismissed')),
  reviewed_by text,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists asma_app_reports_status_idx
  on public.asma_app_reports (moderation_status, created_at desc);

alter table public.asma_app_reports enable row level security;
revoke all on public.asma_app_reports from public, anonymous, authenticated;

create or replace function public.asma_consume_app_report_quota(client_key_hash text)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_now timestamptz := clock_timestamp();
  v_hits integer;
begin
  if client_key_hash is null or client_key_hash !~ '^[a-f0-9]{64}$' then
    raise exception 'Invalid app report rate-limit key' using errcode = '22023';
  end if;

  delete from public.asma_app_report_quota
  where window_started_at < v_now - interval '1 day';

  insert into public.asma_app_report_quota (key_hash, window_started_at, hit_count)
  values (client_key_hash, v_now, 1)
  on conflict (key_hash) do update
  set window_started_at = case
        when public.asma_app_report_quota.window_started_at <= v_now - interval '1 hour'
          then v_now
        else public.asma_app_report_quota.window_started_at
      end,
      hit_count = case
        when public.asma_app_report_quota.window_started_at <= v_now - interval '1 hour'
          then 1
        else public.asma_app_report_quota.hit_count + 1
      end
  returning hit_count into v_hits;

  return v_hits <= 8;
end;
$$;

revoke all on function public.asma_consume_app_report_quota(text)
  from public, anonymous, authenticated;

create or replace function public.asma_submit_app_report(
  client_key_hash text,
  report_kind text,
  report_details text,
  report_app_build integer,
  report_app_name text,
  report_platform text
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_id uuid;
begin
  if report_kind not in ('bug', 'content') then
    raise exception 'Invalid report kind' using errcode = '22023';
  end if;
  if report_platform not in ('web', 'android', 'windows', 'unknown') then
    raise exception 'Invalid report platform' using errcode = '22023';
  end if;
  if report_details is null or char_length(btrim(report_details)) < 8 or char_length(report_details) > 2000 then
    raise exception 'Invalid report details' using errcode = '22023';
  end if;
  if not public.asma_consume_app_report_quota(client_key_hash) then
    raise exception 'Report quota exceeded' using errcode = 'P0001';
  end if;

  insert into public.asma_app_reports (
    reporter_key_hash, kind, details, app_build, app_name, platform
  ) values (
    client_key_hash,
    report_kind,
    left(btrim(report_details), 2000),
    report_app_build,
    nullif(left(btrim(coalesce(report_app_name, '')), 32), ''),
    report_platform
  )
  returning id into v_id;

  return v_id;
end;
$$;

revoke all on function public.asma_submit_app_report(text, text, text, integer, text, text)
  from public, anonymous, authenticated;

create or replace function public.asma_moderation_app_reports()
returns table (
  report_id uuid,
  kind text,
  details text,
  app_build integer,
  app_name text,
  platform text,
  created_at timestamptz
)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.is_directory_admin() then
    raise exception 'Moderator access required' using errcode = '42501';
  end if;
  return query
  select r.id, r.kind, r.details, r.app_build, r.app_name, r.platform, r.created_at
  from public.asma_app_reports r
  where r.moderation_status = 'pending'
  order by r.created_at desc
  limit 100;
end;
$$;

revoke all on function public.asma_moderation_app_reports() from public, anonymous;
grant execute on function public.asma_moderation_app_reports() to authenticated;

create or replace function public.asma_review_app_report(
  target_report_id uuid,
  decision text
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.is_directory_admin() then
    raise exception 'Moderator access required' using errcode = '42501';
  end if;
  if decision not in ('reviewed', 'dismissed') then
    raise exception 'Decision must be reviewed or dismissed' using errcode = '22023';
  end if;

  update public.asma_app_reports
  set moderation_status = decision,
      reviewed_by = auth.user_id(),
      reviewed_at = now()
  where id = target_report_id
    and moderation_status = 'pending';

  if not found then
    raise exception 'App report not found' using errcode = 'P0002';
  end if;
end;
$$;

revoke all on function public.asma_review_app_report(uuid, text) from public, anonymous;
grant execute on function public.asma_review_app_report(uuid, text) to authenticated;
