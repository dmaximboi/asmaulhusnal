-- Profile photos are stored as ImageKit HTTPS URLs only. File size is enforced
-- in the /api/civic-image-upload function at 1 MB; the database rejects non-ImageKit URLs.
-- Ordinary Google accounts never become moderators. is_directory_admin() only
-- matches directory_admins.user_id or a verified, unbanned email that the owner
-- already inserted into directory_admin_email_allowlist on Neon.

alter table public.directory_profiles
  drop constraint if exists directory_profiles_avatar_url_check;

alter table public.directory_profiles
  add constraint directory_profiles_avatar_url_check
  check (
    avatar_url is null
    or (
      avatar_url ~ '^https://ik\.imagekit\.io/'
      and char_length(avatar_url) <= 400
    )
  );

comment on column public.directory_profiles.avatar_url is
  'HTTPS ImageKit URL only. Binary size is capped at 1 MB by civic-image-upload.';
