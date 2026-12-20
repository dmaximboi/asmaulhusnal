# Civic nearby push notifications

Civic uses browser Web Push for alerts about new nearby work posts and service listings.

## Behaviour

- Default radius is fixed at 10 km.
- Work-post alerts and service-listing alerts are both enabled by default.
- Users can switch either alert type off in Civic.
- A user must be signed in, have a saved Civic location and grant browser notification permission.
- Only approved, active listings are queued.
- The listing owner is excluded.
- Only users with an active Web Push subscription are queued.
- Exact recipient coordinates are read from `directory_private_locations`; they are not exposed through the public directory.
- Delivery is processed by the Vercel Cron route once per minute. Queue claims use a short lease and PostgreSQL `SKIP LOCKED` so overlapping runs do not normally send the same queued item concurrently. Failed deliveries retry up to five times; expired subscriptions (HTTP 404/410) are removed.

## Vercel environment variables

Set these as server-side Vercel environment variables for the same environment as the Civic database:

- `CIVIC_VAPID_PUBLIC_KEY`: VAPID public key used by browser subscription.
- `CIVIC_VAPID_PRIVATE_KEY`: matching VAPID private key. Keep secret.
- `CIVIC_VAPID_SUBJECT`: contact URI, for example `mailto:admin@example.com`.
- `CIVIC_PUSH_CRON_SECRET`: a long random secret used to authenticate scheduled dispatch. Alternatively, Vercel's `CRON_SECRET` is accepted.
- Existing `DATABASE_URL`, `NEON_AUTH_BASE_URL` and `NEON_AUTH_JWKS_URL` are also required.

Generate a VAPID key pair locally with the project's `web-push` dependency:

```bash
npx web-push generate-vapid-keys
```

Copy the generated public and private keys into Vercel environment variables. Do not commit them or paste them into chat. Redeploy after changing environment variables.

## Bachs billing webhook

The Civic Bachs webhook endpoint is:

```text
https://asmaulhusnal.vercel.app/api/civic-bachs-webhook
```

In Bachs, create an **Account events** endpoint using JSON format and subscribe to:

- Customer subscription created
- Customer subscription updated
- Customer subscription deleted

Set `BACHS_API_URL=https://api.bachs.io` for production, or `https://sandbox-api.bachs.io` only for sandbox testing. Set `BACHS_WEBHOOK_SECRET` to the signing secret supplied for this webhook endpoint. The webhook verifies Bachs' HMAC signature and ignores unrelated event types.

## Database migration

Apply `db/migrations/011_civic_nearby_push_notifications.sql` to the correct Neon database after migrations 001–010. The migration creates private notification preferences, push subscriptions, a delivery queue, publication triggers and a safe queue-claim function.

The migration is tested in CI using `db/tests/civic_push_smoke.sql`. It has not been applied to the production Neon database merely by committing it to GitHub.

## Client support and verification

The user enables notifications from Civic in a supported HTTPS browser. The browser may reject permission requests unless they follow a direct user click. Private browsing, OS notification settings, battery restrictions and browser-specific push support can affect delivery.

The existing Capacitor Android WebView does not automatically gain browser Web Push support from this feature. Native Android push requires a separate native push integration (for example Firebase Cloud Messaging) and must not be described as enabled until implemented and device-tested.

Before production sign-off:
1. Apply migration 011 to the intended Neon database.
2. Configure VAPID and cron secrets in Vercel and redeploy.
3. Enable notifications from Civic in a supported browser.
4. Publish an approved work post and an approved service listing within 10 km of a test subscriber.
5. Verify delivery, click-through, preference opt-out, owner exclusion and no delivery to a subscriber outside 10 km.
