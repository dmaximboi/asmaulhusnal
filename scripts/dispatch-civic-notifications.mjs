const { neon } = require('@neondatabase/serverless');
const { createSign } = require('node:crypto');

const required = ['CIVIC_DATABASE_URL'];
for (const name of required) {
  if (!process.env[name]) throw new Error('Missing required GitHub Actions secret: ' + name);
}
const sql = neon(process.env.CIVIC_DATABASE_URL);

function base64url(value) {
  return Buffer.from(typeof value === 'string' ? value : JSON.stringify(value)).toString('base64url');
}

let firebaseCache;
async function getFirebaseAccessToken() {
  if (firebaseCache && firebaseCache.expiresAt > Date.now() + 60000) return firebaseCache;
  let account;
  try { account = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON || ''); }
  catch { throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON is not valid JSON'); }
  if (!account?.client_email || !account?.private_key || !account?.project_id) {
    throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON is incomplete');
  }
  const now = Math.floor(Date.now() / 1000);
  const unsigned = base64url({ alg: 'RS256', typ: 'JWT' }) + '.' + base64url({
    iss: account.client_email,
    scope: 'https://www.googleapis.com/auth/firebase.messaging',
    aud: 'https://oauth2.googleapis.com/token',
    iat: now,
    exp: now + 3600
  });
  const signer = createSign('RSA-SHA256');
  signer.update(unsigned);
  signer.end();
  const assertion = unsigned + '.' + signer.sign(account.private_key, 'base64url');
  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion
    })
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok || !body.access_token) throw new Error('Firebase OAuth token exchange failed (' + response.status + ')');
  firebaseCache = {
    token: body.access_token,
    projectId: account.project_id,
    expiresAt: Date.now() + Math.max(300, Number(body.expires_in) || 3600) * 1000
  };
  return firebaseCache;
}

async function dispatchWebPush() {
  const { default: unused } = {};
  const webpush = require('web-push');
  const publicKey = process.env.CIVIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.CIVIC_VAPID_PRIVATE_KEY;
  const subject = process.env.CIVIC_VAPID_SUBJECT;
  if (!publicKey || !privateKey || !subject) return { skipped: true, reason: 'VAPID secrets not configured', processed: 0, sent: 0, failed: 0 };
  webpush.setVapidDetails(subject, publicKey, privateKey);
  const batch = await sql`select queue_id as id, recipient_user_id, payload, subscription_id, subscription
    from public.civic_claim_push_queue(100)`;
  let sent = 0, failed = 0;
  for (const row of batch) {
    try {
      await webpush.sendNotification(row.subscription, JSON.stringify(row.payload), { TTL: 86400 });
      await sql`update public.civic_push_queue
        set delivered_at=now(), locked_at=null, attempts=attempts+1, last_error=null
        where id=${row.id}`;
      sent++;
    } catch (error) {
      const code = Number(error?.statusCode || 0);
      if (code === 404 || code === 410) {
        await sql`delete from public.civic_push_subscriptions where id=${row.subscription_id}`;
      }
      await sql`update public.civic_push_queue
        set attempts=attempts+1, locked_at=null, last_error=${String(error?.message || 'Push delivery failed').slice(0,300)}
        where id=${row.id}`;
      failed++;
    }
  }
  return { processed: batch.length, sent, failed };
}

async function dispatchFcm() {
  if (!process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    return { skipped: true, reason: 'Firebase service account not configured', processed: 0, sent: 0, failed: 0 };
  }
  const batch = await sql`select queue_id as id, recipient_user_id, payload, token
    from public.civic_claim_fcm_push_queue(100)`;
  if (!batch.length) return { processed: 0, sent: 0, failed: 0 };
  const auth = await getFirebaseAccessToken();
  let sent = 0, failed = 0;
  const deliver = async row => {
    try {
      const response = await fetch('https://fcm.googleapis.com/v1/projects/' + encodeURIComponent(auth.projectId) + '/messages:send', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + auth.token, 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: { token: row.token, notification: {
          title: String(row.payload.title || 'Civic nearby update').slice(0,80),
          body: String(row.payload.body || 'A new listing is available near you.').slice(0,180)
        }, data: {
          url: row.payload.url === '/civic' ? '/civic.html' : String(row.payload.url || '/civic.html'),
          tag: String(row.payload.tag || 'civic-nearby')
        } } })
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        const detail = JSON.stringify(result).slice(0,300);
        if (response.status === 404 || /UNREGISTERED|NOT_FOUND/.test(detail)) {
          await sql`delete from public.civic_fcm_tokens where token=${row.token}`;
        }
        throw new Error('FCM send failed (' + response.status + '): ' + detail);
      }
      await sql`update public.civic_push_queue
        set fcm_delivered_at=now(), fcm_locked_at=null, fcm_attempts=fcm_attempts+1
        where id=${row.id}`;
      sent++;
    } catch (error) {
      await sql`update public.civic_push_queue
        set fcm_attempts=fcm_attempts+1, fcm_locked_at=null,
            fcm_last_error=${String(error?.message || 'FCM delivery failed').slice(0,300)}
        where id=${row.id}`;
      failed++;
    }
  };
  for (let i = 0; i < batch.length; i += 10) {
    await Promise.all(batch.slice(i, i + 10).map(deliver));
  }
  return { processed: batch.length, sent, failed };
}

(async () => {
  const [web, fcm] = await Promise.all([dispatchWebPush(), dispatchFcm()]);
  console.log(JSON.stringify({ web, fcm }));
})().catch(error => {
  console.error('Civic push dispatch failed:', error?.message || error);
  process.exitCode = 1;
});
