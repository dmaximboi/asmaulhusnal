# Civic security notes

This document records the controls implemented in the Civic feature branch and the controls that still require provider configuration or a separate review.

## Implemented in this branch

- Civic work-post creation verifies Neon Auth JWTs using the configured issuer, audience, EdDSA algorithm, key ID and JWKS signature.
- Bachs checkout and billing portal endpoints validate the same server-side Neon Auth token. Bachs keys remain server-only.
- Bachs webhook signature validation uses the raw request body, HMAC-SHA256, a five-minute timestamp tolerance and constant-time signature comparison.
- Bachs subscription webhook events are deduplicated and older subscription events cannot overwrite newer state.
- The exact configured Civic recurring product ID and metadata are checked before a webhook can grant Civic access.
- The combined two-free-listing quota is enforced inside PostgreSQL under a per-user advisory transaction lock; work-post creation also has a server-side rate limit.
- Listing image uploads retain JWT verification, MIME/size restrictions and shared quota checks.
- Work-post, application, subscription, social-link, analytics and rate-limit tables are not directly accessible to anonymous or authenticated Data API roles; access is through restricted server routes or SECURITY DEFINER RPCs.
- Listing reports use owner-checked RPCs. Reported-listing deletion is moderator-only and is written to an audit log.
- Social profile URLs are HTTPS-only, and the database permits at most one link per platform per profile.
- Public map coordinates remain rounded; exact coordinates and private addresses are returned only to the profile owner or moderators.
- The application CSP and CORS allowlists remain in place.

## Provider-owned controls

Civic delegates passwords, credential storage, OAuth state/PKCE, session issuance and token signing to Neon Auth. The application does not store passwords, so adding Argon2/bcrypt in Civic itself would be the wrong layer. Configure MFA, password policy, account recovery, session lifetime and refresh-token rotation in Neon Auth where supported by the project plan and provider configuration. Confirm the exact Neon Auth controls before claiming MFA is mandatory.

## Still required before production

- Reconcile the production schema with the migration chain before enabling paid Civic entitlements. The production inspection on 20 December 2026 found the push tables from migrations 011 and 013, but did not find `civic_subscriptions`, `civic_bachs_webhook_events` or `civic_age_attestations`; migrations 010 and 016 therefore remain unverified and the billing/age-gate endpoints must not be treated as live until they are applied and checked. Do not replay migrations blindly: inspect existing objects and run the SQL smoke tests first.
- Confirm the Vercel production/preview environment variables for VAPID keys, Firebase service-account credentials and the Civic push cron secret before enabling nearby notifications.
- Configure a Bachs sandbox recurring product priced at USD 2.00/month, set the Bachs server environment variables and register the webhook endpoint. Complete a real sandbox subscription, renewal, failed-payment and cancellation test before live mode.
- Vercel environment inventory shows `DATABASE_URL`, `NEON_AUTH_BASE_URL`, `NEON_AUTH_JWKS_URL` and `NEON_DATA_API_URL` are each configured for both Production and Preview, without a separate preview override. Treat preview deployments as production-connected until a dedicated Neon QA branch and branch-scoped preview credentials are configured. Keep sandbox/live Bachs credentials and Neon database URLs separate.
- Perform a full browser and Android APK OAuth round-trip test, including session persistence, sign-out, expired-token handling and the open external browser tab. A tab remaining open after OAuth is not by itself proof of a compromised session.
- Run dependency/SCA, static analysis and dynamic security scans; review CSP reports, CSRF exposure, recovery flows, WAF/DDoS protections and operational alerting.
- Add retention and deletion policies for analytics, reports and payment metadata; test backup restoration and incident response.
- Confirm moderator allowlist entries and verify that every moderator action is audited.

Do not treat this checklist as a penetration test or a production security certification.

## Premium Adhan access controls

- The master recordings remain in the private `asma-premium-adhan` Neon Object Storage bucket.
- Full downloads require a valid Neon Auth bearer token, a verified email matching the submitted email, an existing Civic profile and an eligible Civic subscription state (`active`, unexpired `trialing`, or `past_due` within the three-day grace period).
- Ineligible, unknown and mismatched emails all return the same `email rejected` response.
- Free previews are byte-limited and the player stops after 40 seconds. Full recordings are streamed through the server; permanent storage URLs are not returned to the client.
- The Vercel runtime uses branch-scoped, read-only Neon Storage credentials. They must remain server-only.
- Android copies are stored under the app-private files directory; Windows and web copies are stored in IndexedDB.

## Civic profile and device-report privacy

- New or resubmitted profiles require a phone number and set it public by policy. The migration also publishes existing non-empty phone numbers; profiles without a phone number remain out of public search until updated.
- Gender, display name, profile image, public social links and approximate service area are public after profile approval. Email, exact GPS coordinates and private address remain private.
- Bug reports are stored in the admin report queue, not GitHub Issues. Device diagnostics are allowlisted and bounded; never collect tokens, passwords or exact location.
- Admin removal from Civic does not delete the underlying Neon Auth identity. Full identity deletion must use Neon Auth's supported administrative deletion flow.
