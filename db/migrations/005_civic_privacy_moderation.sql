-- Round provider coordinates before distance sorting so public search cannot
-- recover an exact pin. Suspended profiles cannot resubmit. Moderators see
-- contact, keywords and prices, can read reports, and can suspend listings.
-- Avatar URLs must live under this project's ImageKit /civic-profiles/ folder.

alter table public.directory_profiles
  drop constraint if exists directory_profiles_avatar_url_check;

alter table public.directory_profiles
  add constraint directory_profiles_avatar_url_check
  check (
    avatar_url is null
    or (
      avatar_url ~ '^https://ik\.imagekit\.io/[A-Za-z0-9_-]+/civic-profiles/'
      and char_length(avatar_url) <= 400
    )
  );

comment on column public.directory_profiles.avatar_url is
  'HTTPS URL on this project ImageKit civic-profiles folder only.';

create or replace function public.directory_search_services(
  search_text text default null,
  viewer_lat double precision default null,
  viewer_lon double precision default null,
  limit_count integer default 50
)
returns table (
  service_id uuid,
  profile_id uuid,
  service_title text,
  service_category text,
  service_description text,
  price_type text,
  price_min numeric,
  price_max numeric,
  currency_code char(3),
  display_name text,
  city text,
  neighbourhood text,
  service_area text,
  avatar_url text,
  social_url text,
  social_platform text,
  social_handle text,
  contact_phone text,
  whatsapp_phone text,
  is_verified boolean,
  distance_band text,
  map_latitude double precision,
  map_longitude double precision
)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
begin
  if (viewer_lat is null) <> (viewer_lon is null) then
    raise exception 'Provide both latitude and longitude, or neither' using errcode = '22023';
  end if;
  if viewer_lat is not null and (viewer_lat < -90 or viewer_lat > 90) then
    raise exception 'Invalid latitude' using errcode = '22023';
  end if;
  if viewer_lon is not null and (viewer_lon < -180 or viewer_lon > 180) then
    raise exception 'Invalid longitude' using errcode = '22023';
  end if;

  return query
  with candidates as (
    select
      s.id as service_id,
      s.profile_id,
      s.title as service_title,
      s.category as service_category,
      s.description as service_description,
      s.price_type,
      s.price_min,
      s.price_max,
      s.currency_code,
      p.display_name,
      p.city,
      p.neighbourhood,
      p.service_area,
      p.avatar_url,
      p.social_url,
      p.social_platform,
      p.social_handle,
      case when p.contact_visibility = 'public' then p.contact_phone else null end as contact_phone,
      case when p.contact_visibility = 'public' then p.whatsapp_phone else null end as whatsapp_phone,
      p.is_verified,
      case when loc.latitude is null then null else round(loc.latitude::numeric, 2)::double precision end as pin_lat,
      case when loc.longitude is null then null else round(loc.longitude::numeric, 2)::double precision end as pin_lon
    from public.directory_services s
    join public.directory_profiles p on p.id = s.profile_id
    left join public.directory_private_locations loc on loc.profile_id = p.id
    where s.moderation_status = 'approved'
      and s.is_active = true
      and p.moderation_status = 'approved'
      and p.is_active = true
      and (
        nullif(trim(search_text), '') is null
        or s.title ilike '%' || trim(search_text) || '%'
        or s.category ilike '%' || trim(search_text) || '%'
        or s.description ilike '%' || trim(search_text) || '%'
        or p.category ilike '%' || trim(search_text) || '%'
        or p.description ilike '%' || trim(search_text) || '%'
        or array_to_string(s.search_terms, ' ') ilike '%' || trim(search_text) || '%'
      )
  )
  select
    c.service_id, c.profile_id, c.service_title, c.service_category,
    c.service_description, c.price_type, c.price_min, c.price_max,
    c.currency_code, c.display_name, c.city, c.neighbourhood,
    c.service_area, c.avatar_url, c.social_url, c.social_platform,
    c.social_handle, c.contact_phone, c.whatsapp_phone, c.is_verified,
    case
      when c.distance_km is null then null
      when c.distance_km < 2 then '0–2 km'
      when c.distance_km < 5 then '2–5 km'
      when c.distance_km < 10 then '5–10 km'
      when c.distance_km < 25 then '10–25 km'
      else '25+ km'
    end,
    c.pin_lat,
    c.pin_lon
  from (
    select
      cand.*,
      case
        when viewer_lat is null or viewer_lon is null or cand.pin_lat is null then null
        else 6371.0 * 2.0 * asin(sqrt(least(1.0,
          power(sin(radians(cand.pin_lat - viewer_lat) / 2.0), 2)
          + cos(radians(viewer_lat)) * cos(radians(cand.pin_lat))
          * power(sin(radians(cand.pin_lon - viewer_lon) / 2.0), 2)
        )))
      end as distance_km
    from candidates cand
  ) c
  order by c.distance_km nulls last, c.service_title
  limit least(greatest(coalesce(limit_count, 50), 1), 100);
