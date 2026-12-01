-- The moderator allowlist must grant only verified, unbanned Google accounts.
INSERT INTO public.directory_admin_email_allowlist (email)
VALUES
  ('moderator-verified@example.com'),
  ('moderator-unverified@example.com'),
  ('moderator-banned@example.com')
ON CONFLICT (email) DO NOTHING;

INSERT INTO neon_auth."user" (id, email, "emailVerified", banned)
VALUES
  ('11111111-1111-4111-8111-111111111111', 'moderator-verified@example.com', true, false),
  ('22222222-2222-4222-8222-222222222222', 'moderator-unverified@example.com', false, false),
  ('33333333-3333-4333-8333-333333333333', 'moderator-banned@example.com', true, true),
  ('44444444-4444-4444-8444-444444444444', 'ordinary-user@example.com', true, false);

SET ROLE authenticated;
SET request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';
DO $$
BEGIN
  IF public.is_directory_admin() IS NOT TRUE THEN
    RAISE EXCEPTION 'Verified, unbanned allowlisted Google account must be a moderator';
  END IF;
END;
$$;

SET request.jwt.claim.sub = '22222222-2222-4222-8222-222222222222';
DO $$
BEGIN
  IF public.is_directory_admin() IS NOT FALSE THEN
    RAISE EXCEPTION 'Unverified allowlisted email must not receive moderator access';
  END IF;
END;
$$;

SET request.jwt.claim.sub = '33333333-3333-4333-8333-333333333333';
DO $$
BEGIN
  IF public.is_directory_admin() IS NOT FALSE THEN
    RAISE EXCEPTION 'Banned allowlisted email must not receive moderator access';
  END IF;
END;
$$;

SET request.jwt.claim.sub = '44444444-4444-4444-8444-444444444444';
DO $$
BEGIN
  IF public.is_directory_admin() IS NOT FALSE THEN
    RAISE EXCEPTION 'A verified Google account that is not on the owner allowlist must remain an ordinary Civic user';
  END IF;
END;
$$;

DO $$
BEGIN
  IF has_table_privilege(current_user, 'public.directory_admin_email_allowlist', 'SELECT') THEN
    RAISE EXCEPTION 'Authenticated users must not read the moderator allowlist table';
  END IF;
END;
$$;
RESET ROLE;

SELECT 'Civic moderator email allowlist checks passed.' AS result;
