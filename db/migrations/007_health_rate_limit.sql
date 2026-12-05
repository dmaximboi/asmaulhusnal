-- Shared, privacy-preserving rate limit for the public health endpoint.
-- Only a keyed hash of the client IP is stored; no raw IP address is persisted.
create table if not exists public.asma_health_rate_limits (
  key_hash text primary key check (key_hash ~ '^[a-f0-9]{64}$'),
  window_started_at timestamptz not null,
  hit_count integer not null check (hit_count > 0)
);

create index if not exists asma_health_rate_limits_window_idx
  on public.asma_health_rate_limits (window_started_at);

revoke all on public.asma_health_rate_limits from public, anonymous, authenticated;

create or replace function public.asma_consume_health_quota(client_key_hash text)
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
    raise exception 'Invalid health rate-limit key' using errcode = '22023';
  end if;

  delete from public.asma_health_rate_limits
  where window_started_at < v_now - interval '1 day';

  insert into public.asma_health_rate_limits (key_hash, window_started_at, hit_count)
  values (client_key_hash, v_now, 1)
  on conflict (key_hash) do update
  set window_started_at = case
        when public.asma_health_rate_limits.window_started_at <= v_now - interval '1 minute'
          then v_now
        else public.asma_health_rate_limits.window_started_at
      end,
      hit_count = case
        when public.asma_health_rate_limits.window_started_at <= v_now - interval '1 minute'
          then 1
        else public.asma_health_rate_limits.hit_count + 1
      end
  returning hit_count into v_hits;

  return v_hits <= 30;
end;
$$;

revoke all on function public.asma_consume_health_quota(text)
  from public, anonymous, authenticated;
