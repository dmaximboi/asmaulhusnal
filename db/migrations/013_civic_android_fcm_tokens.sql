-- Civic native Android FCM device registrations.
-- Apply after migration 011.
create table if not exists public.civic_fcm_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  token text not null unique,
  platform text not null default 'android' check (platform='android'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists civic_fcm_tokens_user_idx on public.civic_fcm_tokens(user_id);
alter table public.civic_fcm_tokens enable row level security;
revoke all on public.civic_fcm_tokens from public,anonymous,authenticated;
notify pgrst,'reload schema';
