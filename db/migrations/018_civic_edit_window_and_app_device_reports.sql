-- Civic work-post owner edit window, single active post, and richer private app diagnostics.
-- Apply to preview first; production only after preview verification.

alter table public.directory_work_posts
  add column if not exists updated_at timestamptz not null default now();

drop index if exists public.directory_work_posts_one_active_per_owner;
create index directory_work_posts_one_active_per_owner
  on public.directory_work_posts(owner_user_id)
  where moderation_status in ('pending','approved');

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
    where owner_user_id=target_user_id and moderation_status in ('pending','approved')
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

-- Public profile fields: gender is intentionally public; private GPS/address remains in
-- directory_private_locations. New/resubmitted profiles publish their required phone.
alter table public.directory_profiles
  add column if not exists gender text;
update public.directory_profiles set gender='prefer_not_to_say' where gender is null;
alter table public.directory_profiles alter column gender set default 'prefer_not_to_say';
alter table public.directory_profiles alter column gender set not null;
update public.directory_profiles set contact_visibility='public' where nullif(trim(contact_phone),'') is not null;

alter table public.directory_profiles
  drop constraint if exists directory_profiles_gender_check;
alter table public.directory_profiles
  add constraint directory_profiles_gender_check
  check (gender is null or gender in ('female','male','prefer_not_to_say'));

create or replace function public.directory_save_profile(profile_payload jsonb, location_payload jsonb, services_payload jsonb)
returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare
  current_user_id text := auth.user_id();
  saved_profile_id uuid;
  service_item jsonb;
  existing_status text;
  avatar_value text;
begin
  if current_user_id is null then raise exception 'Authentication required' using errcode='42501'; end if;
  if profile_payload is null or jsonb_typeof(profile_payload) is distinct from 'object'
     or location_payload is null or jsonb_typeof(location_payload) is distinct from 'object' then
    raise exception 'Profile and location must be JSON objects' using errcode='22023';
  end if;
  if services_payload is null or jsonb_typeof(services_payload) is distinct from 'array'
     or jsonb_array_length(services_payload) < 1 or jsonb_array_length(services_payload) > 9 then
    raise exception 'Submit between 1 and 9 services' using errcode='22023';
  end if;
  if coalesce(profile_payload->>'gender','') not in ('female','male','prefer_not_to_say') then
    raise exception 'Choose a gender option' using errcode='22023';
  end if;
  if length(coalesce(profile_payload->>'contact_phone','')) < 7 then
    raise exception 'A valid public phone number is required' using errcode='22023';
  end if;
  select p.moderation_status into existing_status from public.directory_profiles p where p.user_id=current_user_id;
  if existing_status='suspended' then raise exception 'Suspended Civic profiles cannot be resubmitted' using errcode='42501'; end if;
  avatar_value:=nullif(profile_payload->>'avatar_url','');
  if avatar_value is not null and avatar_value !~ '^https://ik\.imagekit\.io/[A-Za-z0-9_-]+/civic-profiles/' then
    raise exception 'Profile photos must be stored on the Civic ImageKit endpoint' using errcode='22023';
  end if;
  insert into public.directory_profiles(
    user_id,display_name,category,description,avatar_url,city,neighbourhood,
    service_area,website_url,social_url,social_platform,social_handle,
    contact_phone,whatsapp_phone,contact_visibility,gender
  ) values(
    current_user_id,profile_payload->>'display_name',profile_payload->>'category',
    coalesce(profile_payload->>'description',''),avatar_value,profile_payload->>'city',
    nullif(profile_payload->>'neighbourhood',''),nullif(profile_payload->>'service_area',''),
    nullif(profile_payload->>'website_url',''),nullif(profile_payload->>'social_url',''),
    nullif(profile_payload->>'social_platform',''),nullif(profile_payload->>'social_handle',''),
    nullif(profile_payload->>'contact_phone',''),nullif(profile_payload->>'whatsapp_phone',''),
    'public',profile_payload->>'gender'
  )
  on conflict(user_id) do update set
    display_name=excluded.display_name,category=excluded.category,description=excluded.description,
    avatar_url=excluded.avatar_url,city=excluded.city,neighbourhood=excluded.neighbourhood,
    service_area=excluded.service_area,website_url=excluded.website_url,social_url=excluded.social_url,
    social_platform=excluded.social_platform,social_handle=excluded.social_handle,
    contact_phone=excluded.contact_phone,whatsapp_phone=excluded.whatsapp_phone,
    contact_visibility='public',gender=excluded.gender,
    moderation_status='pending',is_verified=false,is_active=false,reviewed_by=null,reviewed_at=null
  returning id into saved_profile_id;
  insert into public.directory_private_locations(profile_id,user_id,latitude,longitude,private_address)
  values(saved_profile_id,current_user_id,(location_payload->>'latitude')::double precision,
    (location_payload->>'longitude')::double precision,nullif(location_payload->>'private_address',''))
  on conflict(profile_id) do update set user_id=excluded.user_id,latitude=excluded.latitude,
    longitude=excluded.longitude,private_address=excluded.private_address;
  delete from public.directory_services where profile_id=saved_profile_id;
  for service_item in select value from jsonb_array_elements(services_payload) loop
    insert into public.directory_services(profile_id,title,category,description,search_terms,price_type,price_min,price_max,currency_code)
    values(saved_profile_id,service_item->>'title',service_item->>'category',coalesce(service_item->>'description',''),
      array(select jsonb_array_elements_text(coalesce(service_item->'search_terms','[]'::jsonb))),
      coalesce(service_item->>'price_type','negotiable'),nullif(service_item->>'price_min','')::numeric,
      nullif(service_item->>'price_max','')::numeric,coalesce(service_item->>'currency_code','XOF'));
  end loop;
  return saved_profile_id;
