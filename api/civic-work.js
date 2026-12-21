const { attach } = require('./_http.cjs');
const { corsHeaders } = require('./_cors.js');
const { getCivicEnvironment } = require('./_civic-env.js');
const { createPublicKey, verify } = require('node:crypto');

const jwksCache = new Map();
async function getJwks(url) {
  const cached = jwksCache.get(url);
  if (cached && Date.now() - cached.fetchedAt < 5 * 60 * 1000) return cached.value;
  if (!url) throw new Error('Neon Auth JWKS URL is not configured');
  const response = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error('Could not load Neon Auth signing keys');
  const body = await response.json();
  if (!body || !Array.isArray(body.keys)) throw new Error('Neon Auth JWKS response is invalid');
  jwksCache.set(url, { value: body, fetchedAt: Date.now() });
  return body;
}

async function verifyUserToken(event, env) {
  const headers = event.headers || {};
  const header = headers.authorization || headers.Authorization || '';
  const match = /^Bearer\s+([A-Za-z0-9._~-]+)$/i.exec(header);
  if (!match || !env.authUrl || !env.jwksUrl) return null;
  const parts = match[1].split('.');
  if (parts.length !== 3) return null;
  let tokenHeader, payload, issuer;
  try {
    tokenHeader = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8'));
    payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
    issuer = new URL(env.authUrl).origin;
  } catch (_) { return null; }
  const now = Math.floor(Date.now() / 1000);
  if (
    tokenHeader.alg !== 'EdDSA' ||
    typeof tokenHeader.kid !== 'string' ||
    !payload.sub ||
    payload.role !== 'authenticated' ||
    payload.iss !== issuer ||
    payload.aud !== issuer ||
    !Number.isFinite(payload.exp) ||
    payload.exp <= now ||
    (payload.nbf != null && (!Number.isFinite(payload.nbf) || payload.nbf > now))
  ) return null;
  const jwks = await getJwks(env.jwksUrl);
  const jwk = jwks.keys.find(key => key.kid === tokenHeader.kid && key.kty === 'OKP' && key.crv === 'Ed25519' && (!key.use || key.use === 'sig') && (!key.alg || key.alg === 'EdDSA') && (!Array.isArray(key.key_ops) || key.key_ops.includes('verify')));
  if (!jwk) return null;
  try {
    const publicKey = createPublicKey({ key: jwk, format: 'jwk' });
    if (publicKey.asymmetricKeyType !== 'ed25519') return null;
    const input = Buffer.from(parts[0] + '.' + parts[1]);
    const signature = Buffer.from(parts[2], 'base64url');
    return verify(null, input, publicKey, signature) ? payload : null;
  } catch (_) { return null; }
}

function roundPin(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return null;
  return Math.round(n * 100) / 100;
}

async function sqlClient(databaseUrl) {
  const { neon } = await import('@neondatabase/serverless');
  return neon(databaseUrl);
}

async function ensureTables(sql) {
  await sql`
    create table if not exists public.directory_work_posts (
      id uuid primary key default gen_random_uuid(),
      owner_user_id text not null,
      title text not null,
      description text not null,
      city text not null,
      neighbourhood text,
      map_latitude double precision,
      map_longitude double precision,
      moderation_status text not null default 'approved',
      created_at timestamptz not null default now()
    )`;
  await sql`
    create table if not exists public.directory_work_applications (
      work_id uuid not null references public.directory_work_posts(id) on delete cascade,
      applicant_user_id text not null,
      created_at timestamptz not null default now(),
      primary key (work_id, applicant_user_id)
    )`;
}

