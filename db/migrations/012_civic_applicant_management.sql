-- Civic applicant management.
-- Applications remain private: only the owner of the relevant work post may
-- read applicant profiles or update application status.

create table if not exists public.directory_work_applications (
  work_id uuid not null references public.directory_work_posts(id) on delete cascade,
  applicant_user_id text not null,
  created_at timestamptz not null default now(),
  primary key (work_id, applicant_user_id)
);

alter table public.directory_work_applications
  add column if not exists status text not null default 'pending'
  check (status in ('pending','shortlisted','accepted','rejected'));

alter table public.directory_work_applications
  add column if not exists updated_at timestamptz not null default now();

create index if not exists directory_work_applications_owner_status_idx
  on public.directory_work_applications(work_id,status,created_at desc);

create or replace function public.civic_touch_application_updated_at()
returns trigger language plpgsql set search_path=public,pg_temp as $$
begin
  new.updated_at=now();
  return new;
end;
$$;

drop trigger if exists civic_work_application_updated_at on public.directory_work_applications;
create trigger civic_work_application_updated_at
before update of status on public.directory_work_applications
for each row execute function public.civic_touch_application_updated_at();

notify pgrst,'reload schema';
