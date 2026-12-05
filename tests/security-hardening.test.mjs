import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const envSource = readFileSync(new URL('../netlify/functions/_civic-env.js', import.meta.url), 'utf8');
const uploadSource = readFileSync(new URL('../netlify/functions/civic-image-upload.js', import.meta.url), 'utf8');
const healthSource = readFileSync(new URL('../netlify/functions/health.mjs', import.meta.url), 'utf8');
const migration = readFileSync(new URL('../db/migrations/006_civic_security_hardening.sql', import.meta.url), 'utf8');
const healthMigration = readFileSync(new URL('../db/migrations/007_health_rate_limit.sql', import.meta.url), 'utf8');
const serviceWorker = readFileSync(new URL('../web/sw.js', import.meta.url), 'utf8');
const desktop = readFileSync(new URL('../desktop/main.js', import.meta.url), 'utf8');
const headers = readFileSync(new URL('../web/_headers', import.meta.url), 'utf8');
const appHtml = readFileSync(new URL('../web/app.html', import.meta.url), 'utf8');
const islandAndroid = readFileSync(new URL('../android/app/src/main/java/online/digital26/asmaclock/IslandOverlayService.kt', import.meta.url), 'utf8');

assert.ok(envSource.includes('NEON_PREVIEW_DATABASE_URL'), 'Preview must use a separate server-side database URL');
assert.ok(envSource.includes('NEON_PREVIEW_') && envSource.includes('AUTH_BASE_URL'), 'Preview must use a separate auth endpoint');
assert.ok(envSource.includes('return value.endsWith'), 'Environment routing must be based on the deploy host');
assert.ok(!uploadSource.includes('x-forwarded-for'), 'Upload limiter must not trust caller-supplied X-Forwarded-For');
assert.ok(!healthSource.includes('x-forwarded-for'), 'Health limiter must not trust caller-supplied X-Forwarded-For');
assert.ok(healthSource.includes('asma_consume_health_quota'), 'Health endpoint must use a shared database quota');
assert.ok(!healthSource.includes('healthHits = new Map'), 'Health endpoint must not rely on per-instance memory');
assert.ok(healthMigration.includes('return v_hits <= 30'), 'Shared health quota must cap requests at 30 per minute');
assert.ok(healthMigration.includes('revoke all on function public.asma_consume_health_quota'), 'Health quota function must not be executable by public roles');
assert.ok(uploadSource.includes('civic_consume_upload_quota'), 'Upload rate limiting must use a shared database function');
assert.ok(uploadSource.includes('return { statusCode: 503'), 'Quota failures must fail closed');
assert.ok(migration.includes('revoke insert on public.directory_reports from authenticated'), 'Direct report inserts must be revoked');
assert.ok(migration.includes("s.moderation_status = 'approved'"), 'Reported services must be approved');
assert.ok(migration.includes('user_hits <= 8 and ip_hits <= 20'), 'Database quota must enforce both user and IP limits');
assert.ok(desktop.includes('function isTrustedIpc(event)'), 'Electron IPC must validate its sender');
assert.ok(desktop.includes("parsed.protocol !== 'file:'"), 'Electron IPC must reject remote senders');
assert.ok(desktop.includes('event.senderFrame !== event.sender.mainFrame'), 'Electron IPC must reject child frames');
assert.ok(islandAndroid.includes('s.allowContentAccess = false'), 'Android Island WebView must not load content-provider URLs');
assert.ok(islandAndroid.includes('assetPath.startsWith("/android_asset/public/")'), 'Android Island WebView must be restricted to its bundled public asset directory');
assert.ok(islandAndroid.includes('it == ".."'), 'Android Island WebView must reject path traversal');
assert.ok(headers.includes("style-src-attr 'unsafe-inline'"), 'CSP must explicitly permit the app’s existing style attributes');
assert.ok(appHtml.includes("style-src-attr 'unsafe-inline'"), 'Meta CSP must match the deployed header policy');
assert.ok(appHtml.includes('https://api.github.com'), 'Meta CSP must allow the app’s GitHub API update check');
assert.ok(serviceWorker.includes("const CACHE = 'asma-v61'"), 'Offline cache must be versioned');
for (const asset of ['island.html', 'island.css', 'island.js', 'android-bridge.js', 'audio/adhan-1.m4a', 'civic.html', 'civic-review-portal.js']) {
  assert.ok(serviceWorker.includes(`'${asset}'`), `Offline cache must include ${asset}`);
}
assert.ok(serviceWorker.includes('caches.match(cacheKey, { ignoreSearch: true })'), 'Offline navigation must fall back to the requested cached page');
assert.ok(serviceWorker.includes("key.startsWith('asma-')"), 'Service worker must only remove older Asma caches');
console.log('Security hardening source checks passed.');
