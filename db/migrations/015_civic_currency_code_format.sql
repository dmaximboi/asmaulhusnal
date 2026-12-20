-- Civic international currency-code validation.
-- Apply after the existing Civic directory, moderation, billing and notification migrations.
-- The client selector is populated from Intl's supported ISO currency codes;
-- this database constraint prevents malformed values from direct API callers.
do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'directory_services_currency_code_format'
      and conrelid = 'public.directory_services'::regclass
  ) then
    alter table public.directory_services
      add constraint directory_services_currency_code_format
      check (btrim(currency_code::text) ~ '^[A-Z]{3}$') not valid;
  end if;
end
$$;

alter table public.directory_services
  validate constraint directory_services_currency_code_format;
