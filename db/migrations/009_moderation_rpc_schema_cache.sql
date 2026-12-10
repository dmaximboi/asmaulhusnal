-- Recreate moderator list RPCs and bump the PostgREST schema cache.
-- Production Data API 404s (PGRST202) mean these functions were never
-- applied, or the cache still has the old schema.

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

notify pgrst, 'reload schema';
