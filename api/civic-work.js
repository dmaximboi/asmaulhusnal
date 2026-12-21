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

function parseWorkFeedQuery(query) {
  const mode = query.mode === 'outside' ? 'outside' : 'nearby';
  const rawLat = query.lat == null || query.lat === '' ? null : Number(query.lat);
  const rawLon = query.lon == null || query.lon === '' ? null : Number(query.lon);
  if ((rawLat == null) !== (rawLon == null) ||
      (rawLat != null && (!Number.isFinite(rawLat) || rawLat < -90 || rawLat > 90)) ||
      (rawLon != null && (!Number.isFinite(rawLon) || rawLon < -180 || rawLon > 180))) {
    return { error: 'Choose a valid location before searching nearby work.' };
  }
  const rawRadius = Number(query.radiusKm);
  const radiusKm = Number.isFinite(rawRadius) ? Math.min(20, Math.max(10, rawRadius)) : 15;
  const rawLimit = Number(query.limit);
  const limit = Number.isInteger(rawLimit) ? Math.min(31, Math.max(1, rawLimit)) : 21;
  const rawOffset = Number(query.offset);
  const offset = Number.isInteger(rawOffset) ? Math.min(10000, Math.max(0, rawOffset)) : 0;
  return { mode, lat: rawLat, lon: rawLon, radiusKm, limit, offset };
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
      const feed = parseWorkFeedQuery(event.queryStringParameters || {});
      if (feed.error) return { statusCode: 400, headers, body: JSON.stringify({ error: feed.error }) };
      headers['Cache-Control'] = 'private, max-age=30, stale-while-revalidate=60';
      if (feed.mode === 'nearby' && feed.lat == null) {
        return { statusCode: 200, headers, body: JSON.stringify({
          posts: [], mode: feed.mode, radiusKm: feed.radiusKm,
          hasMore: false, nextOffset: 0, needsLocation: true
        }) };
      }
      const rows = await sql`
        with candidates as (
          select w.id, w.title, w.description, w.city, w.neighbourhood,
            w.map_latitude, w.map_longitude, w.created_at,
            case
              when ${feed.lat}::double precision is null or ${feed.lon}::double precision is null
                or w.map_latitude is null or w.map_longitude is null then null
              else 6371.0 * 2.0 * asin(sqrt(least(1.0,
                power(sin(radians(w.map_latitude - ${feed.lat}) / 2.0), 2)
                + cos(radians(${feed.lat})) * cos(radians(w.map_latitude))
                * power(sin(radians(w.map_longitude - ${feed.lon}) / 2.0), 2)
              )))
            end as distance_km
          from public.directory_work_posts w
          where w.moderation_status = 'approved'
        ),
        visible as (
          select * from candidates
          where (
            (${feed.mode} = 'nearby' and distance_km is not null and distance_km <= ${feed.radiusKm})
            or
            (${feed.mode} = 'outside' and (distance_km is null or distance_km > ${feed.radiusKm}))
          )
        )
        select v.id, v.title, v.description, v.city, v.neighbourhood,
          v.map_latitude, v.map_longitude, v.created_at,
          case when v.distance_km is null then null else round(v.distance_km::numeric, 1)::double precision end as distance_km,
          (select count(*) from public.civic_work_post_events e where e.work_id=v.id and e.event_type='view') as views,
          (select count(*) from public.directory_work_applications a where a.work_id=v.id) as applications
        from visible v
        order by v.distance_km asc nulls last, v.created_at desc
        limit ${feed.limit + 1} offset ${feed.offset}`;
      const hasMore = rows.length > feed.limit;
      const posts = hasMore ? rows.slice(0, feed.limit) : rows;
      return { statusCode: 200, headers, body: JSON.stringify({
        posts, mode: feed.mode, radiusKm: feed.radiusKm,
        hasMore, nextOffset: feed.offset + posts.length, needsLocation: false
      }) };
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
module.exports.parseWorkFeedQuery = parseWorkFeedQuery;
