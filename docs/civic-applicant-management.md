# Civic applicant management

The private applicant endpoint is `/api/civic-applicants`.

- GET `?workId=<uuid>` requires a valid Neon Auth bearer token and returns applicants only when the signed-in user owns that work post.
- POST accepts `workId`, `applicantUserId`, and one of `pending`, `shortlisted`, `accepted`, or `rejected`. Ownership is checked inside the update query.
- Applicant profile fields are read from the existing Civic profile. Phone and WhatsApp values are returned only when the applicant has set contact visibility to public.
- The endpoint does not expose private address or exact saved coordinates.

Apply `db/migrations/012_civic_applicant_management.sql` to the same Neon database after confirming migration 001 and the work-post tables are present. This migration adds application status tracking; it does not apply itself.
