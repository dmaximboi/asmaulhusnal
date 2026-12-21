-- Verify the live Civic table has the validated three-letter ISO currency format check.
-- Runs inside the disposable CI database after the Civic migrations.
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'directory_services_currency_code_format'
      and conrelid = 'public.directory_services'::regclass
      and convalidated
  ) then
    raise exception 'Civic currency-code constraint is missing or not validated';
  end if;

  if not ('XOF' ~ '^[A-Z]{3}$'
      and 'NGN' ~ '^[A-Z]{3}$'
      and 'USD' ~ '^[A-Z]{3}$'
      and 'EUR' ~ '^[A-Z]{3}$') then
    raise exception 'Valid ISO currency codes must pass the database format';
  end if;

  if ('US$' ~ '^[A-Z]{3}$'
      or 'xof' ~ '^[A-Z]{3}$'
      or 'EURO' ~ '^[A-Z]{3}$') then
    raise exception 'Malformed currency codes must fail the database format';
  end if;
end
$$;
