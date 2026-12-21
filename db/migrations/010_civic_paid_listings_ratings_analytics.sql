-- Civic paid listing entitlement, combined quota, ratings, analytics and moderator actions.
-- Apply after migrations 001-009. Payment activation is performed only by a verified
-- provider webhook or trusted server-side reconciliation; clients cannot grant access.
-- Bachs events are signature-checked, timestamp-bounded, deduplicated and ordered.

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
create table if not exists public.directory_work_applications (
  work_id uuid not null references public.directory_work_posts(id) on delete cascade,
  applicant_user_id text not null,
  created_at timestamptz not null default now(),
  primary key(work_id,applicant_user_id)
);
alter table public.directory_work_posts enable row level security;
alter table public.directory_work_applications enable row level security;
revoke all on public.directory_work_posts,public.directory_work_applications from public,anonymous,authenticated;

create table if not exists public.civic_work_post_rate_limits (
  user_id text primary key,
  window_started_at timestamptz not null,
  hit_count integer not null check(hit_count > 0)
);
create table if not exists public.civic_admin_audit_log (
  id bigserial primary key,
  admin_user_id text not null,
  action text not null,
  profile_id uuid,
  report_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
revoke all on public.civic_work_post_rate_limits,public.civic_admin_audit_log from public,anonymous,authenticated;

create table if not exists public.civic_subscriptions (
  user_id text primary key,
  provider text not null,
  provider_customer_id text,
  provider_subscription_id text unique,
  status text not null check (status in ('active','past_due','cancelled','expired')),
  current_period_start timestamptz,
  current_period_end timestamptz,
  updated_at timestamptz not null default now()
);

alter table public.civic_subscriptions
  add column if not exists provider_customer_id text,
  add column if not exists product_id text,
  add column if not exists cancel_at_period_end boolean not null default false,
  add column if not exists event_created_at timestamptz;
alter table public.civic_subscriptions drop constraint if exists civic_subscriptions_status_check;
alter table public.civic_subscriptions add constraint civic_subscriptions_status_check
  check(status in ('active','trialing','past_due','unpaid','canceled','cancelled','expired','incomplete','paused'));

create table if not exists public.civic_bachs_webhook_events (
  event_id text primary key,
  event_type text not null,
  event_created_at timestamptz not null,
  received_at timestamptz not null default now()
);
revoke all on public.civic_bachs_webhook_events from public,anonymous,authenticated;

create table if not exists public.civic_profile_social_links (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.directory_profiles(id) on delete cascade,
  platform text not null check(platform in ('Facebook','Instagram','TikTok','YouTube','LinkedIn','X')),
  profile_url text not null check(profile_url ~ '^https://' and char_length(profile_url)<=400),
  created_at timestamptz not null default now(),
  unique(profile_id,platform)
);
alter table public.civic_profile_social_links enable row level security;
revoke all on public.civic_profile_social_links from public,anonymous,authenticated;

create table if not exists public.civic_listing_ratings (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.directory_profiles(id) on delete cascade,
  reviewer_user_id text not null,
  rating smallint not null check (rating between 1 and 5),
  comment text not null default '' check (char_length(comment) <= 500),
  created_at timestamptz not null default now(),
  unique(profile_id, reviewer_user_id)
);
create table if not exists public.civic_work_post_events (
  id bigserial primary key,
  work_id uuid not null references public.directory_work_posts(id) on delete cascade,
  actor_user_id text not null,
  event_type text not null check(event_type in ('view','apply')),
  event_day date not null default current_date,
  created_at timestamptz not null default now(),
  unique(work_id,actor_user_id,event_type,event_day)
);
alter table public.civic_work_post_events enable row level security;
revoke all on public.civic_work_post_events from public,anonymous,authenticated;

create table if not exists public.civic_listing_events (
  id bigserial primary key,
  profile_id uuid not null references public.directory_profiles(id) on delete cascade,
  service_id uuid references public.directory_services(id) on delete set null,
  event_type text not null check (event_type in ('view','contact','whatsapp','social','map')),
  event_day date not null default current_date,
  created_at timestamptz not null default now()
);
create index if not exists civic_listing_events_profile_day_idx on public.civic_listing_events(profile_id,event_day);
alter table public.civic_listing_events add column if not exists actor_user_id text;
create unique index if not exists civic_listing_events_actor_day_uidx
  on public.civic_listing_events(profile_id,actor_user_id,event_type,event_day)
  where actor_user_id is not null;

create index if not exists civic_listing_ratings_profile_idx on public.civic_listing_ratings(profile_id,created_at desc);

alter table public.civic_subscriptions enable row level security;
alter table public.civic_listing_ratings enable row level security;
alter table public.civic_listing_events enable row level security;
revoke all on public.civic_subscriptions, public.civic_listing_ratings, public.civic_listing_events from public, anonymous, authenticated;

create or replace function public.civic_user_has_paid_listing_access(target_user_id text)
returns boolean language sql stable security definer set search_path=public,pg_temp as $$
  select exists(select 1 from public.civic_subscriptions s
    where s.user_id=target_user_id and s.status in ('active','trialing','past_due')
      and s.current_period_end > now());
$$;
revoke all on function public.civic_user_has_paid_listing_access(text) from public,anonymous,authenticated;

create or replace function public.civic_assert_listing_quota(target_user_id text)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare used_count integer;
begin
  if target_user_id is null or length(target_user_id)=0 then
    raise exception 'Authentication required' using errcode='42501';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(target_user_id, 0));
  if public.civic_user_has_paid_listing_access(target_user_id) then return; end if;
  select
    (select count(*) from public.directory_services s join public.directory_profiles p on p.id=s.profile_id where p.user_id=target_user_id)
    + (select count(*) from public.directory_work_posts w where w.owner_user_id=target_user_id)
  into used_count;
  if used_count >= 2 then
    raise exception 'FREE_LISTING_LIMIT: two free listings used. Subscribe for $2/month to add more.' using errcode='P0001';
  end if;
