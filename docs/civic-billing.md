# Civic billing (Bachs)

Civic's monthly paid entitlement is driven by signed Bachs subscription and invoice webhooks. The browser never receives a Bachs secret key, and the browser return URL never activates a subscription.

## Bachs product setup

Create one recurring product in the Bachs Developer Portal:
- Name: Civic monthly
- Price: USD 2.00
- Billing cycle: every 1 month
- Keep the existing one-month free trial configured on the Bachs product. Do not add a second trial in Civic code; Bachs controls trial timing and the first charge.

Use the product ID from that product as `BACHS_CIVIC_MONTHLY_PRODUCT_ID`. Sandbox and live products have different IDs. The product must be active and have a recurring monthly billing cycle, not a one-time price. A completed checkout for a recurring product creates the subscription; there is no separate create-subscription call.

## Free listing allowance

Each account may publish two Civic listings before a subscription is required. The allowance is counted server-side across service listings and work posts. The checkout panel stays hidden while any free listing remains, and the billing API independently rejects a subscription checkout request before the account reaches the two-listing limit. A browser cannot bypass this rule by calling the endpoint directly.

## Server environment variables

Set these in the Vercel project environment, never in Git or browser configuration:

- `BACHS_API_URL`: exactly `https://sandbox-api.bachs.io` for sandbox or `https://api.bachs.io` for live.
- `BACHS_API_KEY`: server-only Bachs secret key. Enable `payments:write` for checkout creation and `customers:write` where the integration creates or manages customer records/portal sessions. Add only other scopes required by endpoints you explicitly call; never use a full-access key.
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

The handler verifies the V2 HMAC signature against the unparsed raw request body, rejects timestamps older than five minutes and deduplicates event IDs. Subscription events are checked against the exact Civic monthly product ID and metadata. `invoice.paid` extends the matching subscription period and restores `active`; `invoice.payment_failed` marks it `past_due`. Both invoice events match the already-linked subscription ID and cannot activate an unrelated product. Out-of-order events are ignored. `active` and `trialing` grant access through the provider-reported current period end. `past_due` grants a three-day grace period measured from the first failed-payment event; a successful invoice clears the grace timer and restores active access. After grace expires, the account returns to the two-free-listing allowance even if Bachs is still retrying. Bachs retries on approximately day 1, day 4 and day 9 after the first failure. Members should use the Bachs portal to update their card; Civic blocks a second checkout while the existing subscription is `past_due` or `unpaid`, preventing duplicate subscriptions. If Bachs later marks it `canceled`, the member can start a new subscription. Existing listings are retained and are not deleted or automatically hidden.

## Client endpoints

- `POST /api/civic-billing` with `{ "action": "subscribe" }` creates a hosted checkout for the fixed server-side product.
- `POST /api/civic-billing` with `{ "action": "portal" }` creates a customer billing portal session.
- `GET /api/civic-billing` returns the signed-in user's entitlement state.

The API validates the Neon Auth JWT against the configured issuer and JWKS before making billing changes, including the not-before claim and signing-key usage. The browser never determines paid entitlement.

## Database

Apply `db/migrations/010_civic_paid_listings_ratings_analytics.sql` after migrations 001–009. Do not manually grant subscription access from the browser or from the success URL. Webhook processing is the source of truth.


## Civic age policy

Civic profile and work-post creation ask the signed-in member to declare a date of birth. A database function rejects dates that do not establish an age of at least 16 and stores only the attestation timestamp, not the date of birth. This is a self-declaration gate, not identity or age verification; stronger assurance would require a separate compliant age-assurance provider and privacy review.

## Verification status for this implementation

- Checkout request validation, safe provider error-code logging and V2 webhook verification are implemented in the server routes.
- The current Vercel production environment has the live Bachs configuration. The preview branch does not have a sandbox key, sandbox product ID or sandbox webhook secret configured.
- No live charge was attempted to debug the earlier API error. Do not copy live credentials into preview.
- Before calling billing verified, add sandbox-only credentials and product ID to the preview environment, then test checkout creation, `customer.subscription.created`, `invoice.paid`, `invoice.payment_failed`, the three-day grace rule and cancellation.
