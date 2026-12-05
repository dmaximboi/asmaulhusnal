import { neon } from '@neondatabase/serverless';

const HEADERS = {
  'Content-Type': 'application/json',
  'Cache-Control': 'no-store'
};

const healthHits = new Map();
function healthAllowed(request) {
  const headers = request && request.headers ? request.headers : {};
  // Only trust Netlify's connection metadata, not caller-controlled X-Forwarded-For.
  const ip = String(headers['x-nf-client-connection-ip'] || 'unknown').trim().slice(0, 80) || 'unknown';
  const now = Date.now();
  const windowMs = 60 * 1000;

  // Bound memory even if a large number of distinct client addresses visit this instance.
  if (healthHits.size >= 5000 && !healthHits.has(ip)) {
    for (const [key, stamps] of healthHits) {
      const recent = stamps.filter(stamp => now - stamp < windowMs);
      if (recent.length) healthHits.set(key, recent);
      else healthHits.delete(key);
    }
    if (healthHits.size >= 5000) healthHits.delete(healthHits.keys().next().value);
  }

  const list = (healthHits.get(ip) || []).filter(stamp => now - stamp < windowMs);
  if (list.length >= 30) {
    healthHits.set(ip, list);
    return false;
  }
  list.push(now);
  healthHits.set(ip, list);
  return true;
}

function json(statusCode, body) {
  return {
    statusCode,
    headers: HEADERS,
    body: JSON.stringify(body)
  };
}

function methodOf(request) {
  if (!request) {
    return 'GET';
  }
  const raw = request.httpMethod || request.method || 'GET';
  return String(raw).toUpperCase();
}

function defaultSql(connectionString) {
  return neon(connectionString);
}

export async function handleHealth(request = {}, { sqlFactory = defaultSql } = {}) {
  if (methodOf(request) !== 'GET') {
    return json(405, { ok: false, error: 'Method not allowed' });
  }
  if (!healthAllowed(request)) {
    return json(429, { ok: false, error: 'Service unavailable' });
  }

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    return json(503, { ok: false, error: 'Service unavailable' });
  }

  try {
    const sql = sqlFactory(connectionString);
    const rows = await sql`SELECT 1 AS ok`;
    const ok = rows && rows[0] && Number(rows[0].ok) === 1;
    if (!ok) {
      return json(503, { ok: false, error: 'Service unavailable' });
    }
    return json(200, { ok: true });
  } catch {
    return json(503, { ok: false, error: 'Service unavailable' });
  }
}

export async function handler(event) {
  return handleHealth(event);
}

export default async (request) => {
  const result = await handleHealth(request);
  return new Response(result.body, {
    status: result.statusCode,
    headers: result.headers
  });
};
