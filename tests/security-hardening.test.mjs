import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const envSource = readFileSync(new URL('../netlify/functions/_civic-env.js', import.meta.url), 'utf8');
const uploadSource = readFileSync(new URL('../netlify/functions/civic-image-upload.js', import.meta.url), 'utf8');
const migration = readFileSync(new URL('../db/migrations/006_civic_security_hardening.sql', import.meta.url), 'utf8');
const desktop = readFileSync(new URL('../desktop/main.js', import.meta.url), 'utf8');
const headers = readFileSync(new URL('../web/_headers', import.meta.url), 'utf8');
const appHtml = readFileSync(new URL('../web/app.html', import.meta.url), 'utf8');

assert.ok(envSource.includes('NEON_PREVIEW_DATABASE_URL'), 'Preview must use a separate server-side database URL');
assert.ok(envSource.includes('NEON_PREVIEW_AUTH_BASE_URL'), 'Preview must use a separate auth endpoint');
assert.ok(envSource.includes('return value.endsWith'), 'Environment routing must be based on the deploy host');
assert.ok(!uploadSource.includes('x-forwarded-for'), 'Upload limiter must not trust caller-supplied X-Forwarded-For');
assert.ok(uploadSource.includes('civic_consume_upload_quota'), 'Upload rate limiting must use a shared database function');
assert.ok(uploadSource.includes('return { statusCode: 503'), 'Quota failures must fail closed');
assert.ok(migration.includes('revoke insert on public.directory_reports from authenticated'), 'Direct report inserts must be revoked');
assert.ok(migration.includes("s.moderation_status = 'approved'"), 'Reported services must be approved');
assert.ok(migration.includes('user_hits <= 8 and ip_hits <= 20'), 'Database quota must enforce both user and IP limits');
assert.ok(desktop.includes('function isTrustedIpc(event)'), 'Electron IPC must validate its sender');
assert.ok(desktop.includes("parsed.protocol !== 'file:'"), 'Electron IPC must reject remote senders');
assert.ok(desktop.includes('event.senderFrame !== event.sender.mainFrame'), 'Electron IPC must reject child frames');
assert.ok(headers.includes("style-src-attr 'unsafe-inline'"), 'CSP must explicitly permit the app’s existing style attributes');
assert.ok(appHtml.includes("style-src-attr 'unsafe-inline'"), 'Meta CSP must match the deployed header policy');
assert.ok(appHtml.includes('https://api.github.com'), 'Meta CSP must allow the app’s GitHub API update check');
console.log('Security hardening source checks passed.');
