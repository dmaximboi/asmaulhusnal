-- Civic hardening checks: server-side quota and report write path.
DO $$
DECLARE
  i integer;
BEGIN
  FOR i IN 1..8 LOOP
    IF public.civic_consume_upload_quota((md5('user-test') || md5('user-test')), (md5('ip-test') || md5('ip-test'))) IS NOT TRUE THEN
      RAISE EXCEPTION 'The first eight user uploads should be allowed';
    END IF;
  END LOOP;
  IF public.civic_consume_upload_quota((md5('user-test') || md5('user-test')), (md5('ip-test') || md5('ip-test'))) IS NOT FALSE THEN
    RAISE EXCEPTION 'The ninth upload from one user must be denied';
  END IF;
  IF has_table_privilege('authenticated', 'public.directory_reports', 'INSERT')
     OR has_column_privilege('authenticated', 'public.directory_reports', 'profile_id', 'INSERT') THEN
    RAISE EXCEPTION 'Authenticated members must not insert reports directly';
  END IF;
END;
$$;
SELECT 'Civic security hardening checks passed.' AS result;
