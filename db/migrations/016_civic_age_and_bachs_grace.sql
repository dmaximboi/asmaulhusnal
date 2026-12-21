-- Civic age attestation and three-day Bachs payment grace.
-- DOB is checked at submission but not retained; only the attestation timestamp is stored.
create table if not exists public.civic_age_attestations (
  user_id text primary key,
  confirmed_at timestamptz not null default now()
);
alter table public.civic_age_attestations enable row level security;
revoke all on public.civic_age_attestations from public, anonymous, authenticated;
create or replace function public.civic_confirm_age(date_of_birth date)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare member_id text := auth.user_id();
begin
  if member_id is null then raise exception 'Authentication required' using errcode='42501'; end if;
  if date_of_birth is null or date_of_birth > (current_date - interval '16 years')::date then
    raise exception 'Civic accounts must be at least 16 years old' using errcode='22023';
  end if;
  insert into public.civic_age_attestations(user_id,confirmed_at)
  values(member_id,now()) on conflict(user_id) do update set confirmed_at=excluded.confirmed_at;
end;
$$;
revoke all on function public.civic_confirm_age(date) from public,anonymous;
grant execute on function public.civic_confirm_age(date) to authenticated;
alter table public.civic_subscriptions add column if not exists past_due_since timestamptz;
create or replace function public.civic_user_has_paid_listing_access(target_user_id text)
returns boolean language sql stable security definer set search_path=public,pg_temp as $$
  select exists(select 1 from public.civic_subscriptions s where s.user_id=target_user_id and (
    (s.status in ('active','trialing') and s.current_period_end > now()) or
    (s.status='past_due' and s.past_due_since is not null and s.past_due_since > now()-interval '3 days')
  ));
$$;
revoke all on function public.civic_user_has_paid_listing_access(text) from public,anonymous,authenticated;
notify pgrst, 'reload schema';

-- Enforce age attestation in the shared quota guard so direct Data API calls
-- cannot bypass the age step when creating a service or work listing.
create or replace function public.civic_assert_listing_quota(target_user_id text)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare used_count integer;
begin
  if target_user_id is null or length(target_user_id)=0 then
    raise exception 'Authentication required' using errcode='42501';
  end if;
  if not exists(select 1 from public.civic_age_attestations a where a.user_id=target_user_id) then
    raise exception 'CIVIC_AGE_CONFIRMATION_REQUIRED: Civic accounts must be at least 16 years old' using errcode='42501';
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
