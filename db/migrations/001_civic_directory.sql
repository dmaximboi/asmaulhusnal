-- Asma Clock community services directory
-- Apply only after reviewing the migration against the target Neon branch.
-- Exact coordinates and private contact details are never exposed by the public views.

create table if not exists public.directory_admins (
  user_id text primary key,
  created_at timestamptz not null default now()
);

create or replace function public.is_directory_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.directory_admins a
    where a.user_id = (select auth.user_id())
  );
$$;

create table if not exists public.directory_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id text not null unique default (auth.user_id()),
  display_name text not null check (char_length(trim(display_name)) between 2 and 80),
  category text not null check (char_length(trim(category)) between 2 and 60),
  description text not null default '' check (char_length(description) <= 1200),
  avatar_url text check (avatar_url is null or avatar_url ~ '^https://'),
  city text not null check (char_length(trim(city)) between 2 and 100),
  neighbourhood text check (neighbourhood is null or char_length(neighbourhood) <= 100),
  service_area text check (service_area is null or char_length(service_area) <= 160),
  website_url text check (website_url is null or website_url ~ '^https://'),
  social_url text check (social_url is null or social_url ~ '^https://'),
  social_platform text check (social_platform is null or char_length(social_platform) <= 40),
  social_handle text check (social_handle is null or char_length(social_handle) <= 100),
  contact_phone text check (contact_phone is null or contact_phone ~ '^[+0-9() .-]{6,40}
  contact_visibility text not null default 'in_app'
    check (contact_visibility in ('in_app', 'public')),
  moderation_status text not null default 'pending'
    check (moderation_status in ('pending', 'approved', 'rejected', 'suspended')),
  is_verified boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.directory_private_locations (
  profile_id uuid primary key references public.directory_profiles(id) on delete cascade,
  user_id text not null default (auth.user_id()),
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  private_address text check (private_address is null or char_length(private_address) <= 240),
  updated_at timestamptz not null default now()
);

create table if not exists public.directory_services (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.directory_profiles(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 2 and 100),
  category text not null check (char_length(trim(category)) between 2 and 60),
  description text not null default '' check (char_length(description) <= 800),
  search_terms text[] not null default '{}' check (cardinality(search_terms) <= 30),
  price_type text not null default 'negotiable'
    check (price_type in ('fixed', 'range', 'negotiable')),
  price_min numeric(12,2),
  price_max numeric(12,2),
  currency_code char(3) not null default 'XOF',
  moderation_status text not null default 'pending'
    check (moderation_status in ('pending', 'approved', 'rejected', 'suspended')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint directory_service_price_valid check (
    (price_type = 'negotiable' and price_min is null and price_max is null)
    or (price_type = 'fixed' and price_min is not null and price_min >= 0 and price_max = price_min)
    or (price_type = 'range' and price_min is not null and price_max is not null and price_min >= 0 and price_max >= price_min)
  )
);

create table if not exists public.directory_reports (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.directory_profiles(id) on delete cascade,
  service_id uuid references public.directory_services(id) on delete set null,
  reporter_user_id text not null default (auth.user_id()),
  reason text not null check (reason in ('spam', 'fraud', 'incorrect', 'abuse', 'other')),
  details text not null default '' check (char_length(details) <= 1000),
  moderation_status text not null default 'pending'
    check (moderation_status in ('pending', 'reviewed', 'dismissed', 'actioned')),
  created_at timestamptz not null default now()
);

create index if not exists directory_profiles_public_idx
  on public.directory_profiles (moderation_status, is_active, city, category);
create index if not exists directory_services_public_idx
  on public.directory_services (moderation_status, is_active, category);
create index if not exists directory_services_search_terms_idx
  on public.directory_services using gin (search_terms);
create index if not exists directory_reports_pending_idx
  on public.directory_reports (moderation_status, created_at desc);

create or replace function public.directory_set_updated_at()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.directory_protect_profile_moderation()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if (
    new.moderation_status is distinct from old.moderation_status
    or new.is_verified is distinct from old.is_verified
  ) and not public.is_directory_admin() then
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
     and not public.is_directory_admin() then
    raise exception 'Only directory moderators may change service moderation status'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists directory_profiles_updated_at on public.directory_profiles;
create trigger directory_profiles_updated_at
before update on public.directory_profiles
for each row execute function public.directory_set_updated_at();

drop trigger if exists directory_locations_updated_at on public.directory_private_locations;
create trigger directory_locations_updated_at
before update on public.directory_private_locations
for each row execute function public.directory_set_updated_at();

drop trigger if exists directory_services_updated_at on public.directory_services;
create trigger directory_services_updated_at
before update on public.directory_services
for each row execute function public.directory_set_updated_at();

drop trigger if exists directory_profiles_protect_moderation on public.directory_profiles;
create trigger directory_profiles_protect_moderation
before update on public.directory_profiles
for each row execute function public.directory_protect_profile_moderation();

drop trigger if exists directory_services_protect_moderation on public.directory_services;
create trigger directory_services_protect_moderation
before update on public.directory_services
for each row execute function public.directory_protect_service_moderation();

alter table public.directory_profiles enable row level security;
alter table public.directory_private_locations enable row level security;
alter table public.directory_services enable row level security;
alter table public.directory_reports enable row level security;
alter table public.directory_admins enable row level security;

drop policy if exists directory_profiles_read on public.directory_profiles;
create policy directory_profiles_read
on public.directory_profiles for select
to anonymous, authenticated
using (
  (moderation_status = 'approved' and is_active)
  or user_id = (select auth.user_id())
  or (select public.is_directory_admin())
);

drop policy if exists directory_profiles_insert_owner on public.directory_profiles;
create policy directory_profiles_insert_owner
on public.directory_profiles for insert
to authenticated
with check (
  user_id = (select auth.user_id())
  and moderation_status = 'pending'
  and is_verified = false
);

drop policy if exists directory_profiles_update_owner on public.directory_profiles;
create policy directory_profiles_update_owner
on public.directory_profiles for update
to authenticated
using (user_id = (select auth.user_id()) or (select public.is_directory_admin()))
with check (user_id = (select auth.user_id()) or (select public.is_directory_admin()));

drop policy if exists directory_profiles_delete_owner on public.directory_profiles;
create policy directory_profiles_delete_owner
on public.directory_profiles for delete
to authenticated
using (user_id = (select auth.user_id()) or (select public.is_directory_admin()));

drop policy if exists directory_locations_owner on public.directory_private_locations;
create policy directory_locations_owner
on public.directory_private_locations for all
to authenticated
using (
  (
    user_id = (select auth.user_id())
    and exists (
      select 1 from public.directory_profiles p
      where p.id = profile_id and p.user_id = (select auth.user_id())
    )
  )
  or (select public.is_directory_admin())
)
with check (
  (
    user_id = (select auth.user_id())
    and exists (
      select 1 from public.directory_profiles p
      where p.id = profile_id and p.user_id = (select auth.user_id())
    )
  )
  or (select public.is_directory_admin())
);

drop policy if exists directory_services_read on public.directory_services;
create policy directory_services_read
on public.directory_services for select
to anonymous, authenticated
using (
  (
    moderation_status = 'approved'
    and is_active
    and exists (
      select 1 from public.directory_profiles p
      where p.id = profile_id
        and p.moderation_status = 'approved'
        and p.is_active = true
    )
  )
  or exists (
    select 1 from public.directory_profiles p
    where p.id = profile_id and p.user_id = (select auth.user_id())
  )
  or (select public.is_directory_admin())
);

drop policy if exists directory_services_insert_owner on public.directory_services;
create policy directory_services_insert_owner
on public.directory_services for insert
to authenticated
with check (
  moderation_status = 'pending'
  and exists (
    select 1 from public.directory_profiles p
    where p.id = profile_id and p.user_id = (select auth.user_id())
  )
);

drop policy if exists directory_services_update_owner on public.directory_services;
create policy directory_services_update_owner
on public.directory_services for update
to authenticated
using (
  exists (
    select 1 from public.directory_profiles p
    where p.id = profile_id and p.user_id = (select auth.user_id())
  )
  or (select public.is_directory_admin())
)
with check (
  exists (
    select 1 from public.directory_profiles p
    where p.id = profile_id and p.user_id = (select auth.user_id())
  )
  or (select public.is_directory_admin())
);

drop policy if exists directory_services_delete_owner on public.directory_services;
create policy directory_services_delete_owner
on public.directory_services for delete
to authenticated
using (
  exists (
    select 1 from public.directory_profiles p
    where p.id = profile_id and p.user_id = (select auth.user_id())
  )
  or (select public.is_directory_admin())
);

drop policy if exists directory_reports_insert_own on public.directory_reports;
create policy directory_reports_insert_own
on public.directory_reports for insert
to authenticated
with check (
  reporter_user_id = (select auth.user_id())
  and moderation_status = 'pending'
);

drop policy if exists directory_reports_admin_read on public.directory_reports;
create policy directory_reports_admin_read
on public.directory_reports for select
to authenticated
using ((select public.is_directory_admin()));

drop policy if exists directory_reports_admin_update on public.directory_reports;
create policy directory_reports_admin_update
on public.directory_reports for update
to authenticated
using ((select public.is_directory_admin()))
with check ((select public.is_directory_admin()));

-- Public views intentionally omit exact coordinates and private contact details.
-- These public views use the migration owner to read the base tables. They
-- explicitly filter approved rows and project only fields safe for public display.
create or replace view public.directory_public_profiles
as
select
  id,
  display_name,
  category,
  description,
  avatar_url,
  city,
  neighbourhood,
  service_area,
  website_url,
  social_url,
  social_platform,
  social_handle,
  case when contact_visibility = 'public' then contact_phone else null end as contact_phone,
  case when contact_visibility = 'public' then whatsapp_phone else null end as whatsapp_phone,
  is_verified,
  created_at
from public.directory_profiles
where moderation_status = 'approved' and is_active = true;

create or replace view public.directory_public_services
as
select
  s.id,
  s.profile_id,
  s.title,
  s.category,
  s.description,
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
  p.is_verified
from public.directory_services s
join public.directory_profiles p on p.id = s.profile_id
where s.moderation_status = 'approved'
  and s.is_active = true
  and p.moderation_status = 'approved'
  and p.is_active = true;

-- Remove inherited/default grants before adding the narrow permissions below.
revoke all on public.directory_profiles from public, anonymous, authenticated;
revoke all on public.directory_private_locations from public, anonymous, authenticated;
revoke all on public.directory_services from public, anonymous, authenticated;
revoke all on public.directory_reports from public, anonymous, authenticated;
revoke all on public.directory_admins from public, anonymous, authenticated;
revoke all on public.directory_public_profiles from public, anonymous, authenticated;
revoke all on public.directory_public_services from public, anonymous, authenticated;

-- No direct anonymous access to base profile tables. Phone fields are excluded
-- from authenticated column-level SELECT grants; public views reveal them only
-- when the profile owner explicitly selects public contact visibility.
grant select (
  id, user_id, display_name, category, description, avatar_url, city,
  neighbourhood, service_area, website_url, social_url, social_platform, social_handle, contact_visibility,
  moderation_status, is_verified, is_active, created_at, updated_at
) on public.directory_profiles to authenticated;
grant insert (
  display_name, category, description, avatar_url, city, neighbourhood,
  service_area, website_url, social_url, social_platform, social_handle, contact_phone, whatsapp_phone,
  contact_visibility
) on public.directory_profiles to authenticated;
grant update (
  display_name, category, description, avatar_url, city, neighbourhood,
  service_area, website_url, social_url, social_platform, social_handle, contact_phone, whatsapp_phone,
  contact_visibility
) on public.directory_profiles to authenticated;
grant delete on public.directory_profiles to authenticated;

grant select on public.directory_services to authenticated;
grant insert (
  profile_id, title, category, description, search_terms, price_type, price_min,
  price_max, currency_code
) on public.directory_services to authenticated;
grant update (
  title, category, description, search_terms, price_type, price_min, price_max,
  currency_code, is_active
) on public.directory_services to authenticated;
grant delete on public.directory_services to authenticated;

grant select (profile_id, user_id, latitude, longitude, private_address, updated_at)
  on public.directory_private_locations to authenticated;
grant insert (profile_id, latitude, longitude, private_address)
  on public.directory_private_locations to authenticated;
grant update (latitude, longitude, private_address)
  on public.directory_private_locations to authenticated;
grant delete on public.directory_private_locations to authenticated;

grant insert (profile_id, service_id, reason, details)
  on public.directory_reports to authenticated;
grant select on public.directory_reports to authenticated;
grant update (moderation_status) on public.directory_reports to authenticated;

grant select on public.directory_public_profiles, public.directory_public_services
  to anonymous, authenticated;
grant execute on function public.is_directory_admin()
  to anonymous, authenticated;

-- Search only approved, active listings. Exact provider coordinates are used
-- only to sort results and are never returned; callers receive a coarse band.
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
  distance_band text
)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $
begin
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
      case
        when viewer_lat is null or viewer_lon is null or loc.latitude is null then null
        else 6371.0 * 2.0 * asin(sqrt(least(1.0,
          power(sin(radians(loc.latitude - viewer_lat) / 2.0), 2)
          + cos(radians(viewer_lat)) * cos(radians(loc.latitude))
          * power(sin(radians(loc.longitude - viewer_lon) / 2.0), 2)
        )))
      end as distance_km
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
    end
  from candidates c
  order by c.distance_km nulls last, c.service_title
  limit least(greatest(coalesce(limit_count, 50), 1), 100);
end;
$;

revoke all on function public.directory_search_services(text, double precision, double precision, integer)
  from public;
grant execute on function public.directory_search_services(text, double precision, double precision, integer)
  to anonymous, authenticated;

-- Save a member profile, private location and all service cards atomically.
-- This function runs as the caller so table grants and RLS policies remain active.
create or replace function public.directory_save_profile(
  profile_payload jsonb,
  location_payload jsonb,
  services_payload jsonb
)
returns uuid
language plpgsql
security invoker
set search_path = public, pg_temp
as $
declare
  current_user_id text := auth.user_id();
  saved_profile_id uuid;
  service_item jsonb;
begin
  if current_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if services_payload is null
     or jsonb_typeof(services_payload) <> 'array'
     or jsonb_array_length(services_payload) < 1
     or jsonb_array_length(services_payload) > 9 then
    raise exception 'Submit between 1 and 9 services' using errcode = '22023';
  end if;

  insert into public.directory_profiles (
    display_name, category, description, avatar_url, city, neighbourhood,
    service_area, website_url, social_url, social_platform, social_handle,
    contact_phone, whatsapp_phone, contact_visibility
  ) values (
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
    coalesce(profile_payload->>'contact_visibility', 'in_app')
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
    contact_visibility = excluded.contact_visibility
  returning id into saved_profile_id;

  insert into public.directory_private_locations (
    profile_id, latitude, longitude, private_address
  ) values (
    saved_profile_id,
    (location_payload->>'latitude')::double precision,
    (location_payload->>'longitude')::double precision,
    nullif(location_payload->>'private_address', '')
  )
  on conflict (profile_id) do update set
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
$;

revoke all on function public.directory_save_profile(jsonb, jsonb, jsonb) from public, anonymous;
grant execute on function public.directory_save_profile(jsonb, jsonb, jsonb) to authenticated;

-- Return private contact fields only to the authenticated profile owner.
create or replace function public.directory_my_profile()
returns table (
  id uuid,
  display_name text,
  category text,
  description text,
  avatar_url text,
  city text,
  neighbourhood text,
  service_area text,
  website_url text,
  social_url text,
  social_platform text,
  social_handle text,
  contact_phone text,
  whatsapp_phone text,
  contact_visibility text
)
language sql
stable
security definer
set search_path = public, pg_temp
as $
  select
    p.id, p.display_name, p.category, p.description, p.avatar_url,
    p.city, p.neighbourhood, p.service_area, p.website_url, p.social_url,
    p.social_platform, p.social_handle, p.contact_phone, p.whatsapp_phone,
    p.contact_visibility
  from public.directory_profiles p
  where p.user_id = auth.user_id()
  limit 1;
$;

revoke all on function public.directory_my_profile() from public, anonymous;
grant execute on function public.directory_my_profile() to authenticated;
),
  whatsapp_phone text check (whatsapp_phone is null or whatsapp_phone ~ '^[+0-9() .-]{6,40}
  contact_visibility text not null default 'in_app'
    check (contact_visibility in ('in_app', 'public')),
  moderation_status text not null default 'pending'
    check (moderation_status in ('pending', 'approved', 'rejected', 'suspended')),
  is_verified boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.directory_private_locations (
  profile_id uuid primary key references public.directory_profiles(id) on delete cascade,
  user_id text not null default (auth.user_id()),
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  private_address text check (private_address is null or char_length(private_address) <= 240),
  updated_at timestamptz not null default now()
);

create table if not exists public.directory_services (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.directory_profiles(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 2 and 100),
  category text not null check (char_length(trim(category)) between 2 and 60),
  description text not null default '' check (char_length(description) <= 800),
  search_terms text[] not null default '{}',
  price_type text not null default 'negotiable'
    check (price_type in ('fixed', 'range', 'negotiable')),
  price_min numeric(12,2),
  price_max numeric(12,2),
  currency_code char(3) not null default 'XOF',
  moderation_status text not null default 'pending'
    check (moderation_status in ('pending', 'approved', 'rejected', 'suspended')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint directory_service_price_valid check (
    (price_type = 'negotiable' and price_min is null and price_max is null)
    or (price_type = 'fixed' and price_min is not null and price_min >= 0 and price_max = price_min)
    or (price_type = 'range' and price_min is not null and price_max is not null and price_min >= 0 and price_max >= price_min)
  )
);

create table if not exists public.directory_reports (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.directory_profiles(id) on delete cascade,
  service_id uuid references public.directory_services(id) on delete set null,
  reporter_user_id text not null default (auth.user_id()),
  reason text not null check (reason in ('spam', 'fraud', 'incorrect', 'abuse', 'other')),
  details text not null default '' check (char_length(details) <= 1000),
  moderation_status text not null default 'pending'
    check (moderation_status in ('pending', 'reviewed', 'dismissed', 'actioned')),
  created_at timestamptz not null default now()
);

create index if not exists directory_profiles_public_idx
  on public.directory_profiles (moderation_status, is_active, city, category);
create index if not exists directory_services_public_idx
  on public.directory_services (moderation_status, is_active, category);
create index if not exists directory_services_search_terms_idx
  on public.directory_services using gin (search_terms);
create index if not exists directory_reports_pending_idx
  on public.directory_reports (moderation_status, created_at desc);

create or replace function public.directory_set_updated_at()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.directory_protect_profile_moderation()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if (
    new.moderation_status is distinct from old.moderation_status
    or new.is_verified is distinct from old.is_verified
  ) and not public.is_directory_admin() then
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
     and not public.is_directory_admin() then
    raise exception 'Only directory moderators may change service moderation status'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists directory_profiles_updated_at on public.directory_profiles;
create trigger directory_profiles_updated_at
before update on public.directory_profiles
for each row execute function public.directory_set_updated_at();

drop trigger if exists directory_locations_updated_at on public.directory_private_locations;
create trigger directory_locations_updated_at
before update on public.directory_private_locations
for each row execute function public.directory_set_updated_at();

drop trigger if exists directory_services_updated_at on public.directory_services;
create trigger directory_services_updated_at
before update on public.directory_services
for each row execute function public.directory_set_updated_at();

drop trigger if exists directory_profiles_protect_moderation on public.directory_profiles;
create trigger directory_profiles_protect_moderation
before update on public.directory_profiles
for each row execute function public.directory_protect_profile_moderation();

drop trigger if exists directory_services_protect_moderation on public.directory_services;
create trigger directory_services_protect_moderation
before update on public.directory_services
for each row execute function public.directory_protect_service_moderation();

alter table public.directory_profiles enable row level security;
alter table public.directory_private_locations enable row level security;
alter table public.directory_services enable row level security;
alter table public.directory_reports enable row level security;
alter table public.directory_admins enable row level security;

drop policy if exists directory_profiles_read on public.directory_profiles;
create policy directory_profiles_read
on public.directory_profiles for select
to anonymous, authenticated
using (
  (moderation_status = 'approved' and is_active)
  or user_id = (select auth.user_id())
  or (select public.is_directory_admin())
);

drop policy if exists directory_profiles_insert_owner on public.directory_profiles;
create policy directory_profiles_insert_owner
on public.directory_profiles for insert
to authenticated
with check (
  user_id = (select auth.user_id())
  and moderation_status = 'pending'
  and is_verified = false
);

drop policy if exists directory_profiles_update_owner on public.directory_profiles;
create policy directory_profiles_update_owner
on public.directory_profiles for update
to authenticated
using (user_id = (select auth.user_id()) or (select public.is_directory_admin()))
with check (user_id = (select auth.user_id()) or (select public.is_directory_admin()));

drop policy if exists directory_profiles_delete_owner on public.directory_profiles;
create policy directory_profiles_delete_owner
on public.directory_profiles for delete
to authenticated
using (user_id = (select auth.user_id()) or (select public.is_directory_admin()));

drop policy if exists directory_locations_owner on public.directory_private_locations;
create policy directory_locations_owner
on public.directory_private_locations for all
to authenticated
using (
  (
    user_id = (select auth.user_id())
    and exists (
      select 1 from public.directory_profiles p
      where p.id = profile_id and p.user_id = (select auth.user_id())
    )
  )
  or (select public.is_directory_admin())
)
with check (
  (
    user_id = (select auth.user_id())
    and exists (
      select 1 from public.directory_profiles p
      where p.id = profile_id and p.user_id = (select auth.user_id())
    )
  )
  or (select public.is_directory_admin())
);

drop policy if exists directory_services_read on public.directory_services;
create policy directory_services_read
on public.directory_services for select
to anonymous, authenticated
using (
  (
    moderation_status = 'approved'
    and is_active
    and exists (
      select 1 from public.directory_profiles p
      where p.id = profile_id
        and p.moderation_status = 'approved'
        and p.is_active = true
    )
  )
  or exists (
    select 1 from public.directory_profiles p
    where p.id = profile_id and p.user_id = (select auth.user_id())
  )
  or (select public.is_directory_admin())
);

drop policy if exists directory_services_insert_owner on public.directory_services;
create policy directory_services_insert_owner
on public.directory_services for insert
to authenticated
with check (
  moderation_status = 'pending'
  and exists (
    select 1 from public.directory_profiles p
    where p.id = profile_id and p.user_id = (select auth.user_id())
  )
);

drop policy if exists directory_services_update_owner on public.directory_services;
create policy directory_services_update_owner
on public.directory_services for update
to authenticated
using (
  exists (
    select 1 from public.directory_profiles p
    where p.id = profile_id and p.user_id = (select auth.user_id())
  )
  or (select public.is_directory_admin())
)
with check (
  exists (
    select 1 from public.directory_profiles p
    where p.id = profile_id and p.user_id = (select auth.user_id())
  )
  or (select public.is_directory_admin())
);

drop policy if exists directory_services_delete_owner on public.directory_services;
create policy directory_services_delete_owner
on public.directory_services for delete
to authenticated
using (
  exists (
    select 1 from public.directory_profiles p
    where p.id = profile_id and p.user_id = (select auth.user_id())
  )
  or (select public.is_directory_admin())
);

drop policy if exists directory_reports_insert_own on public.directory_reports;
create policy directory_reports_insert_own
on public.directory_reports for insert
to authenticated
with check (
  reporter_user_id = (select auth.user_id())
  and moderation_status = 'pending'
);

drop policy if exists directory_reports_admin_read on public.directory_reports;
create policy directory_reports_admin_read
on public.directory_reports for select
to authenticated
using ((select public.is_directory_admin()));

drop policy if exists directory_reports_admin_update on public.directory_reports;
create policy directory_reports_admin_update
on public.directory_reports for update
to authenticated
using ((select public.is_directory_admin()))
with check ((select public.is_directory_admin()));

-- Public views intentionally omit exact coordinates and private contact details.
-- These public views use the migration owner to read the base tables. They
-- explicitly filter approved rows and project only fields safe for public display.
create or replace view public.directory_public_profiles
as
select
  id,
  display_name,
  category,
  description,
  avatar_url,
  city,
  neighbourhood,
  service_area,
  website_url,
  social_url,
  social_platform,
  social_handle,
  case when contact_visibility = 'public' then contact_phone else null end as contact_phone,
  case when contact_visibility = 'public' then whatsapp_phone else null end as whatsapp_phone,
  is_verified,
  created_at
from public.directory_profiles
where moderation_status = 'approved' and is_active = true;

create or replace view public.directory_public_services
as
select
  s.id,
  s.profile_id,
  s.title,
  s.category,
  s.description,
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
  p.is_verified
from public.directory_services s
join public.directory_profiles p on p.id = s.profile_id
where s.moderation_status = 'approved'
  and s.is_active = true
  and p.moderation_status = 'approved'
  and p.is_active = true;

-- Remove inherited/default grants before adding the narrow permissions below.
revoke all on public.directory_profiles from public, anonymous, authenticated;
revoke all on public.directory_private_locations from public, anonymous, authenticated;
revoke all on public.directory_services from public, anonymous, authenticated;
revoke all on public.directory_reports from public, anonymous, authenticated;
revoke all on public.directory_admins from public, anonymous, authenticated;
revoke all on public.directory_public_profiles from public, anonymous, authenticated;
revoke all on public.directory_public_services from public, anonymous, authenticated;

-- No direct anonymous access to base profile tables. Phone fields are excluded
-- from authenticated column-level SELECT grants; public views reveal them only
-- when the profile owner explicitly selects public contact visibility.
grant select (
  id, user_id, display_name, category, description, avatar_url, city,
  neighbourhood, service_area, website_url, social_url, social_platform, social_handle, contact_visibility,
  moderation_status, is_verified, is_active, created_at, updated_at
) on public.directory_profiles to authenticated;
grant insert (
  display_name, category, description, avatar_url, city, neighbourhood,
  service_area, website_url, social_url, social_platform, social_handle, contact_phone, whatsapp_phone,
  contact_visibility
) on public.directory_profiles to authenticated;
grant update (
  display_name, category, description, avatar_url, city, neighbourhood,
  service_area, website_url, social_url, social_platform, social_handle, contact_phone, whatsapp_phone,
  contact_visibility
) on public.directory_profiles to authenticated;
grant delete on public.directory_profiles to authenticated;

grant select on public.directory_services to authenticated;
grant insert (
  profile_id, title, category, description, search_terms, price_type, price_min,
  price_max, currency_code
) on public.directory_services to authenticated;
grant update (
  title, category, description, search_terms, price_type, price_min, price_max,
  currency_code, is_active
) on public.directory_services to authenticated;
grant delete on public.directory_services to authenticated;

grant select (profile_id, user_id, latitude, longitude, private_address, updated_at)
  on public.directory_private_locations to authenticated;
grant insert (profile_id, latitude, longitude, private_address)
  on public.directory_private_locations to authenticated;
grant update (latitude, longitude, private_address)
  on public.directory_private_locations to authenticated;
grant delete on public.directory_private_locations to authenticated;

grant insert (profile_id, service_id, reason, details)
  on public.directory_reports to authenticated;
grant select on public.directory_reports to authenticated;
grant update (moderation_status) on public.directory_reports to authenticated;

grant select on public.directory_public_profiles, public.directory_public_services
  to anonymous, authenticated;
grant execute on function public.is_directory_admin()
  to anonymous, authenticated;

-- Search only approved, active listings. Exact provider coordinates are used
-- only to sort results and are never returned; callers receive a coarse band.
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
  distance_band text
)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $
begin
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
      case
        when viewer_lat is null or viewer_lon is null or loc.latitude is null then null
        else 6371.0 * 2.0 * asin(sqrt(least(1.0,
          power(sin(radians(loc.latitude - viewer_lat) / 2.0), 2)
          + cos(radians(viewer_lat)) * cos(radians(loc.latitude))
          * power(sin(radians(loc.longitude - viewer_lon) / 2.0), 2)
        )))
      end as distance_km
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
    end
  from candidates c
  order by c.distance_km nulls last, c.service_title
  limit least(greatest(coalesce(limit_count, 50), 1), 100);
end;
$;

revoke all on function public.directory_search_services(text, double precision, double precision, integer)
  from public;
grant execute on function public.directory_search_services(text, double precision, double precision, integer)
  to anonymous, authenticated;

-- Save a member profile, private location and all service cards atomically.
-- This function runs as the caller so table grants and RLS policies remain active.
create or replace function public.directory_save_profile(
  profile_payload jsonb,
  location_payload jsonb,
  services_payload jsonb
)
returns uuid
language plpgsql
security invoker
set search_path = public, pg_temp
as $
declare
  current_user_id text := auth.user_id();
  saved_profile_id uuid;
  service_item jsonb;
begin
  if current_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if services_payload is null
     or jsonb_typeof(services_payload) <> 'array'
     or jsonb_array_length(services_payload) < 1
     or jsonb_array_length(services_payload) > 9 then
    raise exception 'Submit between 1 and 9 services' using errcode = '22023';
  end if;

  insert into public.directory_profiles (
    display_name, category, description, avatar_url, city, neighbourhood,
    service_area, website_url, social_url, social_platform, social_handle,
    contact_phone, whatsapp_phone, contact_visibility
  ) values (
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
    coalesce(profile_payload->>'contact_visibility', 'in_app')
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
    contact_visibility = excluded.contact_visibility
  returning id into saved_profile_id;

  insert into public.directory_private_locations (
    profile_id, latitude, longitude, private_address
  ) values (
    saved_profile_id,
    (location_payload->>'latitude')::double precision,
    (location_payload->>'longitude')::double precision,
    nullif(location_payload->>'private_address', '')
  )
  on conflict (profile_id) do update set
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
$;

revoke all on function public.directory_save_profile(jsonb, jsonb, jsonb) from public, anonymous;
grant execute on function public.directory_save_profile(jsonb, jsonb, jsonb) to authenticated;

-- Return private contact fields only to the authenticated profile owner.
create or replace function public.directory_my_profile()
returns table (
  id uuid,
  display_name text,
  category text,
  description text,
  avatar_url text,
  city text,
  neighbourhood text,
  service_area text,
  website_url text,
  social_url text,
  social_platform text,
  social_handle text,
  contact_phone text,
  whatsapp_phone text,
  contact_visibility text
)
language sql
stable
security definer
set search_path = public, pg_temp
as $
  select
    p.id, p.display_name, p.category, p.description, p.avatar_url,
    p.city, p.neighbourhood, p.service_area, p.website_url, p.social_url,
    p.social_platform, p.social_handle, p.contact_phone, p.whatsapp_phone,
    p.contact_visibility
  from public.directory_profiles p
  where p.user_id = auth.user_id()
  limit 1;
$;

revoke all on function public.directory_my_profile() from public, anonymous;
grant execute on function public.directory_my_profile() to authenticated;
),
  contact_visibility text not null default 'in_app'
    check (contact_visibility in ('in_app', 'public')),
  moderation_status text not null default 'pending'
    check (moderation_status in ('pending', 'approved', 'rejected', 'suspended')),
  is_verified boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.directory_private_locations (
  profile_id uuid primary key references public.directory_profiles(id) on delete cascade,
  user_id text not null default (auth.user_id()),
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  private_address text check (private_address is null or char_length(private_address) <= 240),
  updated_at timestamptz not null default now()
);

create table if not exists public.directory_services (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.directory_profiles(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 2 and 100),
  category text not null check (char_length(trim(category)) between 2 and 60),
  description text not null default '' check (char_length(description) <= 800),
  search_terms text[] not null default '{}',
  price_type text not null default 'negotiable'
    check (price_type in ('fixed', 'range', 'negotiable')),
  price_min numeric(12,2),
  price_max numeric(12,2),
  currency_code char(3) not null default 'XOF',
  moderation_status text not null default 'pending'
    check (moderation_status in ('pending', 'approved', 'rejected', 'suspended')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint directory_service_price_valid check (
    (price_type = 'negotiable' and price_min is null and price_max is null)
    or (price_type = 'fixed' and price_min is not null and price_min >= 0 and price_max = price_min)
    or (price_type = 'range' and price_min is not null and price_max is not null and price_min >= 0 and price_max >= price_min)
  )
);

create table if not exists public.directory_reports (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.directory_profiles(id) on delete cascade,
  service_id uuid references public.directory_services(id) on delete set null,
  reporter_user_id text not null default (auth.user_id()),
  reason text not null check (reason in ('spam', 'fraud', 'incorrect', 'abuse', 'other')),
  details text not null default '' check (char_length(details) <= 1000),
  moderation_status text not null default 'pending'
    check (moderation_status in ('pending', 'reviewed', 'dismissed', 'actioned')),
  created_at timestamptz not null default now()
);

create index if not exists directory_profiles_public_idx
  on public.directory_profiles (moderation_status, is_active, city, category);
create index if not exists directory_services_public_idx
  on public.directory_services (moderation_status, is_active, category);
create index if not exists directory_services_search_terms_idx
  on public.directory_services using gin (search_terms);
create index if not exists directory_reports_pending_idx
  on public.directory_reports (moderation_status, created_at desc);

create or replace function public.directory_set_updated_at()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.directory_protect_profile_moderation()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if (
    new.moderation_status is distinct from old.moderation_status
    or new.is_verified is distinct from old.is_verified
  ) and not public.is_directory_admin() then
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
     and not public.is_directory_admin() then
    raise exception 'Only directory moderators may change service moderation status'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists directory_profiles_updated_at on public.directory_profiles;
create trigger directory_profiles_updated_at
before update on public.directory_profiles
for each row execute function public.directory_set_updated_at();

drop trigger if exists directory_locations_updated_at on public.directory_private_locations;
create trigger directory_locations_updated_at
before update on public.directory_private_locations
for each row execute function public.directory_set_updated_at();

drop trigger if exists directory_services_updated_at on public.directory_services;
create trigger directory_services_updated_at
before update on public.directory_services
for each row execute function public.directory_set_updated_at();

drop trigger if exists directory_profiles_protect_moderation on public.directory_profiles;
create trigger directory_profiles_protect_moderation
before update on public.directory_profiles
for each row execute function public.directory_protect_profile_moderation();

drop trigger if exists directory_services_protect_moderation on public.directory_services;
create trigger directory_services_protect_moderation
before update on public.directory_services
for each row execute function public.directory_protect_service_moderation();

alter table public.directory_profiles enable row level security;
alter table public.directory_private_locations enable row level security;
alter table public.directory_services enable row level security;
alter table public.directory_reports enable row level security;
alter table public.directory_admins enable row level security;

drop policy if exists directory_profiles_read on public.directory_profiles;
create policy directory_profiles_read
on public.directory_profiles for select
to anonymous, authenticated
using (
  (moderation_status = 'approved' and is_active)
  or user_id = (select auth.user_id())
  or (select public.is_directory_admin())
);

drop policy if exists directory_profiles_insert_owner on public.directory_profiles;
create policy directory_profiles_insert_owner
on public.directory_profiles for insert
to authenticated
with check (
  user_id = (select auth.user_id())
  and moderation_status = 'pending'
  and is_verified = false
);

drop policy if exists directory_profiles_update_owner on public.directory_profiles;
create policy directory_profiles_update_owner
on public.directory_profiles for update
to authenticated
using (user_id = (select auth.user_id()) or (select public.is_directory_admin()))
with check (user_id = (select auth.user_id()) or (select public.is_directory_admin()));

drop policy if exists directory_profiles_delete_owner on public.directory_profiles;
create policy directory_profiles_delete_owner
on public.directory_profiles for delete
to authenticated
using (user_id = (select auth.user_id()) or (select public.is_directory_admin()));

drop policy if exists directory_locations_owner on public.directory_private_locations;
create policy directory_locations_owner
on public.directory_private_locations for all
to authenticated
using (
  (
    user_id = (select auth.user_id())
    and exists (
      select 1 from public.directory_profiles p
      where p.id = profile_id and p.user_id = (select auth.user_id())
    )
  )
  or (select public.is_directory_admin())
)
with check (
  (
    user_id = (select auth.user_id())
    and exists (
      select 1 from public.directory_profiles p
      where p.id = profile_id and p.user_id = (select auth.user_id())
    )
  )
  or (select public.is_directory_admin())
);

drop policy if exists directory_services_read on public.directory_services;
create policy directory_services_read
on public.directory_services for select
to anonymous, authenticated
using (
  (
    moderation_status = 'approved'
    and is_active
    and exists (
      select 1 from public.directory_profiles p
      where p.id = profile_id
        and p.moderation_status = 'approved'
        and p.is_active = true
    )
  )
  or exists (
    select 1 from public.directory_profiles p
    where p.id = profile_id and p.user_id = (select auth.user_id())
  )
  or (select public.is_directory_admin())
);

drop policy if exists directory_services_insert_owner on public.directory_services;
create policy directory_services_insert_owner
on public.directory_services for insert
to authenticated
with check (
  moderation_status = 'pending'
  and exists (
    select 1 from public.directory_profiles p
    where p.id = profile_id and p.user_id = (select auth.user_id())
  )
);

drop policy if exists directory_services_update_owner on public.directory_services;
create policy directory_services_update_owner
on public.directory_services for update
to authenticated
using (
  exists (
    select 1 from public.directory_profiles p
    where p.id = profile_id and p.user_id = (select auth.user_id())
  )
  or (select public.is_directory_admin())
)
with check (
  exists (
    select 1 from public.directory_profiles p
    where p.id = profile_id and p.user_id = (select auth.user_id())
  )
  or (select public.is_directory_admin())
);

drop policy if exists directory_services_delete_owner on public.directory_services;
create policy directory_services_delete_owner
on public.directory_services for delete
to authenticated
using (
  exists (
    select 1 from public.directory_profiles p
    where p.id = profile_id and p.user_id = (select auth.user_id())
  )
  or (select public.is_directory_admin())
);

drop policy if exists directory_reports_insert_own on public.directory_reports;
create policy directory_reports_insert_own
on public.directory_reports for insert
to authenticated
with check (
  reporter_user_id = (select auth.user_id())
  and moderation_status = 'pending'
);

drop policy if exists directory_reports_admin_read on public.directory_reports;
create policy directory_reports_admin_read
on public.directory_reports for select
to authenticated
using ((select public.is_directory_admin()));

drop policy if exists directory_reports_admin_update on public.directory_reports;
create policy directory_reports_admin_update
on public.directory_reports for update
to authenticated
using ((select public.is_directory_admin()))
with check ((select public.is_directory_admin()));

-- Public views intentionally omit exact coordinates and private contact details.
-- These public views use the migration owner to read the base tables. They
-- explicitly filter approved rows and project only fields safe for public display.
create or replace view public.directory_public_profiles
as
select
  id,
  display_name,
  category,
  description,
  avatar_url,
  city,
  neighbourhood,
  service_area,
  website_url,
  social_url,
  social_platform,
  social_handle,
  case when contact_visibility = 'public' then contact_phone else null end as contact_phone,
  case when contact_visibility = 'public' then whatsapp_phone else null end as whatsapp_phone,
  is_verified,
  created_at
from public.directory_profiles
where moderation_status = 'approved' and is_active = true;

create or replace view public.directory_public_services
as
select
  s.id,
  s.profile_id,
  s.title,
  s.category,
  s.description,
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
  p.is_verified
from public.directory_services s
join public.directory_profiles p on p.id = s.profile_id
where s.moderation_status = 'approved'
  and s.is_active = true
  and p.moderation_status = 'approved'
  and p.is_active = true;

-- Remove inherited/default grants before adding the narrow permissions below.
revoke all on public.directory_profiles from public, anonymous, authenticated;
revoke all on public.directory_private_locations from public, anonymous, authenticated;
revoke all on public.directory_services from public, anonymous, authenticated;
revoke all on public.directory_reports from public, anonymous, authenticated;
revoke all on public.directory_admins from public, anonymous, authenticated;
revoke all on public.directory_public_profiles from public, anonymous, authenticated;
revoke all on public.directory_public_services from public, anonymous, authenticated;

-- No direct anonymous access to base profile tables. Phone fields are excluded
-- from authenticated column-level SELECT grants; public views reveal them only
-- when the profile owner explicitly selects public contact visibility.
grant select (
  id, user_id, display_name, category, description, avatar_url, city,
  neighbourhood, service_area, website_url, social_url, social_platform, social_handle, contact_visibility,
  moderation_status, is_verified, is_active, created_at, updated_at
) on public.directory_profiles to authenticated;
grant insert (
  display_name, category, description, avatar_url, city, neighbourhood,
  service_area, website_url, social_url, social_platform, social_handle, contact_phone, whatsapp_phone,
  contact_visibility
) on public.directory_profiles to authenticated;
grant update (
  display_name, category, description, avatar_url, city, neighbourhood,
  service_area, website_url, social_url, social_platform, social_handle, contact_phone, whatsapp_phone,
  contact_visibility
) on public.directory_profiles to authenticated;
grant delete on public.directory_profiles to authenticated;

grant select on public.directory_services to authenticated;
grant insert (
  profile_id, title, category, description, search_terms, price_type, price_min,
  price_max, currency_code
) on public.directory_services to authenticated;
grant update (
  title, category, description, search_terms, price_type, price_min, price_max,
  currency_code, is_active
) on public.directory_services to authenticated;
grant delete on public.directory_services to authenticated;

grant select (profile_id, user_id, latitude, longitude, private_address, updated_at)
  on public.directory_private_locations to authenticated;
grant insert (profile_id, latitude, longitude, private_address)
  on public.directory_private_locations to authenticated;
grant update (latitude, longitude, private_address)
  on public.directory_private_locations to authenticated;
grant delete on public.directory_private_locations to authenticated;

grant insert (profile_id, service_id, reason, details)
  on public.directory_reports to authenticated;
grant select on public.directory_reports to authenticated;
grant update (moderation_status) on public.directory_reports to authenticated;

grant select on public.directory_public_profiles, public.directory_public_services
  to anonymous, authenticated;
grant execute on function public.is_directory_admin()
  to anonymous, authenticated;

-- Search only approved, active listings. Exact provider coordinates are used
-- only to sort results and are never returned; callers receive a coarse band.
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
  distance_band text
)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $
begin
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
      case
        when viewer_lat is null or viewer_lon is null or loc.latitude is null then null
        else 6371.0 * 2.0 * asin(sqrt(least(1.0,
          power(sin(radians(loc.latitude - viewer_lat) / 2.0), 2)
          + cos(radians(viewer_lat)) * cos(radians(loc.latitude))
          * power(sin(radians(loc.longitude - viewer_lon) / 2.0), 2)
        )))
      end as distance_km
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
    end
  from candidates c
  order by c.distance_km nulls last, c.service_title
  limit least(greatest(coalesce(limit_count, 50), 1), 100);
end;
$;

revoke all on function public.directory_search_services(text, double precision, double precision, integer)
  from public;
grant execute on function public.directory_search_services(text, double precision, double precision, integer)
  to anonymous, authenticated;

-- Save a member profile, private location and all service cards atomically.
-- This function runs as the caller so table grants and RLS policies remain active.
create or replace function public.directory_save_profile(
  profile_payload jsonb,
  location_payload jsonb,
  services_payload jsonb
)
returns uuid
language plpgsql
security invoker
set search_path = public, pg_temp
as $
declare
  current_user_id text := auth.user_id();
  saved_profile_id uuid;
  service_item jsonb;
begin
  if current_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if services_payload is null
     or jsonb_typeof(services_payload) <> 'array'
     or jsonb_array_length(services_payload) < 1
     or jsonb_array_length(services_payload) > 9 then
    raise exception 'Submit between 1 and 9 services' using errcode = '22023';
  end if;

  insert into public.directory_profiles (
    display_name, category, description, avatar_url, city, neighbourhood,
    service_area, website_url, social_url, social_platform, social_handle,
    contact_phone, whatsapp_phone, contact_visibility
  ) values (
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
    coalesce(profile_payload->>'contact_visibility', 'in_app')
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
    contact_visibility = excluded.contact_visibility
  returning id into saved_profile_id;

  insert into public.directory_private_locations (
    profile_id, latitude, longitude, private_address
  ) values (
    saved_profile_id,
    (location_payload->>'latitude')::double precision,
    (location_payload->>'longitude')::double precision,
    nullif(location_payload->>'private_address', '')
  )
  on conflict (profile_id) do update set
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
$;

revoke all on function public.directory_save_profile(jsonb, jsonb, jsonb) from public, anonymous;
grant execute on function public.directory_save_profile(jsonb, jsonb, jsonb) to authenticated;

-- Return private contact fields only to the authenticated profile owner.
create or replace function public.directory_my_profile()
returns table (
  id uuid,
  display_name text,
  category text,
  description text,
  avatar_url text,
  city text,
  neighbourhood text,
  service_area text,
  website_url text,
  social_url text,
  social_platform text,
  social_handle text,
  contact_phone text,
  whatsapp_phone text,
  contact_visibility text
)
language sql
stable
security definer
set search_path = public, pg_temp
as $
  select
    p.id, p.display_name, p.category, p.description, p.avatar_url,
    p.city, p.neighbourhood, p.service_area, p.website_url, p.social_url,
    p.social_platform, p.social_handle, p.contact_phone, p.whatsapp_phone,
    p.contact_visibility
  from public.directory_profiles p
  where p.user_id = auth.user_id()
  limit 1;
$;

revoke all on function public.directory_my_profile() from public, anonymous;
grant execute on function public.directory_my_profile() to authenticated;
