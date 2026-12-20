import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const migration = await readFile(new URL('../db/migrations/011_civic_nearby_push_notifications.sql', import.meta.url), 'utf8');
const fcmMigration = await readFile(new URL('../db/migrations/013_civic_android_fcm_tokens.sql', import.meta.url), 'utf8');
const packageJson = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
const endpoint = await readFile(new URL('../api/civic-notifications.js', import.meta.url), 'utf8');
const client = await readFile(new URL('../web/civic.js', import.meta.url), 'utf8');
const worker = await readFile(new URL('../web/sw.js', import.meta.url), 'utf8');
const vercel = JSON.parse(await readFile(new URL('../vercel.json', import.meta.url), 'utf8'));
const dispatcher = await readFile(new URL('../.github/workflows/civic-push-dispatch.yml', import.meta.url), 'utf8');

test('nearby push uses the private saved Civic location, not nonexistent public profile columns', () => {
  assert.match(migration, /join public\.directory_private_locations loc on loc\.profile_id=p\.id/);
  assert.match(migration, /loc\.latitude/);
  assert.match(migration, /loc\.longitude/);
  assert.doesNotMatch(migration, /p\.map_latitude|p\.map_longitude/);
  assert.doesNotMatch(migration.split('create or replace function public.civic_queue_approved_profile_services_push')[1], /new\.map_latitude|new\.map_longitude/);
});

test('queue-claim SQL function has a correctly closed dollar-quoted body', () => {
  const claimFunction = migration.split('create or replace function public.civic_claim_push_queue')[1].split('revoke all on function')[0];
  const delimiter = '$' + '$';
  assert.ok(claimFunction.includes('as ' + delimiter), 'function body must open with a double-dollar delimiter');
  assert.ok(claimFunction.trimEnd().endsWith(delimiter + ';'), 'function body must close with a double-dollar delimiter');
});
test('only subscribed, approved, active nearby users are queued and the radius is 10 km', () => {
  assert.match(migration, /join public\.civic_push_subscriptions sub on sub\.user_id=p\.user_id/);
  assert.match(migration, /p\.moderation_status='approved' and p\.is_active=true/);
  assert.match(migration, /\)\)\) <= 10/);
  assert.match(migration, /radius_km = 10\.0/);
});

test('work and service notifications are queued only after publication', () => {
  assert.match(migration, /'work',new\.id,new\.owner_user_id/);
  assert.match(migration, /'service',new\.id,owner_id/);
  assert.match(migration, /select id,title from public\.directory_services where profile_id=new\.id and moderation_status='approved' and is_active=true/);
  assert.match(migration, /after insert or update of moderation_status,is_active on public\.directory_services/);
  assert.match(migration, /after update of moderation_status/);
  assert.match(migration, /after update of moderation_status,is_active/);
  assert.doesNotMatch(migration, /new\.service_title|service_row\.service_title/);
});

test('notification API authenticates users and protects scheduled dispatch', () => {
  assert.match(endpoint, /verifyUser\(event,env\)/);
  assert.match(endpoint, /cronSecrets\.some\(secret=>authHeader==='Bearer '\+secret\)/);
  assert.match(migration, /attempts<5/);
  assert.match(endpoint, /civic_claim_push_queue\(100\)/);
  assert.match(migration, /for update of q skip locked/);
  assert.match(migration, /locked_at < now\(\)-interval '5 minutes'/);
  assert.match(endpoint, /code===404\|\|code===410/);
});

test('Civic exposes both notification types with a fixed 10 km radius', () => {
  assert.match(client, /id="civic-push-work"/);
  assert.match(client, /id="civic-push-services"/);
  assert.match(endpoint, /radiusKm:10/);
  assert.match(client, /pushManager\.subscribe/);
  assert.match(client, /pushRequest\('preferences'/);
});

test('service worker displays nearby push notifications and opens Civic on click', () => {
  assert.match(worker, /addEventListener\('push'/);
  assert.match(worker, /showNotification/);
  assert.match(worker, /startsWith\('\/civic'\)/);
  assert.match(worker, /notificationclick/);
});

test('Civic delivery uses GitHub Actions scheduling rather than unsupported Vercel Hobby cron', () => {
  assert.equal(vercel.crons, undefined);
  assert.match(dispatcher, /cron: ["']\*\/5 \* \* \* \*["']/);
  assert.match(dispatcher, /secrets\.CIVIC_PUSH_CRON_SECRET/);
  assert.match(dispatcher, /api\/civic-notifications/);
});

test('the live FCM migration queues browser and Android recipients using the same 10 km geofence', () => {
  assert.match(fcmMigration, /exists\(select 1 from public\.civic_push_subscriptions sub where sub\.user_id=p\.user_id\)/);
  assert.match(fcmMigration, /exists\(select 1 from public\.civic_fcm_tokens tok where tok\.user_id=p\.user_id\)/);
  assert.match(fcmMigration, /\)\)\) <= 10/);
  assert.match(fcmMigration, /p\.user_id<>owner_id/);
  assert.match(fcmMigration, /p\.moderation_status='approved' and p\.is_active=true/);
});

test('Android FCM tokens are stored separately with RLS and independent retry state', () => {
  assert.ok(fcmMigration.includes('create table if not exists public.civic_fcm_tokens'));
  assert.ok(fcmMigration.includes('enable row level security'));
  assert.ok(fcmMigration.includes('revoke all on public.civic_fcm_tokens from public,anonymous,authenticated'));
  assert.ok(fcmMigration.includes('fcm_attempts<5'));
  assert.ok(fcmMigration.includes("fcm_locked_at < now()-interval '5 minutes'"));
  assert.ok(fcmMigration.includes('civic_claim_fcm_push_queue'));
  assert.ok(fcmMigration.includes('exists(select 1 from public.civic_fcm_tokens'));
  assert.equal(packageJson.dependencies['@capacitor/push-notifications'], '^6.0.3');
});

test('FCM delivery uses the server-only service account and Firebase HTTP v1', () => {
  assert.ok(endpoint.includes('FIREBASE_SERVICE_ACCOUNT_JSON'));
  assert.ok(endpoint.includes('https://oauth2.googleapis.com/token'));
  assert.ok(endpoint.includes('https://fcm.googleapis.com/v1/projects/'));
  assert.ok(endpoint.includes('civic_claim_fcm_push_queue(100)'));
  assert.ok(endpoint.includes('fcm_delivered_at=now()'));
});

test('Android Civic UI requests native permission and registers the FCM token', () => {
  assert.ok(client.includes('enableAndroidPushNotifications'));
  assert.ok(client.includes('requestPermissions()'));
  assert.ok(client.includes('fcm-register'));
  assert.ok(client.includes('fcm-unregister'));
  assert.ok(client.includes('notificationActionPerformed'));
});
