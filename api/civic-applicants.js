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
  const match = /^Bearer\\s+([A-Za-z0-9._~-]+)$/i.exec(header);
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
  if (tokenHeader.alg !== 'EdDSA' || typeof tokenHeader.kid !== 'string' ||
      !payload.sub || payload.role !== 'authenticated' || payload.iss !== issuer ||
      payload.aud !== issuer || !Number.isFinite(payload.exp) || payload.exp <= now) return null;
  const jwks = await getJwks(env.jwksUrl);
  const jwk = jwks.keys.find(key => key.kid === tokenHeader.kid && key.kty === 'OKP' && key.crv === 'Ed25519');
  if (!jwk) return null;
  try {
    const publicKey = createPublicKey({ key: jwk, format: 'jwk' });
    return verify(null, Buffer.from(parts[0] + '.' + parts[1]), publicKey, Buffer.from(parts[2], 'base64url')) ? payload : null;
  } catch (_) { return null; }
}

async function sqlClient(databaseUrl) {
  const { neon } = await import('@neondatabase/serverless');
  return neon(databaseUrl);
}

function response(statusCode, headers, body) {
  return { statusCode, headers, body: JSON.stringify(body) };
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
  if (!env.databaseUrl) return response(503, headers, { error: 'Civic applicant management is not configured.' });
  if (event.httpMethod !== 'GET' && event.httpMethod !== 'POST') {
    return response(405, headers, { error: 'Method not allowed.' });
  }

  try {
    const user = await verifyUserToken(event, env);
    if (!user) return response(401, headers, { error: 'Sign in to manage applications.' });
    const sql = await sqlClient(env.databaseUrl);

    if (event.httpMethod === 'GET') {
      const query = event.queryStringParameters || {};
      const workId = String(query.workId || '');
      if (!/^[0-9a-f-]{36}$/i.test(workId)) return response(400, headers, { error: 'Choose a valid work post.' });
      const posts = await sql`select id,title,description,city,neighbourhood,created_at
        from public.directory_work_posts where id=${workId} and owner_user_id=${user.sub} limit 1`;
      if (!posts.length) return response(404, headers, { error: 'Work post not found.' });
      const applicants = await sql`select
          a.applicant_user_id,a.status,a.created_at,a.updated_at,
          p.display_name,p.category,p.description as profile_description,p.avatar_url,
          p.city,p.neighbourhood,p.service_area,p.website_url,p.social_url,
          p.social_platform,p.social_handle,
          case when p.contact_visibility='public' then p.contact_phone else null end as contact_phone,
          case when p.contact_visibility='public' then p.whatsapp_phone else null end as whatsapp_phone,
          p.is_verified
        from public.directory_work_applications a
        left join public.directory_profiles p on p.user_id=a.applicant_user_id
        where a.work_id=${workId}
        order by a.created_at desc limit 200`;
      return response(200, headers, { post: posts[0], applicants: applicants || [] });
    }

    let input;
    try { input = JSON.parse(event.body || '{}'); }
    catch (_) { return response(400, headers, { error: 'Invalid request.' }); }
    const workId = String(input.workId || '');
    const applicantUserId = String(input.applicantUserId || '');
    const status = String(input.status || '');
    if (!/^[0-9a-f-]{36}$/i.test(workId) || !applicantUserId || applicantUserId.length > 200 ||
        !['pending','shortlisted','accepted','rejected'].includes(status)) {
      return response(400, headers, { error: 'Invalid application update.' });
    }
    const updated = await sql`update public.directory_work_applications a
      set status=${status}
      where a.work_id=${workId} and a.applicant_user_id=${applicantUserId}
        and exists(select 1 from public.directory_work_posts w
          where w.id=a.work_id and w.owner_user_id=${user.sub})
      returning a.work_id,a.applicant_user_id,a.status,a.updated_at`;
    if (!updated.length) return response(404, headers, { error: 'Application not found or you do not own this work post.' });
    return response(200, headers, { application: updated[0] });
  } catch (_) {
    return response(503, headers, { error: 'Applicant management is temporarily unavailable.' });
  }
}

module.exports = attach(handler);