end;
$$;

revoke all on function public.directory_search_services(text, double precision, double precision, integer)
  from public;
grant execute on function public.directory_search_services(text, double precision, double precision, integer)
  to anonymous, authenticated;

create or replace function public.directory_save_profile(
  profile_payload jsonb,
  location_payload jsonb,
  services_payload jsonb
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  current_user_id text := auth.user_id();
  saved_profile_id uuid;
  service_item jsonb;
  existing_status text;
  avatar_value text;
begin
  if current_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if profile_payload is null or jsonb_typeof(profile_payload) is distinct from 'object'
     or location_payload is null or jsonb_typeof(location_payload) is distinct from 'object' then
    raise exception 'Profile and location must be JSON objects' using errcode = '22023';
  end if;
  if services_payload is null or jsonb_typeof(services_payload) is distinct from 'array' then
    raise exception 'Services must be submitted as an array' using errcode = '22023';
  end if;
  if jsonb_array_length(services_payload) < 1 or jsonb_array_length(services_payload) > 9 then
    raise exception 'Submit between 1 and 9 services' using errcode = '22023';
  end if;

  select p.moderation_status into existing_status
  from public.directory_profiles p
  where p.user_id = current_user_id;

  if existing_status = 'suspended' then
    raise exception 'Suspended Civic profiles cannot be resubmitted' using errcode = '42501';
  end if;

  avatar_value := nullif(profile_payload->>'avatar_url', '');
  if avatar_value is not null
     and avatar_value !~ '^https://ik\.imagekit\.io/[A-Za-z0-9_-]+/civic-profiles/' then
    raise exception 'Profile photos must be stored on the Civic ImageKit endpoint'
      using errcode = '22023';
  end if;

  insert into public.directory_profiles (
    user_id, display_name, category, description, avatar_url, city, neighbourhood,
    service_area, website_url, social_url, social_platform, social_handle,
    contact_phone, whatsapp_phone, contact_visibility
  ) values (
    current_user_id,
    profile_payload->>'display_name',
    profile_payload->>'category',
    coalesce(profile_payload->>'description', ''),
    avatar_value,
    profile_payload->>'city',
    nullif(profile_payload->>'neighbourhood', ''),
    nullif(profile_payload->>'service_area', ''),
    nullif(profile_payload->>'website_url', ''),
    nullif(profile_payload->>'social_url', ''),
    nullif(profile_payload->>'social_platform', ''),
    nullif(profile_payload->>'social_handle', ''),
    nullif(profile_payload->>'contact_phone', ''),
    nullif(profile_payload->>'whatsapp_phone', ''),
    coalesce(profile_payload->>'contact_visibility', 'private')
  )
  on conflict (user_id) do update set
    display_name = excluded.display_name,
    category = excluded.category,
    description = excluded.description,
    avatar_url = excluded.avatar_url,
    city = excluded.city,
    neighbourhood = excluded.neighbourhood,
    service_area = excluded.service_area,
    website_url = excluded.website_url,
    social_url = excluded.social_url,
    social_platform = excluded.social_platform,
    social_handle = excluded.social_handle,
    contact_phone = excluded.contact_phone,
    whatsapp_phone = excluded.whatsapp_phone,
    contact_visibility = excluded.contact_visibility,
    moderation_status = 'pending',
    is_verified = false,
    is_active = false,
    reviewed_by = null,
    reviewed_at = null
  returning id into saved_profile_id;

  insert into public.directory_private_locations (
    profile_id, user_id, latitude, longitude, private_address
  ) values (
    saved_profile_id,
    current_user_id,
    (location_payload->>'latitude')::double precision,
    (location_payload->>'longitude')::double precision,
    nullif(location_payload->>'private_address', '')
  )
  on conflict (profile_id) do update set
    user_id = excluded.user_id,
    latitude = excluded.latitude,
    longitude = excluded.longitude,
    private_address = excluded.private_address;

  delete from public.directory_services where profile_id = saved_profile_id;

  for service_item in select value from jsonb_array_elements(services_payload)
  loop
    insert into public.directory_services (
      profile_id, title, category, description, search_terms,
      price_type, price_min, price_max, currency_code
    ) values (
      saved_profile_id,
      service_item->>'title',
      service_item->>'category',
      coalesce(service_item->>'description', ''),
      array(select jsonb_array_elements_text(coalesce(service_item->'search_terms', '[]'::jsonb))),
      coalesce(service_item->>'price_type', 'negotiable'),
      nullif(service_item->>'price_min', '')::numeric,
      nullif(service_item->>'price_max', '')::numeric,
      coalesce(service_item->>'currency_code', 'XOF')
    );
  end loop;

  return saved_profile_id;
end;
$$;

revoke all on function public.directory_save_profile(jsonb, jsonb, jsonb) from public, anonymous;
grant execute on function public.directory_save_profile(jsonb, jsonb, jsonb) to authenticated;

drop function if exists public.directory_moderation_queue();

create or replace function public.directory_moderation_queue()
returns table (
  profile_id uuid,
  display_name text,
  category text,
  description text,
  avatar_url text,
  city text,
  neighbourhood text,
  social_url text,
  social_platform text,
  social_handle text,
  website_url text,
  contact_phone text,
  whatsapp_phone text,
  services jsonb,
  submitted_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.is_directory_admin() then
    raise exception 'Moderator access required' using errcode = '42501';
  end if;

  return query
  select
    p.id, p.display_name, p.category, p.description, p.avatar_url,
    p.city, p.neighbourhood, p.social_url, p.social_platform, p.social_handle,
    p.website_url, p.contact_phone, p.whatsapp_phone,
    coalesce(
      jsonb_agg(jsonb_build_object(
        'title', s.title,
        'category', s.category,
        'description', s.description,
        'search_terms', to_jsonb(s.search_terms),
        'price_type', s.price_type,
        'price_min', s.price_min,
        'price_max', s.price_max,
        'currency_code', s.currency_code
      ) order by s.created_at) filter (where s.id is not null and s.moderation_status = 'pending'),
      '[]'::jsonb
    ),
    p.created_at
  from public.directory_profiles p
  left join public.directory_services s on s.profile_id = p.id
  where p.moderation_status = 'pending'
     or exists (
       select 1 from public.directory_services pending_service
       where pending_service.profile_id = p.id
         and pending_service.moderation_status = 'pending'
     )
  group by p.id
  order by p.created_at asc
  limit 100;
end;
$$;

revoke all on function public.directory_moderation_queue() from public, anonymous;
grant execute on function public.directory_moderation_queue() to authenticated;

create or replace function public.directory_review_profile(
  target_profile_id uuid,
  decision text,
  mark_verified boolean default false,
  moderator_note text default null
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
  if decision not in ('approved', 'rejected', 'suspended') then
    raise exception 'Decision must be approved, rejected or suspended' using errcode = '22023';
  end if;

  update public.directory_profiles
  set moderation_status = decision,
      is_verified = case when decision = 'approved' then (is_verified or coalesce(mark_verified, false)) else false end,
      moderation_note = nullif(left(coalesce(moderator_note, ''), 500), ''),
      reviewed_by = auth.user_id(),
      reviewed_at = now(),
      is_active = (decision = 'approved')
  where id = target_profile_id;

  if not found then
    raise exception 'Civic profile not found' using errcode = 'P0002';
  end if;

  update public.directory_services
  set moderation_status = case
        when decision = 'suspended' then 'suspended'
        else decision
      end,
      moderation_note = nullif(left(coalesce(moderator_note, ''), 500), ''),
      reviewed_by = auth.user_id(),
      reviewed_at = now(),
      is_active = (decision = 'approved')
  where profile_id = target_profile_id
    and (
      decision = 'suspended'
      or moderation_status = 'pending'
    );
end;
$$;

revoke all on function public.directory_review_profile(uuid, text, boolean, text) from public, anonymous;
grant execute on function public.directory_review_profile(uuid, text, boolean, text) to authenticated;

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
  ) then
    raise exception 'That service does not belong to this listing' using errcode = '22023';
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

revoke all on function public.directory_report_listing(uuid, text, text, uuid) from public, anonymous;
grant execute on function public.directory_report_listing(uuid, text, text, uuid) to authenticated;

create or replace function public.directory_moderation_reports()
returns table (
  report_id uuid,
  profile_id uuid,
  display_name text,
  city text,
  reason text,
  details text,
  moderation_status text,
  created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.is_directory_admin() then
    raise exception 'Moderator access required' using errcode = '42501';
  end if;

  return query
  select
    r.id,
    r.profile_id,
    p.display_name,
    p.city,
    r.reason,
    r.details,
    r.moderation_status,
    r.created_at
  from public.directory_reports r
  join public.directory_profiles p on p.id = r.profile_id
  where r.moderation_status = 'pending'
  order by r.created_at asc
  limit 100;
end;
$$;

revoke all on function public.directory_moderation_reports() from public, anonymous;
grant execute on function public.directory_moderation_reports() to authenticated;

create or replace function public.directory_review_report(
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
  if decision not in ('reviewed', 'dismissed', 'actioned') then
    raise exception 'Decision must be reviewed, dismissed or actioned' using errcode = '22023';
  end if;

  update public.directory_reports
  set moderation_status = decision
  where id = target_report_id;

  if not found then
    raise exception 'Report not found' using errcode = 'P0002';
  end if;
end;
$$;

revoke all on function public.directory_review_report(uuid, text) from public, anonymous;
grant execute on function public.directory_review_report(uuid, text) to authenticated;
