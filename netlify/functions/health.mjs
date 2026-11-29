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
