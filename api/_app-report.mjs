import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { neon } from '@neondatabase/serverless';

const require = createRequire(import.meta.url);
const { corsHeaders } = require('./_cors.js');

const JSON_TYPE = 'application/json; charset=utf-8';
const KINDS = new Set(['bug', 'content']);
const PLATFORMS = new Set(['web', 'android', 'windows', 'unknown']);

function defaultSql(connectionString) {
  return neon(connectionString);
}

function methodOf(request) {
  if (!request) return 'GET';
  const raw = request.httpMethod || request.method || 'GET';
  return String(raw).toUpperCase();
}

function json(request, statusCode, body) {
  return {
    statusCode,
    headers: corsHeaders(request, {
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Cache-Control': 'no-store',
      'Content-Type': JSON_TYPE
    }),
    body: JSON.stringify(body)
  };
}

function clientIp(request) {
  const headers = request && request.headers ? request.headers : {};
  const value = headers['x-asma-client-ip'] ||
    headers['x-real-ip'] ||
    headers['x-vercel-forwarded-for'] ||
    'unknown';
  return String(value).trim().split(',')[0].slice(0, 80) || 'unknown';
}

function privacyPreservingKey(connectionString, ip) {
  return createHash('sha256')
    .update(connectionString)
    .update(String.fromCharCode(0))
    .update(ip)
    .digest('hex');
}

function parseBody(request) {
  let raw = request && request.body != null ? request.body : '';
  if (request && request.isBase64Encoded) {
    raw = Buffer.from(String(raw), 'base64').toString('utf8');
  }
  if (typeof raw !== 'string' || !raw.trim()) return {};
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export async function handleAppReport(request = {}, { sqlFactory = defaultSql } = {}) {
  const method = methodOf(request);
  if (method === 'OPTIONS') {
    return json(request, 204, {});
  }
  if (method !== 'POST') {
    return json(request, 405, { ok: false, error: 'Method not allowed' });
  }

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    return json(request, 503, { ok: false, error: 'Service unavailable' });
  }

  const payload = parseBody(request);
  if (!payload || typeof payload !== 'object') {
    return json(request, 400, { ok: false, error: 'Invalid report' });
  }

  const kind = String(payload.kind || 'bug').trim();
  const details = String(payload.details || '').trim();
  const platform = String(payload.platform || 'unknown').trim();
  const appName = String(payload.appName || '').trim().slice(0, 32);
  const buildRaw = payload.appBuild;
  const appBuild = Number.isInteger(buildRaw) ? buildRaw : (Number.isInteger(Number(buildRaw)) ? Number(buildRaw) : null);

  if (!KINDS.has(kind) || !PLATFORMS.has(platform) || details.length < 8 || details.length > 2000) {
    return json(request, 400, { ok: false, error: 'Invalid report' });
  }
  if (appBuild != null && (appBuild < 1 || appBuild > 99999)) {
    return json(request, 400, { ok: false, error: 'Invalid report' });
  }

  try {
    const sql = sqlFactory(connectionString);
    const keyHash = privacyPreservingKey(connectionString, clientIp(request));
    const rows = await sql`SELECT public.asma_submit_app_report(
      ${keyHash},
      ${kind},
      ${details},
      ${appBuild},
      ${appName || null},
      ${platform}
    ) AS id`;
    const id = rows && rows[0] && rows[0].id;
    if (!id) return json(request, 503, { ok: false, error: 'Service unavailable' });
    return json(request, 200, { ok: true, id });
  } catch (error) {
    const message = String(error && error.message ? error.message : '');
    if (message.toLowerCase().includes('quota')) {
      return json(request, 429, { ok: false, error: 'The report limit has been reached. Please wait a little and try again.', code: 'REPORT_RATE_LIMIT' });
    }
    try { console.error('[app-report]', message.slice(0, 180)); } catch (_) {}
    return json(request, 503, { ok: false, error: 'The report could not be saved right now. Please check your connection and try again.', code: 'REPORT_SAVE_FAILED' });
  }
}

export async function handler(event) {
  return handleAppReport(event);
}
