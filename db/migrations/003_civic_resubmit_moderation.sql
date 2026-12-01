-- Owner edits of an approved listing must leave the public directory until
-- a moderator reviews the new details. Users may only move status to pending
-- and may only clear verification, never grant it.

create or replace function public.directory_protect_profile_moderation()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.is_verified is true
     and old.is_verified is distinct from true
     and not public.is_directory_admin() then
    raise exception 'Only directory moderators may verify a profile'
      using errcode = '42501';
  end if;
  if new.moderation_status is distinct from old.moderation_status
     and not public.is_directory_admin()
     and new.moderation_status is distinct from 'pending' then
    raise exception 'Only directory moderators may change verification or moderation status'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

create or replace function public.directory_protect_service_moderation()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.moderation_status is distinct from old.moderation_status
     and not public.is_directory_admin()
     and new.moderation_status is distinct from 'pending' then
    raise exception 'Only directory moderators may change service moderation status'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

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

  insert into public.directory_profiles (
    user_id, display_name, category, description, avatar_url, city, neighbourhood,
    service_area, website_url, social_url, social_platform, social_handle,
    contact_phone, whatsapp_phone, contact_visibility
  ) values (
    current_user_id,
    profile_payload->>'display_name',
    profile_payload->>'category',
    coalesce(profile_payload->>'description', ''),
    nullif(profile_payload->>'avatar_url', ''),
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
