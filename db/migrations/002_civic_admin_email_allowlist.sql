-- Grant moderator access only when the owner has already inserted that email on Neon.
-- New Google accounts are ordinary Civic users. They never become moderators by default.
-- Banned or unverified accounts never match, even if the email was allowlisted.
-- The allowlist is not readable or writable through the public Data API.
create table if not exists public.directory_admin_email_allowlist (
  email text primary key check (email = lower(btrim(email)) and position('@' in email) > 1),
  created_at timestamptz not null default now()
);

alter table public.directory_admin_email_allowlist enable row level security;
revoke all on table public.directory_admin_email_allowlist from public;

-- Production moderator emails are inserted by the owner on Neon, not stored in git.

create or replace function public.is_directory_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select
    exists (
      select 1
      from public.directory_admins a
      where a.user_id = (select auth.user_id())
    )
    or exists (
      select 1
      from neon_auth."user" u
      join public.directory_admin_email_allowlist allowlist
        on allowlist.email = lower(u.email)
      where u.id::text = (select auth.user_id())
        and u."emailVerified" is true
        and coalesce(u.banned, false) is false
    );
$$;