end;
$$;
revoke all on function public.civic_assert_listing_quota(text) from public,anonymous,authenticated;

create or replace function public.civic_enforce_service_quota()
returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
declare owner_id text;
begin
  select p.user_id into owner_id from public.directory_profiles p where p.id=new.profile_id;
  perform public.civic_assert_listing_quota(owner_id);
  return new;
end;
$$;
drop trigger if exists civic_service_quota_guard on public.directory_services;
create trigger civic_service_quota_guard before insert on public.directory_services
for each row execute function public.civic_enforce_service_quota();

create or replace function public.civic_create_work_post(
  target_user_id text, post_title text, post_description text,
  post_city text, post_neighbourhood text, post_lat double precision, post_lon double precision
) returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare new_id uuid;
  current_hits integer;
begin
  perform pg_advisory_xact_lock(hashtextextended(target_user_id, 19));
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
revoke all on function public.civic_create_work_post(text,text,text,text,text,double precision,double precision) from public,anonymous,authenticated;

create or replace function public.civic_save_social_links(target_profile_id uuid, links_payload jsonb)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare owner_id text := auth.user_id(); item jsonb;
begin
  if owner_id is null then raise exception 'Authentication required' using errcode='42501'; end if;
  if jsonb_typeof(links_payload) is distinct from 'array' then
    raise exception 'Social links must be an array' using errcode='22023';
  end if;
  if jsonb_array_length(links_payload)>6 then
    raise exception 'A maximum of six social links is allowed' using errcode='22023';
  end if;
  if not exists(select 1 from public.directory_profiles where id=target_profile_id and user_id=owner_id) then
    raise exception 'Profile ownership required' using errcode='42501';
  end if;
  delete from public.civic_profile_social_links where profile_id=target_profile_id;
  for item in select value from jsonb_array_elements(links_payload) loop
    if item->>'platform' not in ('Facebook','Instagram','TikTok','YouTube','LinkedIn','X')
       or coalesce(item->>'url','') !~ '^https://'
       or char_length(item->>'url')>400 then
      raise exception 'Invalid social profile URL or platform' using errcode='22023';
    end if;
    insert into public.civic_profile_social_links(profile_id,platform,profile_url)
    values(target_profile_id,item->>'platform',item->>'url');
  end loop;
end;
$$;
revoke all on function public.civic_save_social_links(uuid,jsonb) from public,anonymous;
grant execute on function public.civic_save_social_links(uuid,jsonb) to authenticated;

create or replace function public.civic_my_social_links(target_profile_id uuid)
returns table(platform text,profile_url text)
language plpgsql stable security definer set search_path=public,pg_temp as $$
begin
  if not exists(select 1 from public.directory_profiles where id=target_profile_id and user_id=auth.user_id()) then
    raise exception 'Profile ownership required' using errcode='42501';
  end if;
  return query select l.platform,l.profile_url from public.civic_profile_social_links l
    where l.profile_id=target_profile_id order by l.platform;
end;
$$;
revoke all on function public.civic_my_social_links(uuid) from public,anonymous;
grant execute on function public.civic_my_social_links(uuid) to authenticated;

create or replace function public.civic_public_social_links(target_profile_ids uuid[])
returns table(profile_id uuid,platform text,profile_url text)
language sql stable security definer set search_path=public,pg_temp as $$
  select l.profile_id,l.platform,l.profile_url
  from public.civic_profile_social_links l
  join public.directory_profiles p on p.id=l.profile_id
  where l.profile_id=any(target_profile_ids)
    and p.moderation_status='approved' and p.is_active=true
  order by l.platform;
