-- Smoke tests for Civic work-post moderation, reporting and report throttling.
DO $$
DECLARE
  test_work_id uuid;
  work_status text;
  report_count integer;
  i integer;
BEGIN
  INSERT INTO public.directory_work_posts(owner_user_id,title,description,city)
  VALUES('smoke-owner','Moderation smoke test','A test post for the Civic moderation migration.','Test City')
  RETURNING id INTO test_work_id;

  SELECT moderation_status INTO work_status
  FROM public.directory_work_posts WHERE id=test_work_id;
  IF work_status <> 'pending' THEN
    RAISE EXCEPTION 'New work posts must default to pending, got %',work_status;
  END IF;

  BEGIN
    PERFORM public.civic_report_work_post(test_work_id,'smoke-reporter','spam','Pending post should not be reportable.');
    RAISE EXCEPTION 'A pending work post was reportable';
  EXCEPTION WHEN SQLSTATE 'P0002' THEN
    NULL;
  END;

  UPDATE public.directory_work_posts
  SET moderation_status='approved'
  WHERE id=test_work_id;

  FOR i IN 1..10 LOOP
    PERFORM public.civic_report_work_post(test_work_id,'smoke-reporter','spam','Repeated smoke report.');
  END LOOP;

  BEGIN
    PERFORM public.civic_report_work_post(test_work_id,'smoke-reporter','spam','This eleventh report must be throttled.');
    RAISE EXCEPTION 'Work report rate limit did not trigger';
  EXCEPTION WHEN SQLSTATE 'P0001' THEN
    NULL;
  END;

  SELECT count(*) INTO report_count
  FROM public.civic_work_reports
  WHERE work_id=test_work_id AND reporter_user_id='smoke-reporter';
  IF report_count <> 1 THEN
    RAISE EXCEPTION 'Expected one deduplicated report, got %',report_count;
  END IF;

  BEGIN
    PERFORM public.civic_admin_work_queue();
    RAISE EXCEPTION 'Non-admin was able to read the work moderation queue';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;

  BEGIN
    PERFORM public.civic_admin_work_summary();
    RAISE EXCEPTION 'Non-admin was able to read work analytics';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;
END;
$$;
