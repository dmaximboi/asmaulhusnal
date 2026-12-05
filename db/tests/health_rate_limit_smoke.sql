-- Run after migration 007 on disposable PostgreSQL.
DO $$
DECLARE
  i integer;
  allowed boolean;
  key_hash text := repeat(md5('asma-health-smoke'), 2);
BEGIN
  FOR i IN 1..30 LOOP
    SELECT public.asma_consume_health_quota(key_hash) INTO allowed;
    IF allowed IS NOT TRUE THEN
      RAISE EXCEPTION 'Health quota blocked request % before the 30-request limit', i;
    END IF;
  END LOOP;

  SELECT public.asma_consume_health_quota(key_hash) INTO allowed;
  IF allowed IS NOT FALSE THEN
    RAISE EXCEPTION 'Health quota did not block request 31';
  END IF;
END;
$$;

DO $$
BEGIN
  IF has_table_privilege('anonymous', 'public.asma_health_rate_limits', 'SELECT')
     OR has_table_privilege('authenticated', 'public.asma_health_rate_limits', 'SELECT')
     OR has_function_privilege('anonymous', 'public.asma_consume_health_quota(text)', 'EXECUTE')
     OR has_function_privilege('authenticated', 'public.asma_consume_health_quota(text)', 'EXECUTE') THEN
    RAISE EXCEPTION 'Public roles must not read or execute the private health quota store';
  END IF;
END;
$$;