$$;
revoke all on function public.civic_public_social_links(uuid[]) from public;
grant execute on function public.civic_public_social_links(uuid[]) to anonymous,authenticated;

create or replace function public.civic_rate_listing(target_profile_id uuid, score integer, note text default '')
returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare reviewer text := auth.user_id();
begin
  if reviewer is null then raise exception 'Authentication required' using errcode='42501'; end if;
  if score < 1 or score > 5 then raise exception 'Rating must be between 1 and 5' using errcode='22023'; end if;
  if reviewer=(select user_id from public.directory_profiles where id=target_profile_id) then
    raise exception 'You cannot rate your own listing' using errcode='42501';
  end if;
  if not exists(select 1 from public.directory_profiles where id=target_profile_id and moderation_status='approved' and is_active) then
    raise exception 'Listing is not available' using errcode='P0002';
  end if;
  insert into public.civic_listing_ratings(profile_id,reviewer_user_id,rating,comment)
  values(target_profile_id,reviewer,score,left(coalesce(note,''),500))
  on conflict(profile_id,reviewer_user_id) do update set rating=excluded.rating,comment=excluded.comment,created_at=now();
end;
$$;
revoke all on function public.civic_rate_listing(uuid,integer,text) from public,anonymous;
grant execute on function public.civic_rate_listing(uuid,integer,text) to authenticated;

create or replace function public.civic_track_listing_event(target_profile_id uuid, kind text)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
begin
  if kind not in ('view','contact','whatsapp','social','map') then raise exception 'Invalid event' using errcode='22023'; end if;
  if not exists(select 1 from public.directory_profiles where id=target_profile_id and moderation_status='approved' and is_active) then return; end if;
  insert into public.civic_listing_events(profile_id,actor_user_id,event_type) values(target_profile_id,auth.user_id(),kind) on conflict(profile_id,actor_user_id,event_type,event_day) where actor_user_id is not null do nothing;
end;
$$;
revoke all on function public.civic_track_listing_event(uuid,text) from public,anonymous;
grant execute on function public.civic_track_listing_event(uuid,text) to authenticated;

create or replace function public.civic_track_listing_views(target_profile_ids uuid[])
returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare viewer text := auth.user_id();
begin
  if viewer is null then raise exception 'Authentication required' using errcode='42501'; end if;
  if target_profile_ids is null or cardinality(target_profile_ids)>100 then
    raise exception 'Invalid listing view batch' using errcode='22023';
  end if;
  insert into public.civic_listing_events(profile_id,actor_user_id,event_type)
  select p.id,viewer,'view' from public.directory_profiles p
  where p.id=any(target_profile_ids) and p.moderation_status='approved' and p.is_active
  on conflict(profile_id,actor_user_id,event_type,event_day) where actor_user_id is not null do nothing;
end;
$$;
revoke all on function public.civic_track_listing_views(uuid[]) from public,anonymous;
grant execute on function public.civic_track_listing_views(uuid[]) to authenticated;

create or replace function public.civic_admin_analytics()
returns table(total_users bigint,active_users_30d bigint,pending_profiles bigint,approved_profiles bigint,open_reports bigint,total_work_posts bigint,total_listing_events bigint)
language plpgsql stable security definer set search_path=public,pg_temp as $$
begin
  if not public.is_directory_admin() then raise exception 'Moderator access required' using errcode='42501'; end if;
  return query select
    (select count(*) from neon_auth."user"),
    (select count(*) from (select user_id as uid from public.directory_profiles where updated_at > now()-interval '30 days' union select owner_user_id as uid from public.directory_work_posts where created_at > now()-interval '30 days') active_accounts),
    (select count(*) from public.directory_profiles where moderation_status='pending'),
    (select count(*) from public.directory_profiles where moderation_status='approved' and is_active),
    (select count(*) from public.directory_reports where moderation_status='pending'),
    (select count(*) from public.directory_work_posts),
    (select count(*) from public.civic_listing_events);
end;
$$;
revoke all on function public.civic_admin_analytics() from public,anonymous;
grant execute on function public.civic_admin_analytics() to authenticated;

