-- Grant moderator access only to these explicitly approved, Google-verified accounts.
-- The allowlist is not readable or writable through the public Data API.
create table if not exists public.directory_admin_email_allowlist (
  email text primary key check (email = lower(btrim(email)) and position('@' in email) > 1),
  created_at timestamptz not null default now()
);

alter table public.directory_admin_email_allowlist enable row level security;
revoke all on table public.directory_admin_email_allowlist from public, anon, authenticated;

insert into public.directory_admin_email_allowlist (email)
values ('mztasmith@gmail.com'), ('dmaximboi@gmail.com')
on conflict (email) do nothing;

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