async function handler(event) {
  const env = getCivicEnvironment(event);
  const headers = corsHeaders(event, {
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Cache-Control': 'no-store',
    'Content-Type': 'application/json; charset=utf-8'
  });
  if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers, body: '' };
  if (!env.databaseUrl) {
    return { statusCode: 503, headers, body: JSON.stringify({ error: 'Civic work posts are not configured.' }) };
  }

  try {
    const sql = await sqlClient(env.databaseUrl);
    await ensureTables(sql);

    if (event.httpMethod === 'GET') {
      const rows = await sql`
        select id, title, description, city, neighbourhood, map_latitude, map_longitude, created_at,
          (select id from public.directory_profiles p where p.user_id=directory_work_posts.owner_user_id and p.is_active=true order by p.created_at desc limit 1) as profile_id,
          exists(select 1 from public.directory_admins a where a.user_id=directory_work_posts.owner_user_id) as is_admin,
          (select count(*) from public.civic_work_post_events e where e.work_id=directory_work_posts.id and e.event_type='view') as views,
          (select count(*) from public.directory_work_applications a where a.work_id=directory_work_posts.id) as applications
        from public.directory_work_posts
        where moderation_status = 'approved'
        order by created_at desc
        limit 80`;
      return { statusCode: 200, headers, body: JSON.stringify({ posts: rows || [] }) };
    }

    if (event.httpMethod !== 'POST') {
      return { statusCode: 405, headers, body: JSON.stringify({ error: 'Method not allowed' }) };
    }

    let user;
    try { user = await verifyUserToken(event, env); }
    catch (_) { return { statusCode: 503, headers, body: JSON.stringify({ error: 'Could not verify the signed-in account.' }) }; }
    if (!user) return { statusCode: 401, headers, body: JSON.stringify({ error: 'Sign in to post or apply.' }) };

    let input;
    try { input = JSON.parse(event.body || '{}'); }
    catch (_) { return { statusCode: 400, headers, body: JSON.stringify({ error: 'Invalid request.' }) }; }

    const moderation = await sql`select status from public.civic_user_moderation where user_id=${String(user.sub)} limit 1`;
    if (moderation.length) return { statusCode: 403, headers, body: JSON.stringify({ error: 'This account is not currently permitted to post in Civic.', code: 'CIVIC_ACCOUNT_MODERATED' }) };

    const ageAttestation = await sql`select user_id from public.civic_age_attestations where user_id=${String(user.sub)} limit 1`;
    if (!ageAttestation.length) return { statusCode: 403, headers, body: JSON.stringify({ error: 'Confirm that you are at least 16 years old before using Civic work features.', code: 'CIVIC_AGE_CONFIRMATION_REQUIRED' }) };

    if (input.action === 'views') {
      const workIds=Array.isArray(input.workIds)?input.workIds.slice(0,80):[];
      if(workIds.some(id=>!/^[0-9a-f-]{36}$/i.test(String(id))))return{statusCode:400,headers,body:JSON.stringify({error:'Invalid work post selection.'})};
      await sql`select public.civic_track_work_post_views(${user.sub},${workIds}::uuid[])`;
      return{statusCode:200,headers,body:JSON.stringify({ok:true})};
    }

    if (input.action === 'view' || input.action === 'apply') {
      const workId = String(input.workId || '');
      if (!/^[0-9a-f-]{36}$/i.test(workId)) {
        return { statusCode: 400, headers, body: JSON.stringify({ error: 'Choose a work post.' }) };
      }
      const visible = await sql`select id from public.directory_work_posts where id=${workId} and moderation_status='approved' limit 1`;
      if (!visible.length) return { statusCode: 404, headers, body: JSON.stringify({ error: 'That work post is no longer available.' }) };
      if (input.action === 'view') {
        await sql`
          insert into public.civic_work_post_events(work_id,actor_user_id,event_type)
          values (${workId},${user.sub},'view') on conflict do nothing`;
      } else {
        await sql`
          insert into public.directory_work_applications (work_id, applicant_user_id)
          values (${workId}, ${user.sub}) on conflict do nothing`;
        await sql`
          insert into public.civic_work_post_events(work_id,actor_user_id,event_type)
          values (${workId},${user.sub},'apply') on conflict do nothing`;
      }
      return { statusCode: 200, headers, body: JSON.stringify({ ok: true }) };
    }

    const title = String(input.title || '').trim().slice(0, 120);
    const description = String(input.description || '').trim().slice(0, 800);
    const city = String(input.city || '').trim().slice(0, 100);
    const neighbourhood = String(input.neighbourhood || '').trim().slice(0, 100) || null;
    if (title.length < 3 || description.length < 8 || city.length < 2) {
      return { statusCode: 400, headers, body: JSON.stringify({ error: 'Add a title, city and a short description.' }) };
    }
    const lat = roundPin(input.lat);
    const lon = roundPin(input.lon);
    const rows = await sql`
      select public.civic_create_work_post(
        ${user.sub}, ${title}, ${description}, ${city},
        ${neighbourhood}, ${lat}, ${lon}
      ) as id`;
    return { statusCode: 200, headers, body: JSON.stringify({ id: rows[0] && rows[0].id }) };
  } catch (_) {
    const message = String(_ && _.message || '');
    if (message.includes('FREE_LISTING_LIMIT')) return { statusCode: 402, headers, body: JSON.stringify({ error: 'You have used your two free Civic listings. Subscribe for $2/month to add more.', code: 'FREE_LISTING_LIMIT' }) };
    if (message.includes('WORK_RATE_LIMIT')) return { statusCode: 429, headers, body: JSON.stringify({ error: 'Too many work-post attempts. Please wait ten minutes and try again.', code: 'WORK_RATE_LIMIT' }) };
    return { statusCode: 503, headers, body: JSON.stringify({ error: 'Work posts are temporarily unavailable.' }) };
  }
}

module.exports = attach(handler);