create or replace function public.civic_admin_clients()
returns table(user_id text,email text,display_name text,service_listings bigint,work_posts bigint,member_reports bigint,last_activity timestamptz)
language plpgsql stable security definer set search_path=public,pg_temp as $$
begin
  if not public.is_directory_admin() then raise exception 'Moderator access required' using errcode='42501'; end if;
  return query
  with account_ids as (
    select u.id::text as uid from neon_auth."user" u
    union
    select p.user_id from public.directory_profiles p
    union
    select w.owner_user_id from public.directory_work_posts w
  )
  select a.uid,u.email,p.display_name,
    (select count(*) from public.directory_services ds join public.directory_profiles dp on dp.id=ds.profile_id where dp.user_id=a.uid),
    (select count(*) from public.directory_work_posts w where w.owner_user_id=a.uid),
    (select count(*) from public.directory_reports r join public.directory_profiles rp on rp.id=r.profile_id where rp.user_id=a.uid),
    greatest(p.updated_at,(select max(w.created_at) from public.directory_work_posts w where w.owner_user_id=a.uid))
  from account_ids a
  left join neon_auth."user" u on u.id::text=a.uid
  left join public.directory_profiles p on p.user_id=a.uid
  order by greatest(p.updated_at,(select max(w.created_at) from public.directory_work_posts w where w.owner_user_id=a.uid)) desc nulls last
  limit 500;
end;
$$;
revoke all on function public.civic_admin_clients() from public,anonymous;
grant execute on function public.civic_admin_clients() to authenticated;

create or replace function public.civic_admin_listing_analytics()
returns table(profile_id uuid,display_name text,clicks bigint,views bigint,contacts bigint,average_rating numeric,rating_count bigint)
language plpgsql stable security definer set search_path=public,pg_temp as $$
begin
  if not public.is_directory_admin() then raise exception 'Moderator access required' using errcode='42501'; end if;
  return query
  select p.id,p.display_name,
    coalesce(e.clicks,0),coalesce(e.views,0),coalesce(e.contacts,0),
    r.average_rating,coalesce(r.rating_count,0)
  from public.directory_profiles p
  left join lateral (
    select count(*) as clicks,count(*) filter(where event_type='view') as views,
      count(*) filter(where event_type in ('contact','whatsapp','social')) as contacts
    from public.civic_listing_events x where x.profile_id=p.id
  ) e on true
  left join lateral (
    select round(avg(rating)::numeric,2) as average_rating,count(*) as rating_count
    from public.civic_listing_ratings x where x.profile_id=p.id
  ) r on true
  order by coalesce(e.clicks,0) desc limit 200;
end;
$$;
revoke all on function public.civic_admin_listing_analytics() from public,anonymous;
grant execute on function public.civic_admin_listing_analytics() to authenticated;

create or replace function public.civic_track_work_post_views(target_user_id text,target_work_ids uuid[])
returns void language plpgsql security definer set search_path=public,pg_temp as $$
begin
  if target_user_id is null or target_work_ids is null or cardinality(target_work_ids)>80 then
    raise exception 'Invalid work view batch' using errcode='22023';
  end if;
  insert into public.civic_work_post_events(work_id,actor_user_id,event_type)
  select w.id,target_user_id,'view' from public.directory_work_posts w
  where w.id=any(target_work_ids) and w.moderation_status='approved'
  on conflict(work_id,actor_user_id,event_type,event_day) do nothing;
end;
$$;
revoke all on function public.civic_track_work_post_views(text,uuid[]) from public,anonymous,authenticated;

create or replace function public.civic_admin_work_analytics()
returns table(work_id uuid,title text,city text,owner_email text,views bigint,applications bigint,created_at timestamptz)
language plpgsql stable security definer set search_path=public,pg_temp as $$
begin
  if not public.is_directory_admin() then raise exception 'Moderator access required' using errcode='42501'; end if;
  return query select w.id,w.title,w.city,u.email,
    (select count(*) from public.civic_work_post_events e where e.work_id=w.id and e.event_type='view'),
    (select count(*) from public.directory_work_applications a where a.work_id=w.id),
    w.created_at
  from public.directory_work_posts w
  left join neon_auth."user" u on u.id::text=w.owner_user_id
  order by w.created_at desc limit 200;
end;
$$;
revoke all on function public.civic_admin_work_analytics() from public,anonymous;
grant execute on function public.civic_admin_work_analytics() to authenticated;

create or replace function public.civic_admin_delete_reported_listing(target_profile_id uuid)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
begin
  if not public.is_directory_admin() then raise exception 'Moderator access required' using errcode='42501'; end if;
  if not exists(select 1 from public.directory_reports where profile_id=target_profile_id and moderation_status='pending') then
    raise exception 'Listing has no open report' using errcode='P0002';
  end if;
  insert into public.civic_admin_audit_log(admin_user_id,action,profile_id,metadata)
  values(auth.user_id(),'delete_reported_listing',target_profile_id,jsonb_build_object('open_report_count',(select count(*) from public.directory_reports where profile_id=target_profile_id and moderation_status='pending')));
  delete from public.directory_profiles where id=target_profile_id;
  if not found then raise exception 'Listing not found' using errcode='P0002'; end if;
end;
$$;
revoke all on function public.civic_admin_delete_reported_listing(uuid) from public,anonymous;
grant execute on function public.civic_admin_delete_reported_listing(uuid) to authenticated;

notify pgrst, 'reload schema';
