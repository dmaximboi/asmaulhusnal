\set ON_ERROR_STOP on

-- Create a real member submission through the same owner-scoped RPC used by Civic.
SET ROLE authenticated;
SET request.jwt.claim.sub = 'civic-test-user';

SELECT public.directory_save_profile(
  '{
    "display_name":"Civic Test Member",
    "category":"Cook",
    "description":"Home cooking and kitchen services",
    "city":"Abidjan",
    "neighbourhood":"Yopougon",
    "service_area":"Yopougon",
    "contact_phone":"+2250700000000",
    "whatsapp_phone":"+2250700000000",
    "contact_visibility":"private"
  }'::jsonb,
  '{
    "latitude":5.321,
    "longitude":-4.081,
    "private_address":"Private test address"
  }'::jsonb,
  '[
    {
      "title":"Cook",
      "category":"Food",
      "description":"Kitchen meals",
      "search_terms":["kitchen","cook"],
      "price_type":"negotiable",
      "currency_code":"XOF"
    }
  ]'::jsonb
) AS profile_id \gset

DO $$
DECLARE
  member_count integer;
  member_status text;
BEGIN
  SELECT count(*), max(moderation_status)
    INTO member_count, member_status
  FROM public.directory_my_profile();

  IF member_count <> 1 OR member_status <> 'pending' THEN
    RAISE EXCEPTION 'Owner profile RPC did not return the pending profile';
  END IF;
END;
$$;

RESET ROLE;

-- Bootstrap the test member as a moderator, then exercise the protected queue.
INSERT INTO public.directory_admins (user_id)
VALUES ('civic-test-user')
ON CONFLICT DO NOTHING;

SET ROLE authenticated;
SET request.jwt.claim.sub = 'civic-test-user';

DO $$
DECLARE
  pending_count integer;
BEGIN
  SELECT count(*) INTO pending_count
  FROM public.directory_moderation_queue();

  IF pending_count <> 1 THEN
    RAISE EXCEPTION 'Moderator queue should contain the new pending profile';
  END IF;
END;
$$;

RESET ROLE;
INSERT INTO public.directory_admins (user_id)
VALUES ('civic-moderator')
ON CONFLICT (user_id) DO NOTHING;

SET ROLE authenticated;
SET request.jwt.claim.sub = 'civic-moderator';

SELECT public.directory_review_profile(
  :'profile_id'::uuid,
  'approved',
  true,
  'PostgreSQL migration smoke test'
);

SET request.jwt.claim.sub = 'civic-test-user';

SELECT public.directory_report_listing(
  :'profile_id'::uuid,
  'spam',
  'Approved listing report smoke test',
  (SELECT id FROM public.directory_services WHERE profile_id = :'profile_id'::uuid LIMIT 1)
);

DO $report$
DECLARE
  owned_profile uuid;
BEGIN
  SELECT id INTO owned_profile
  FROM public.directory_profiles
  WHERE user_id = auth.user_id();

  BEGIN
    PERFORM public.directory_report_listing(
      owned_profile,
      'spam',
      'This mismatched service must be rejected',
      gen_random_uuid()
    );
    RAISE EXCEPTION 'A service belonging to another or no listing must be rejected';
  EXCEPTION WHEN SQLSTATE '22023' THEN
    NULL;
  END;
END;
$report$;

DO $verify$
DECLARE
  member_status text;
  verified boolean;
BEGIN
  SELECT moderation_status, is_verified
    INTO member_status, verified
  FROM public.directory_my_profile();

  IF member_status <> 'approved' OR verified IS NOT TRUE THEN
    RAISE EXCEPTION 'Moderator review did not approve and verify the profile';
  END IF;
END;
$verify$;

RESET ROLE;

SET ROLE anonymous;
SET request.jwt.claim.sub = '';

DO $$
DECLARE
  result record;
BEGIN
  SELECT * INTO result
  FROM public.directory_search_services('kitchen', 5.321, -4.081, 50)
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Anonymous keyword search did not find the approved kitchen service';
  END IF;
  IF result.contact_phone IS NOT NULL OR result.whatsapp_phone IS NOT NULL THEN
    RAISE EXCEPTION 'Private contact details leaked into anonymous search';
  END IF;
  IF result.map_latitude <> 5.32 OR result.map_longitude <> -4.08 THEN
    RAISE EXCEPTION 'Public map coordinates were not rounded to the expected coarse location';
  END IF;
END;
$$;

RESET ROLE;
SET ROLE authenticated;
SET request.jwt.claim.sub = 'civic-test-user';

SELECT public.directory_save_profile(
  '{
    "display_name":"Civic Test Member",
    "category":"Cook",
    "description":"Updated kitchen services",
    "city":"Abidjan",
    "neighbourhood":"Yopougon",
    "service_area":"Yopougon",
    "contact_phone":"+2250700000000",
    "whatsapp_phone":"+2250700000000",
    "contact_visibility":"private"
  }'::jsonb,
  '{
    "latitude":5.321,
    "longitude":-4.081,
    "private_address":"Private test address"
  }'::jsonb,
  '[
    {
      "title":"Cook",
      "category":"Food",
      "description":"Kitchen meals",
      "search_terms":["kitchen","cook"],
      "price_type":"negotiable",
      "currency_code":"XOF"
    }
  ]'::jsonb
);

DO $$
DECLARE
  member_status text;
  verified boolean;
BEGIN
  SELECT moderation_status, is_verified
    INTO member_status, verified
  FROM public.directory_my_profile();

  IF member_status <> 'pending' OR verified IS TRUE THEN
    RAISE EXCEPTION 'Owner edits of an approved profile must return to pending and drop verification';
  END IF;
END;
$$;

RESET ROLE;

SET ROLE anonymous;
SET request.jwt.claim.sub = '';

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM public.directory_search_services('kitchen', 5.321, -4.081, 50)
  ) THEN
    RAISE EXCEPTION 'Edited listings must leave public search until they are reviewed again';
  END IF;
END;
$$;

RESET ROLE;

-- Private moderation fields must not be directly selectable by ordinary users.
SET ROLE authenticated;
SET request.jwt.claim.sub = 'civic-test-user';

DO $$
BEGIN
  BEGIN
    EXECUTE 'SELECT moderation_note FROM public.directory_services LIMIT 1';
    RAISE EXCEPTION 'Service moderation notes must not be directly readable';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;

  BEGIN
    EXECUTE 'SELECT contact_phone FROM public.directory_profiles LIMIT 1';
    RAISE EXCEPTION 'Profile phone numbers must not be directly readable';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;
END;
$$;

RESET ROLE;
