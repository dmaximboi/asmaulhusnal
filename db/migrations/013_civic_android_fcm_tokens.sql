-- Civic native Android FCM registrations and independent delivery state.
-- Apply after migration 011. Existing Web Push delivery remains independent.
create table if not exists public.civic_fcm_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  token text not null unique,
  platform text not null default 'android' check (platform='android'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists civic_fcm_tokens_user_idx on public.civic_fcm_tokens(user_id);
alter table public.civic_fcm_tokens enable row level security;
revoke all on public.civic_fcm_tokens from public,anonymous,authenticated;

alter table public.civic_push_queue add column if not exists fcm_delivered_at timestamptz;
alter table public.civic_push_queue add column if not exists fcm_locked_at timestamptz;
alter table public.civic_push_queue add column if not exists fcm_attempts integer not null default 0;
alter table public.civic_push_queue add column if not exists fcm_last_error text;

create or replace function public.civic_claim_fcm_push_queue(batch_size integer default 100)
returns table(queue_id bigint,recipient_user_id text,payload jsonb,token text)
language sql security definer set search_path=public,pg_temp as $$
  with candidates as (
    select q.id
    from public.civic_push_queue q
    where q.fcm_delivered_at is null and q.fcm_attempts<5
      and (q.fcm_locked_at is null or q.fcm_locked_at < now()-interval '5 minutes')
      and exists(select 1 from public.civic_fcm_tokens t where t.user_id=q.recipient_user_id)
    order by q.created_at
    limit least(greatest(coalesce(batch_size,100),1),100)
    for update of q skip locked
  ), claimed as (
    update public.civic_push_queue q set fcm_locked_at=now()
    from candidates c where q.id=c.id
    returning q.id,q.recipient_user_id,q.payload
  )
  select c.id,c.recipient_user_id,c.payload,t.token
  from claimed c join public.civic_fcm_tokens t on t.user_id=c.recipient_user_id;
$$;
revoke all on function public.civic_claim_fcm_push_queue(integer) from public,anonymous,authenticated;

-- Queue approved nearby listings for either browser subscribers or native Android devices.
create or replace function public.civic_queue_nearby_push(
  listing_kind text, listing_id uuid, owner_id text, listing_lat double precision,
  listing_lon double precision, listing_title text, listing_city text
) returns void language plpgsql security definer set search_path=public,pg_temp as $$
begin
  if listing_lat is null or listing_lon is null
     or listing_lat not between -90 and 90 or listing_lon not between -180 and 180 then
    return;
  end if;
  insert into public.civic_push_queue(recipient_user_id,source_type,source_id,payload)
  select p.user_id,listing_kind,listing_id,
    jsonb_build_object(
      'title',case when listing_kind='work' then 'Nearby work opportunity' else 'Nearby service listing' end,
      'body',left(coalesce(listing_title,'A new Civic listing')||' · '||coalesce(listing_city,''),180),
      'url','/civic',
      'tag','civic-'||listing_kind||'-'||listing_id::text
    )
  from public.directory_profiles p
  join public.directory_private_locations loc on loc.profile_id=p.id
  left join public.civic_push_preferences pref on pref.user_id=p.user_id
  where p.user_id is not null and p.user_id<>owner_id
    and p.moderation_status='approved' and p.is_active=true
    and (case when listing_kind='work'
      then coalesce(pref.work_posts_enabled,true)
      else coalesce(pref.service_listings_enabled,true) end)
    and (exists(select 1 from public.civic_push_subscriptions sub where sub.user_id=p.user_id)
      or exists(select 1 from public.civic_fcm_tokens tok where tok.user_id=p.user_id))
    and (6371 * 2 * asin(sqrt(
      power(sin(radians(round(listing_lat::numeric,2)::double precision-loc.latitude)/2),2) +
      cos(radians(loc.latitude))*cos(radians(round(listing_lat::numeric,2)::double precision))*
      power(sin(radians(round(listing_lon::numeric,2)::double precision-loc.longitude)/2),2)
    ))) <= 10
  on conflict(recipient_user_id,source_type,source_id) do nothing;
end;
$$;
revoke all on function public.civic_queue_nearby_push(text,uuid,text,double precision,double precision,text,text)
  from public,anonymous,authenticated;

notify pgrst,'reload schema';
