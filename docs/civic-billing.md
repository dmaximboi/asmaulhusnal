# Civic billing (Bachs)

Civic's monthly paid entitlement is driven by signed Bachs subscription and invoice webhooks. The browser never receives a Bachs secret key, and the browser return URL never activates a subscription. The browser never receives a Bachs secret key, and the browser return URL never activates a subscription.

## Bachs product setup

Create one recurring product in the Bachs Developer Portal:
- Name: Civic monthly
- Price: USD 2.00
- Billing cycle: every 1 month
- No free trial unless the product policy is deliberately changed.

Use the product ID from that product as `BACHS_CIVIC_MONTHLY_PRODUCT_ID`. Sandbox and live products have different IDs.

## Server environment variables

Set these in the Vercel project environment, never in Git or browser configuration:

- `BACHS_API_URL`: exactly `https://sandbox-api.bachs.io` for sandbox or `https://api.bachs.io` for live.
- `BACHS_API_KEY`: Bachs secret key with only the scopes needed for product checkout and customer portal sessions.
- `BACHS_CIVIC_MONTHLY_PRODUCT_ID`: the recurring USD 2/month product ID.
- `BACHS_WEBHOOK_SECRET`: signing secret for the webhook endpoint.
- `DATABASE_URL`: Neon server-side database connection string.
- `NEON_AUTH_BASE_URL` and `NEON_AUTH_JWKS_URL`: existing Neon Auth issuer and JWKS settings.
- Optional: `CIVIC_APP_URL`, `CIVIC_BILLING_SUCCESS_URL`, `CIVIC_BILLING_CANCEL_URL`.

Use separate sandbox credentials, product ID and webhook endpoint before going live.

**Payment-method limitation:** Bachs recurring subscriptions require a card that can be charged in USD. NGN cards, bank transfer and mobile money are documented for one-time payments, not recurring subscriptions. Do not promise local mobile-money support for Civic's monthly subscription unless Bachs confirms that support for the account and currency.

## Webhook endpoint

Register this public HTTPS URL in Bachs:

`https://asmaulhusnal.vercel.app/api/civic-bachs-webhook`

Subscribe to:
- `customer.subscription.created`
- `customer.subscription.updated`
- `customer.subscription.deleted`
- `invoice.paid`
- `invoice.payment_failed`

The handler verifies the V2 HMAC signature against the unparsed raw request body, rejects timestamps older than five minutes and deduplicates event IDs. Subscription events are checked against the exact Civic monthly product ID and metadata. `invoice.paid` extends the matching subscription period and restores `active`; `invoice.payment_failed` marks it `past_due`. Both invoice events match the already-linked subscription ID and cannot activate an unrelated product. Out-of-order events are ignored. Only `active`, `trialing` and `past_due` subscriptions within their current period grant paid listing access.

## Client endpoints

- `POST /api/civic-billing` with `{ "action": "subscribe" }` creates a hosted checkout for the fixed server-side product.
- `POST /api/civic-billing` with `{ "action": "portal" }` creates a customer billing portal session.
- `GET /api/civic-billing` returns the signed-in user's entitlement state.

The API validates the Neon Auth JWT against the configured issuer and JWKS before making billing changes.

## Database

Apply `db/migrations/010_civic_paid_listings_ratings_analytics.sql` after migrations 001–009. Do not manually grant subscription access from the browser or from the success URL. Webhook processing is the source of truth.
