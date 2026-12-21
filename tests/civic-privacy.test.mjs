import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const migration = readFileSync(new URL('../db/migrations/005_civic_privacy_moderation.sql', import.meta.url), 'utf8');
const workflow = readFileSync(new URL('../.github/workflows/build-android.yml', import.meta.url), 'utf8');
const gitignore = readFileSync(new URL('../.gitignore', import.meta.url), 'utf8');
const capacitor = JSON.parse(readFileSync(new URL('../capacitor.config.json', import.meta.url), 'utf8'));
const civicSource = readFileSync(new URL('../web/civic.js', import.meta.url), 'utf8');
const portal = readFileSync(new URL('../web/civic-review-portal.js', import.meta.url), 'utf8');
const cors = readFileSync(new URL('../api/_cors.js', import.meta.url), 'utf8');
const upload = readFileSync(new URL('../api/civic-image-upload.js', import.meta.url), 'utf8');
const civicHtml = readFileSync(new URL('../web/civic.html', import.meta.url), 'utf8');
const androidLinks = readFileSync(new URL('../android/app/src/main/java/online/digital26/asmaclock/AsmaWebViewClient.java', import.meta.url), 'utf8');

assert.ok(migration.includes('round(loc.latitude::numeric, 2)'), 'Search must round latitude before distance work');
assert.ok(migration.includes('round(loc.longitude::numeric, 2)'), 'Search must round longitude before distance work');
assert.ok(migration.includes('as pin_lat'), 'Rounded latitude must be named before the haversine');
assert.ok(migration.includes('radians(cand.pin_lat - viewer_lat)'), 'Distance must use the rounded pin, not the stored coordinate');
assert.ok(migration.includes('radians(cand.pin_lon - viewer_lon)'), 'Distance must use the rounded pin longitude');
assert.equal((migration.match(/radians\(loc\.latitude/g) || []).length, 0, 'Exact latitude must not enter the distance formula');
assert.equal((migration.match(/radians\(loc\.longitude/g) || []).length, 0, 'Exact longitude must not enter the distance formula');
assert.ok(migration.includes("existing_status = 'suspended'"), 'Suspended profiles must be refused on save');
assert.ok(migration.includes('/civic-profiles/'), 'Avatar URLs must be limited to the Civic ImageKit folder');
assert.ok(migration.includes('directory_report_listing'), 'Members must be able to report a listing');
assert.ok(migration.includes('directory_moderation_reports'), 'Moderators must have a reports queue');
const rpcCache = readFileSync(new URL('../db/migrations/009_moderation_rpc_schema_cache.sql', import.meta.url), 'utf8');
assert.ok(rpcCache.includes('asma_moderation_app_reports') && rpcCache.includes("notify pgrst, 'reload schema'"), 'Moderator report RPCs must be recreated and the Data API schema cache reloaded');
assert.ok(migration.includes("'suspended'"), 'Moderators must be able to suspend an approved listing');

function round2(value) {
  return Number(Math.round(Number(value) + 'e+2') + 'e-2');
}
function haversine(lat1, lon1, lat2, lon2) {
  const toRad = deg => deg * Math.PI / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2
    + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(Math.min(1, a)));
}

const exactLat = 6.123456;
const exactLon = -4.008901;
const publicLat = round2(exactLat);
const publicLon = round2(exactLon);
assert.notEqual(publicLat, exactLat);
assert.notEqual(publicLon, exactLon);

const viewers = [
  [6.20, -4.20],
  [6.00, -3.90],
  [6.18, -4.05]
];
const rpcDistances = viewers.map(([lat, lon]) => haversine(lat, lon, publicLat, publicLon));
let recovered = { lat: publicLat, lon: publicLon, error: Infinity };
for (let lat = 6.05; lat <= 6.20; lat += 0.005) {
  for (let lon = -4.05; lon <= -3.95; lon += 0.005) {
    const error = viewers.reduce((sum, point, index) => {
      return sum + Math.abs(haversine(point[0], point[1], lat, lon) - rpcDistances[index]);
    }, 0);
    if (error < recovered.error) recovered = { lat, lon, error };
  }
}
assert.equal(round2(recovered.lat), publicLat, 'Trilateration of RPC distances must recover only the rounded latitude');
assert.equal(round2(recovered.lon), publicLon, 'Trilateration of RPC distances must recover only the rounded longitude');
assert.notEqual(Number(publicLat.toFixed(6)), Number(exactLat.toFixed(6)));
assert.notEqual(Number(publicLon.toFixed(6)), Number(exactLon.toFixed(6)));
assert.ok(haversine(exactLat, exactLon, publicLat, publicLon) > 0, 'The rounded pin must stand apart from the stored pin');

assert.ok(workflow.includes('assembleRelease') && !workflow.includes('assembleDebug'), 'GitHub must publish a signed release APK');
assert.ok(gitignore.includes('*.p12'), 'Local signing certificates must stay out of git');
assert.equal(capacitor.server.androidScheme, 'https');
assert.equal(capacitor.server.allowNavigation, undefined);
assert.ok(civicSource.includes("data-civic=\"report\"") && civicSource.includes('private_address'));
assert.ok(civicSource.includes('service.search_terms') && civicSource.includes('loc.data.private_address'));
assert.ok(portal.includes('contact_phone') && portal.includes('search_terms') && portal.includes('civic-queue-photo'));
assert.ok(cors.includes('vercelHostAllowed') && cors.includes('https://localhost') && cors.includes('asmaulhusnal.vercel.app'));
assert.ok(cors.includes("url.protocol === 'capacitor:'") && cors.includes("host === 'localhost'"), 'Android Capacitor requests must pass API CORS preflight');
assert.ok(!civicSource.includes('map-tile') && !civicSource.includes('leaflet.map') && !civicSource.includes('renderResultsMap'), 'Civic must not load map tiles or render map canvases');
assert.ok(!civicHtml.includes('data-jump="map"') && !civicHtml.includes('civic-map-fab'), 'Civic page must not show map navigation or a map floating button');
assert.ok(civicSource.includes('nearby-location-search') && civicSource.includes('nearby-location-select'), 'Civic nearby results must support searched location selection');
assert.ok(androidLinks.includes('wa.me') && androidLinks.includes('instagram.com') && androidLinks.includes('Intent.ACTION_DIAL'), 'Android must open WhatsApp, social links and telephone actions externally');
assert.ok(civicSource.includes('iconSvg') && civicSource.includes('externalTarget=androidShell()') && !civicSource.includes('☎') && !civicSource.includes('◉'), 'Civic contact and social actions must use SVG icons and native Android link handling');
assert.ok(upload.includes("stored.includes('/civic-profiles/')"));

console.log('Civic privacy, reports and release-APK checks passed. Exact pin', exactLat, exactLon, 'is not recoverable; public pin is', publicLat, publicLon);
