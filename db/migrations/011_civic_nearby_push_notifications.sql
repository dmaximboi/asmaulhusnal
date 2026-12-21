-- Civic nearby Web Push notifications.
-- Defaults: 10 km; work posts and service listings enabled.
-- Apply manually to the Civic Neon database after reviewing the migration.

-- Civic work posts are provisioned lazily by the API; create the table before
-- installing the notification trigger so a fresh production database migrates cleanly.
create table if not exists public.directory_work_posts (
  id uuid primary key default gen_random_uuid(),
  owner_user_id text not null,
  title text not null,
  description text not null,
  city text not null,
  neighbourhood text,
  map_latitude double precision,
  map_longitude double precision,
  moderation_status text not null default 'approved',
  created_at timestamptz not null default now()
);

create table if not exists public.civic_push_preferences (
  user_id text primary key,
  radius_km numeric(4,1) not null default 10.0 check (radius_km = 10.0),
  work_posts_enabled boolean not null default true,
  service_listings_enabled boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.civic_push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  endpoint text not null unique check (endpoint like 'https://%'),
  subscription jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists civic_push_subscriptions_user_idx
  on public.civic_push_subscriptions(user_id);

create table if not exists public.civic_push_queue (
  id bigserial primary key,
  recipient_user_id text not null,
  source_type text not null check (source_type in ('work','service')),
  source_id uuid not null,
  payload jsonb not null,
  created_at timestamptz not null default now(),
  delivered_at timestamptz,
  locked_at timestamptz,
  attempts integer not null default 0,
  last_error text,
  unique(recipient_user_id,source_type,source_id)
);
create index if not exists civic_push_queue_pending_idx
  on public.civic_push_queue(created_at) where delivered_at is null;

alter table public.civic_push_queue add column if not exists locked_at timestamptz;

create or replace function public.civic_claim_push_queue(batch_size integer default 100)
returns table(queue_id bigint,recipient_user_id text,payload jsonb,subscription_id uuid,subscription jsonb)
language sql security definer set search_path=public,pg_temp as $$
  with candidates as (
    select q.id
    from public.civic_push_queue q
    where q.delivered_at is null and q.attempts<5
      and (q.locked_at is null or q.locked_at < now()-interval '5 minutes')
      and exists(select 1 from public.civic_push_subscriptions s where s.user_id=q.recipient_user_id)
    order by q.created_at
    limit least(greatest(coalesce(batch_size,100),1),100)
    for update of q skip locked
  ), claimed as (
    update public.civic_push_queue q set locked_at=now()
    from candidates c where q.id=c.id
    returning q.id,q.recipient_user_id,q.payload
  )
  select c.id,c.recipient_user_id,c.payload,s.id,s.subscription
  from claimed c join public.civic_push_subscriptions s on s.user_id=c.recipient_user_id;
$$;revoke all on function public.civic_claim_push_queue(integer) from public,anonymous,authenticated;

alter table public.civic_push_preferences enable row level security;
alter table public.civic_push_subscriptions enable row level security;
alter table public.civic_push_queue enable row level security;
revoke all on public.civic_push_preferences,public.civic_push_subscriptions,public.civic_push_queue
  from public,anonymous,authenticated;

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
  join public.civic_push_subscriptions sub on sub.user_id=p.user_id
  left join public.civic_push_preferences pref on pref.user_id=p.user_id
  where p.user_id is not null and p.user_id<>owner_id
    and p.moderation_status='approved' and p.is_active=true
    and (case when listing_kind='work'
      then coalesce(pref.work_posts_enabled,true)
      else coalesce(pref.service_listings_enabled,true) end)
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

create or replace function public.civic_queue_work_post_push()
returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
begin
  if new.moderation_status='approved' then
    perform public.civic_queue_nearby_push(
      'work',new.id,new.owner_user_id,new.map_latitude,new.map_longitude,new.title,new.city
    );
  end if;
  return new;
end;
$$;
drop trigger if exists civic_work_nearby_push on public.directory_work_posts;
create trigger civic_work_nearby_push after insert on public.directory_work_posts
for each row execute function public.civic_queue_work_post_push();

create or replace function public.civic_queue_service_push()
returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
declare owner_id text; lat double precision; lon double precision; title text; city_name text;
begin
  select p.user_id,loc.latitude,loc.longitude,p.display_name,p.city
    into owner_id,lat,lon,title,city_name
  from public.directory_profiles p
  join public.directory_private_locations loc on loc.profile_id=p.id
  where p.id=new.profile_id
    and p.moderation_status='approved' and p.is_active=true
    and new.moderation_status='approved' and new.is_active=true;
  if owner_id is not null then
    perform public.civic_queue_nearby_push(
      'service',new.id,owner_id,lat,lon,
      coalesce(new.title,title,'New service'),city_name
    );
  end if;
  return new;
end;
$$;
drop trigger if exists civic_service_nearby_push on public.directory_services;
create trigger civic_service_nearby_push after insert or update of moderation_status,is_active on public.directory_services
for each row execute function public.civic_queue_service_push();

notify pgrst,'reload schema';

-- Queue posts/services that become public after moderator approval.
create or replace function public.civic_queue_approved_work_push()
returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
begin
  if old.moderation_status is distinct from 'approved' and new.moderation_status='approved' then
    perform public.civic_queue_nearby_push(
      'work',new.id,new.owner_user_id,new.map_latitude,new.map_longitude,new.title,new.city
    );
  end if;
  return new;
end;
$$;
drop trigger if exists civic_work_approved_nearby_push on public.directory_work_posts;
create trigger civic_work_approved_nearby_push after update of moderation_status on public.directory_work_posts
for each row execute function public.civic_queue_approved_work_push();

create or replace function public.civic_queue_approved_profile_services_push()
returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
declare service_row record; lat double precision; lon double precision;
begin
  if (old.moderation_status is distinct from 'approved' or old.is_active is distinct from true)
     and new.moderation_status='approved' and new.is_active=true then
    select loc.latitude,loc.longitude into lat,lon from public.directory_private_locations loc where loc.profile_id=new.id;
    for service_row in select id,title from public.directory_services where profile_id=new.id and moderation_status='approved' and is_active=true loop
      perform public.civic_queue_nearby_push(
        'service',service_row.id,new.user_id,lat,lon,
        coalesce(service_row.title,new.display_name),new.city
      );
    end loop;
  end if;
  return new;
end;
$$;
drop trigger if exists civic_profile_approved_services_nearby_push on public.directory_profiles;
create trigger civic_profile_approved_services_nearby_push after update of moderation_status,is_active
on public.directory_profiles for each row execute function public.civic_queue_approved_profile_services_push();
