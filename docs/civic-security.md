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

- Confirm which migrations 010–013 are already applied to the production Neon database; apply only missing migrations in order, then apply migration 014 after its parent Civic schema is present. Verify the schema cache has reloaded. Configure and test Civic VAPID keys and the push-delivery cron secret before enabling nearby notifications.
- Configure a Bachs sandbox recurring product priced at USD 2.00/month, set the Bachs server environment variables and register the webhook endpoint. Complete a real sandbox subscription, renewal, failed-payment and cancellation test before live mode.
- Review Vercel environment separation for preview and production; keep sandbox/live Bachs credentials and Neon database URLs separate.
- Perform a full browser and Android APK OAuth round-trip test, including session persistence, sign-out, expired-token handling and the open external browser tab. A tab remaining open after OAuth is not by itself proof of a compromised session.
- Run dependency/SCA, static analysis and dynamic security scans; review CSP reports, CSRF exposure, recovery flows, WAF/DDoS protections and operational alerting.
- Add retention and deletion policies for analytics, reports and payment metadata; test backup restoration and incident response.
- Confirm moderator allowlist entries and verify that every moderator action is audited.

Do not treat this checklist as a penetration test or a production security certification.


## Work-post moderation update

Migration 014 adds a pending-by-default workflow for new work posts. Only approved posts are returned by the public work feed. Signed-in members can report an approved post; the server verifies the Neon Auth JWT and passes the verified account ID to a restricted database function. Moderators can inspect pending work posts and reports, see the owner/reporter email addresses, approve or reject posts, and delete a reported post. Deletions and moderation decisions are recorded in the Civic admin audit log.

The two-free-listing quota remains enforced by the database across service listings and work posts. The existing Bachs plan is USD 2/month; checkout amounts and product identifiers are server-controlled. No Bachs secret belongs in browser code, the APK, Git, or a chat message.

## Twenty-control review status

| Control | Current status |
| --- | --- |
| 1. MFA for administrators | Not confirmed/enforced by this application; must be configured and verified in Neon Auth or the identity provider. |
| 2. Password hashing | Delegated to Neon Auth; Civic currently uses Google sign-in and does not store passwords. |
| 3. Brute-force and credential-stuffing defence | Google handles credential checks; Civic has database-backed work-post, upload and work-report throttles (work reports are limited to 10 per account per 10 minutes). A separate custom OAuth-attempt limiter is not implemented. |
| 4. Session expiry and refresh | Session issuance is provider-managed. App-level session revocation across all devices still needs verification. |
| 5. Role and ownership checks | Implemented through moderator checks, owner-checked RPCs and server-verified JWTs. |
| 6. Account recovery | Provider-managed; recovery policy and alert behaviour still need verification. |
| 7. Hosted payment | Bachs hosted checkout is used; raw card data is not handled by Civic. |
| 8. Server-side price validation | Implemented: the server selects the configured product ID; the browser cannot set the amount. |
| 9. Payment idempotency | Webhook event IDs are deduplicated. Checkout-request idempotency still needs a provider-supported implementation and test. |
| 10. Webhook verification | Implemented: raw-body HMAC-SHA256, five-minute timestamp tolerance, constant-time comparison and event deduplication. |
| 11. 3-D Secure and fraud scoring | Provider-side settings have not yet been verified. |
| 12. Payment script integrity | CSP restricts scripts to the app origin; third-party script integrity monitoring is not implemented. |
| 13. Ledger and payout controls | Subscription entitlements and moderator audit events are stored. A financial ledger and dual-approval payout workflow are not part of Civic billing. |
| 14. HTTPS and HSTS | HTTPS is expected on Vercel and HSTS is configured in vercel.json. |
| 15. WAF and DDoS controls | Vercel provides edge protections, but project-specific WAF/DDoS policy and thresholds still need review. |
| 16. CSP and security headers | Implemented in Vercel headers and page CSP. |
| 17. Injection and input validation | Parameterised SQL, bounded fields, HTTPS URL validation and server-side input checks are used. |
| 18. CSRF | Civic API mutations use verified bearer tokens rather than ambient cookie authentication; a separate CSRF assessment is still required for the OAuth/browser return flow. |
| 19. SAST/DAST/SCA | Dependency audit and automated regression checks run in CI. A dedicated SAST/DAST scan has not been evidenced. |
| 20. Secrets, audit and backups | Bachs secrets are server environment variables; moderator actions are audited. Backup-restore drills and retention schedules still need operational verification. |

## Platform boundary

The web and Android clients are presentation surfaces, not security boundaries. The database and server routes enforce identity, role, ownership, quota, moderation and payment entitlements. Android WebView navigation and IPC restrictions remain in place, but a release APK still needs a physical-device OAuth/session test. A Chrome tab left open after the Android OAuth deep link returns does not itself invalidate the app session; it is a separate browser activity and should not be treated as a sign-out control.

This review is a status record, not a penetration test or a claim of full compliance. Items marked as pending must remain open until the provider setting or real-world test is evidenced.
