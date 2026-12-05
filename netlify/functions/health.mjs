import { createHash } from 'node:crypto';
import { neon } from '@neondatabase/serverless';

const HEADERS = {
  'Content-Type': 'application/json',
  'Cache-Control': 'no-store'
};

function json(statusCode, body) {
  return {
    statusCode,
    headers: HEADERS,
    body: JSON.stringify(body)
  };
}

function methodOf(request) {
  if (!request) return 'GET';
  const raw = request.httpMethod || request.method || 'GET';
  return String(raw).toUpperCase();
}

function clientIp(request) {
  const headers = request && request.headers ? request.headers : {};
  // Netlify injects this connection metadata. Never trust caller-controlled forwarding headers.
  const value = headers['x-nf-client-connection-ip'] ||
    headers['X-Nf-Client-Connection-Ip'] || 'unknown';
  return String(value).trim().slice(0, 80) || 'unknown';
}

function privacyPreservingKey(connectionString, ip) {
  return createHash('sha256')
    .update(connectionString)
    .update(String.fromCharCode(0))
    .update(ip)
    .digest('hex');
}

function defaultSql(connectionString) {
  return neon(connectionString);
}

export async function handleHealth(request = {}, { sqlFactory = defaultSql } = {}) {
  if (methodOf(request) !== 'GET') {
    return json(405, { ok: false, error: 'Method not allowed' });
  }

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    return json(503, { ok: false, error: 'Service unavailable' });
  }

  try {
    const sql = sqlFactory(connectionString);
    // One database round-trip performs the shared quota check and the health probe.
    // The database stores only a salted hash, never the raw client IP.
    const keyHash = privacyPreservingKey(connectionString, clientIp(request));
    const rows = await sql\`SELECT
      public.asma_consume_health_quota(\${keyHash}) AS allowed,
      1 AS ok
    \`;
    const row = rows && rows[0];
    if (!row || row.allowed !== true) {
      if (row && row.allowed === false) {
        return json(429, { ok: false, error: 'Service unavailable' });
      }
      return json(503, { ok: false, error: 'Service unavailable' });
    }
    if (Number(row.ok) !== 1) {
      return json(503, { ok: false, error: 'Service unavailable' });
    }
    return json(200, { ok: true });
  } catch {
    // Missing migration, database outage or query failure must fail closed.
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