end;
$$;

create or replace view public.directory_public_profiles as
select id,display_name,category,description,avatar_url,city,neighbourhood,service_area,
  website_url,social_url,social_platform,social_handle,
  case when contact_visibility='public' then contact_phone else null end as contact_phone,
  case when contact_visibility='public' then whatsapp_phone else null end as whatsapp_phone,
  is_verified,created_at,gender
from public.directory_profiles
where moderation_status='approved' and is_active=true;

notify pgrst,'reload schema';

-- Return the newly public gender field to the public directory card RPC.
drop function if exists public.directory_search_services(text,double precision,double precision,integer);
create function public.directory_search_services(
  search_text text default null,
  viewer_lat double precision default null,
  viewer_lon double precision default null,
  limit_count integer default 50
) returns table(
  service_id uuid, profile_id uuid, service_title text, service_category text,
  service_description text, price_type text, price_min numeric, price_max numeric,
  currency_code character, display_name text, city text, neighbourhood text,
  service_area text, avatar_url text, social_url text, social_platform text,
  social_handle text, contact_phone text, whatsapp_phone text, is_verified boolean,
  distance_band text, map_latitude double precision, map_longitude double precision,
  gender text, distance_km numeric
)
language plpgsql stable security definer set search_path=public,pg_temp as $function$
begin
  if (viewer_lat is null) <> (viewer_lon is null) then
    raise exception 'Provide both latitude and longitude, or neither' using errcode='22023';
  end if;
  if viewer_lat is not null and (viewer_lat < -90 or viewer_lat > 90) then
    raise exception 'Invalid latitude' using errcode='22023';
  end if;
  if viewer_lon is not null and (viewer_lon < -180 or viewer_lon > 180) then
    raise exception 'Invalid longitude' using errcode='22023';
  end if;
  return query
  with candidates as (
    select s.id as service_id,s.profile_id,s.title as service_title,s.category as service_category,
      s.description as service_description,s.price_type,s.price_min,s.price_max,s.currency_code,
      p.display_name,p.city,p.neighbourhood,p.service_area,p.avatar_url,p.social_url,p.social_platform,
      p.social_handle,case when p.contact_visibility='public' then p.contact_phone else null end as contact_phone,
      case when p.contact_visibility='public' then p.whatsapp_phone else null end as whatsapp_phone,
      p.is_verified,p.gender,
      case when loc.latitude is null then null else round(loc.latitude::numeric,2)::double precision end as pin_lat,
      case when loc.longitude is null then null else round(loc.longitude::numeric,2)::double precision end as pin_lon
    from public.directory_services s
    join public.directory_profiles p on p.id=s.profile_id
    left join public.directory_private_locations loc on loc.profile_id=p.id
    where s.moderation_status='approved' and s.is_active=true
      and p.moderation_status='approved' and p.is_active=true
      and nullif(trim(p.contact_phone),'') is not null
      and (
        nullif(trim(search_text),'') is null
        or s.title ilike '%'||trim(search_text)||'%'
        or s.category ilike '%'||trim(search_text)||'%'
        or s.description ilike '%'||trim(search_text)||'%'
        or p.category ilike '%'||trim(search_text)||'%'
        or p.description ilike '%'||trim(search_text)||'%'
        or array_to_string(s.search_terms,' ') ilike '%'||trim(search_text)||'%'
      )
  )
  select c.service_id,c.profile_id,c.service_title,c.service_category,c.service_description,
    c.price_type,c.price_min,c.price_max,c.currency_code,c.display_name,c.city,c.neighbourhood,
    c.service_area,c.avatar_url,c.social_url,c.social_platform,c.social_handle,c.contact_phone,
    c.whatsapp_phone,c.is_verified,
    case when c.distance_km is null then null when c.distance_km<2 then '0–2 km'
      when c.distance_km<5 then '2–5 km' when c.distance_km<10 then '5–10 km'
      when c.distance_km<25 then '10–25 km' else '25+ km' end,
    c.pin_lat,c.pin_lon,c.gender,round(c.distance_km::numeric,1)
  from (
    select cand.*,
      case when viewer_lat is null or viewer_lon is null or cand.pin_lat is null then null
      else 6371.0*2.0*asin(sqrt(least(1.0,
        power(sin(radians(cand.pin_lat-viewer_lat)/2.0),2)
        +cos(radians(viewer_lat))*cos(radians(cand.pin_lat))
        *power(sin(radians(cand.pin_lon-viewer_lon)/2.0),2)
      ))) end as distance_km
    from candidates cand
  ) c
  order by c.distance_km nulls last,c.service_title
  limit least(greatest(coalesce(limit_count,50),1),100);
end;
$function$;
revoke all on function public.directory_search_services(text,double precision,double precision,integer) from public;
grant execute on function public.directory_search_services(text,double precision,double precision,integer) to anonymous,authenticated;
notify pgrst,'reload schema';
