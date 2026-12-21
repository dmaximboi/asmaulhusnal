import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import vm from 'node:vm';

const context = { window: {} };
vm.runInNewContext(readFileSync(new URL('../web/rabbana.js', import.meta.url), 'utf8'), context);
const entries = context.window.AsmaRabbana;

assert.ok(Array.isArray(entries), 'Rabbana data must be an array');
assert.equal(entries.length, 40, 'The collection must contain 40 entries');
assert.equal(new Set(entries.map(item => item.id)).size, 40, 'Every entry must have a unique ID');
for (const item of entries) {
  assert.ok(item.ar && item.tr && item.en && item.fr && item.ref, `Entry ${item.id} is missing required content`);
  assert.match(item.ref, /^Qur'an \d+:\d+$/, `Entry ${item.id} needs a Qur'an verse reference`);
}
const games = JSON.parse(readFileSync(new URL('../web/content/games.json', import.meta.url), 'utf8'));
const wordById = new Map(games.words.map(word => [word.id, word]));
assert.ok(games.cross.length >= 30, 'Arabic Word Cross must contain at least 30 levels');
for (const level of games.cross) {
  assert.ok(level.words.length >= 2, `Cross level ${level.n} must contain multiple words`);
  const cells = new Map();
  for (const placement of level.words) {
    const word = wordById.get(placement.id);
    assert.ok(word, `Cross level ${level.n} references missing word ${placement.id}`);
    for (let i = 0; i < word.letters.length; i++) {
      const row = placement.dir === 'v' ? placement.r + i : placement.r;
      const col = placement.dir === 'h' ? placement.c + i : placement.c;
      assert.ok(row >= 0 && row < level.h && col >= 0 && col < level.w, `Cross level ${level.n} has an out-of-bounds cell`);
      const key = row + ',' + col;
      if (cells.has(key)) assert.equal(cells.get(key), word.letters[i], `Cross level ${level.n} has an invalid crossing`);
      cells.set(key, word.letters[i]);
    }
  }
}
const schema = readFileSync(new URL('../db/migrations/001_civic_directory.sql', import.meta.url), 'utf8');
const appSource = readFileSync(new URL('../web/app.js', import.meta.url), 'utf8');
for (const table of ['directory_profiles', 'directory_private_locations', 'directory_services', 'directory_reports', 'directory_admins']) {
  assert.ok(schema.includes(`alter table public.${table} enable row level security`), `${table} must have RLS enabled`);
}
assert.ok(schema.includes('auth.user_id()'), 'Ownership must use the authenticated Neon user ID');
assert.ok(schema.includes('directory_protect_profile_moderation'), 'Profile approval must be moderator-controlled');
assert.ok(schema.includes('directory_protect_service_moderation'), 'Service approval must be moderator-controlled');
const saveRpc = schema.slice(schema.indexOf('create or replace function public.directory_save_profile'), schema.indexOf('revoke all on function public.directory_save_profile'));
assert.ok(saveRpc.includes('security definer') && saveRpc.includes('auth.user_id()'), 'The save RPC must use a narrow privileged function while binding writes to the authenticated owner');
const publicViewsStart = schema.indexOf('create or replace view public.directory_public_profiles');
const publicViewsEnd = schema.indexOf('-- Remove inherited/default grants', publicViewsStart);
const publicViews = schema.slice(publicViewsStart, publicViewsEnd);
assert.ok(!/latitude|longitude/i.test(publicViews), 'Public views must not expose precise coordinates');
assert.ok(publicViews.includes("case when contact_visibility = 'public'"), 'Phone details must be opt-in public');
assert.ok(publicViews.includes("case when p.contact_visibility = 'public'"), 'Service cards must respect contact visibility');
assert.ok(!/grant select on public\.directory_profiles, public\.directory_services to anonymous/i.test(schema), 'Anonymous users must not read base tables');

assert.ok(schema.includes('social_platform text') && schema.includes('social_handle text'), 'Civic profiles must support a named social platform and handle');
assert.ok(schema.includes('private_address text'), 'A submitted street-address label must be stored in the private location table');
assert.ok(schema.includes('search_terms text[]'), 'Service listings must support searchable related keywords');
assert.ok(schema.includes('directory_search_services('), 'Civic must provide a database-backed service search function');
assert.ok(schema.includes("when c.distance_km < 2 then '0–2 km'"), 'Proximity search must return coarse distance bands');
const searchFunction = schema.slice(schema.indexOf('returns table ('), schema.indexOf('language plpgsql', schema.indexOf('returns table (')));
assert.ok(!/\blatitude double precision|\blongitude double precision/i.test(searchFunction), 'The Civic search function must never return exact provider coordinates');
assert.ok(searchFunction.includes('map_latitude double precision') && searchFunction.includes('map_longitude double precision') && schema.includes('round(loc.latitude::numeric, 2)'), 'Public Civic map pins must be rounded approximate coordinates');
assert.ok(schema.includes("case when p.contact_visibility = 'public' then p.contact_phone else null end"), 'Search results must keep phone visibility opt-in');

const html = readFileSync(new URL('../web/app.html', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../web/sw.js', import.meta.url), 'utf8');
assert.ok(html.includes('<script src="rabbana.js"></script>'), 'The app must load Rabbana data');
assert.ok(sw.includes("'rabbana.js'"), 'The service worker must cache Rabbana data offline');

const gameSource = readFileSync(new URL('../web/games.js', import.meta.url), 'utf8');
const islandSource = readFileSync(new URL('../web/island.js', import.meta.url), 'utf8');
const islandCss = readFileSync(new URL('../web/island.css', import.meta.url), 'utf8');
const appCss = readFileSync(new URL('../web/style.css', import.meta.url), 'utf8');
assert.ok(gameSource.includes('Math.min(50, 32 + Math.floor((n - 1) / 10) * 2)'), 'Word Cross should scale from 32 to 50 words as levels advance');

function seededShuffle(input, seed) {
  const values = input.slice();
  let state = seed >>> 0 || 1;
  for (let i = values.length - 1; i > 0; i--) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const j = state % (i + 1);
    [values[i], values[j]] = [values[j], values[i]];
  }
  return values;
}
function crossPlacementCount(levelNumber) {
  const bank = games.words.filter(word => word && word.id != null && Array.from(word.letters || '').length >= 3 && Array.from(word.letters || '').length <= 8);
  const size = Math.min(22, 18 + Math.floor((levelNumber - 1) / 25)), grid = Array.from({ length: size }, () => Array(size).fill(''));
  const directions = [[0,1],[1,0],[0,-1],[-1,0],[1,1],[1,-1],[-1,1],[-1,-1]];
  const seed = (levelNumber * 7919 + 104729) >>> 0;
  const targetCount = Math.min(50, 32 + Math.floor((levelNumber - 1) / 10) * 2);
  const chosen = seededShuffle(bank, seed).slice(0, Math.min(targetCount, bank.length)).sort((a,b) => Array.from(b.letters).length - Array.from(a.letters).length);
  let placed = 0;
  chosen.forEach((word, wordIndex) => {
    const chars = Array.from(word.letters);
    for (let attempt = 0; attempt < 900; attempt++) {
      const direction = seededShuffle(directions, seed + wordIndex * 131 + attempt)[0];
      const row = (Math.imul(seed + wordIndex * 97 + attempt * 17, 1664525) >>> 0) % size;
      const col = (Math.imul(seed + wordIndex * 193 + attempt * 31, 1013904223) >>> 0) % size;
      const endRow = row + direction[0] * (chars.length - 1), endCol = col + direction[1] * (chars.length - 1);
      if (endRow < 0 || endRow >= size || endCol < 0 || endCol >= size) continue;
      let valid = true;
      for (let j = 0; j < chars.length; j++) {
        const rr = row + direction[0] * j, cc = col + direction[1] * j;
        if (grid[rr][cc] && grid[rr][cc] !== chars[j]) { valid = false; break; }
      }
      if (!valid) continue;
      for (let j = 0; j < chars.length; j++) grid[row + direction[0] * j][col + direction[1] * j] = chars[j];
      placed++;
      break;
    }
  });
  return placed;
}
const crossCounts = Array.from({ length: 100 }, (_, index) => crossPlacementCount(index + 1));
assert.ok(Math.min(...crossCounts) >= 32, 'Each of the first 100 generated Word Cross levels must contain at least 32 words');
assert.equal(crossCounts[0], 32, 'The first Word Cross level should start with 32 words');
assert.equal(crossCounts[99], 50, 'Word Cross should scale up to 50 words by level 100');
function crossDiagCount(levelNumber) {
  const bank = games.words.filter(word => word && word.id != null && Array.from(word.letters || '').length >= 3 && Array.from(word.letters || '').length <= 8);
  const size = Math.min(22, 18 + Math.floor((levelNumber - 1) / 25)), grid = Array.from({ length: size }, () => Array(size).fill(''));
  const dirs = [[0,1],[1,0],[0,-1],[-1,0],[1,1],[1,-1],[-1,1],[-1,-1]];
  const diagDirs = [[1,1],[1,-1],[-1,1],[-1,-1]];
  const seed = (levelNumber * 7919 + 104729) >>> 0;
  const targetCount = Math.min(50, 32 + Math.floor((levelNumber - 1) / 10) * 2);
  const chosen = seededShuffle(bank, seed).slice(0, Math.min(targetCount, bank.length)).sort((a,b) => Array.from(b.letters).length - Array.from(a.letters).length);
  const placedIds = {};
  let diag = 0;
  function tryPlace(word, wordIndex, dirList, salt) {
    if (placedIds[word.id]) return false;
    const chars = Array.from(word.letters);
    for (let attempt = 0; attempt < 900; attempt++) {
      const direction = seededShuffle(dirList, seed + wordIndex * 131 + attempt + salt)[0];
      const row = (Math.imul(seed + wordIndex * 97 + attempt * 17, 1664525) >>> 0) % size;
      const col = (Math.imul(seed + wordIndex * 193 + attempt * 31, 1013904223) >>> 0) % size;
      const endRow = row + direction[0] * (chars.length - 1), endCol = col + direction[1] * (chars.length - 1);
      if (endRow < 0 || endRow >= size || endCol < 0 || endCol >= size) continue;
      let valid = true;
      for (let j = 0; j < chars.length; j++) {
        const rr = row + direction[0] * j, cc = col + direction[1] * j;
        if (grid[rr][cc] && grid[rr][cc] !== chars[j]) { valid = false; break; }
      }
      if (!valid) continue;
      for (let j = 0; j < chars.length; j++) grid[row + direction[0] * j][col + direction[1] * j] = chars[j];
      placedIds[word.id] = true;
      if (direction[0] !== 0 && direction[1] !== 0) diag++;
      return true;
    }
    return false;
  }
  const minDiag = Math.max(8, Math.ceil(targetCount * 0.3));
  let diagPlaced = 0;
  chosen.forEach((word, wordIndex) => {
    if (diagPlaced >= minDiag) return;
    if (tryPlace(word, wordIndex, diagDirs, 3)) diagPlaced++;
  });
  chosen.forEach((word, wordIndex) => { tryPlace(word, wordIndex, dirs, 0); });
  return diag;
}
assert.ok(crossDiagCount(1) >= 8, 'Level 1 Word Cross must include diagonal words');
assert.ok(crossDiagCount(10) >= 8, 'Later Word Cross levels must keep diagonal words');
assert.ok(gameSource.includes('Math.min(50, 32 + Math.floor((n - 1) / 10) * 2)') && gameSource.includes('Math.min(22, 18 + Math.floor((n - 1) / 25))'), 'Word Cross word count and grid size must scale with level');

assert.ok(gameSource.includes('lv.grid'), 'Word Cross should render a full letter-search grid');
assert.ok(gameSource.includes('const dirs = [[0,1],[1,0],[0,-1],[-1,0],[1,1],[1,-1],[-1,1],[-1,-1]]'), 'Word placement must support horizontal, vertical and diagonal directions');
assert.ok(gameSource.includes('minDiag') && gameSource.includes('diagDirs') && gameSource.includes("dir: slant ? 'd'"), 'Each Word Cross level must place a block of diagonal words');
assert.ok(gameSource.includes('function showHitPop') && gameSource.includes('gameWordOk') && gameSource.includes('game-hit-layer'), 'A found Word Cross word must show a correct popup');
assert.ok(gameSource.includes('function cellsOnSegment') && gameSource.includes('ar !== ac') && gameSource.includes('game-trace-lines'), 'Word Cross must lock traces to a straight line and draw a matching stroke');
assert.ok(gameSource.includes('sameKeys(keys, path)') && gameSource.includes("p.dir === 'd'"), 'A Word Cross match must follow the placed path, including diagonal words');
function cellsOnSegment(fromKey, toKey) {
  const a = fromKey.split(',').map(Number), b = toKey.split(',').map(Number);
  const dr = b[0] - a[0], dc = b[1] - a[1];
  const ar = Math.abs(dr), ac = Math.abs(dc);
  if (ar === 0 && ac === 0) return [fromKey];
  if (ar !== 0 && ac !== 0 && ar !== ac) return null;
  const n = Math.max(ar, ac), keys = [];
  for (let i = 0; i <= n; i++) keys.push((a[0] + dr / n * i) + ',' + (a[1] + dc / n * i));
  return keys;
}
assert.deepEqual(cellsOnSegment('0,0', '0,3'), ['0,0', '0,1', '0,2', '0,3']);
assert.deepEqual(cellsOnSegment('0,0', '3,0'), ['0,0', '1,0', '2,0', '3,0']);
assert.deepEqual(cellsOnSegment('0,0', '3,3'), ['0,0', '1,1', '2,2', '3,3']);
assert.deepEqual(cellsOnSegment('2,2', '0,0'), ['2,2', '1,1', '0,0']);
assert.equal(cellsOnSegment('0,0', '2,3'), null);
assert.ok(gameSource.includes("k === 'cross' ? 9999"), 'Word Cross should continue beyond the original fixed level pack');
assert.ok(islandSource.includes("t('stopAdhan')"), 'The Island must expose an explicit Stop Adhan action');
assert.ok(islandSource.includes('aud.loop = false') && !islandSource.includes('aud.loop = true'), 'Island adhan must play once, not loop');
assert.ok(appSource.includes('aud.loop = false') && !appSource.includes('aud.loop = true'), 'In-app adhan must play once, not loop');
assert.ok(readFileSync(new URL('../android/app/src/main/java/online/digital26/asmaclock/AdhanPlayerService.kt', import.meta.url), 'utf8').includes('mp.isLooping = false'), 'Android adhan must play the recording once');
assert.ok(islandSource.includes('function finishIslandGesture'), 'Island swipe navigation must have a shared pointer completion handler');
assert.ok(islandSource.includes('mode === \'e\' && dy > 32'), 'Swiping up should move to the next Island page');
assert.ok(islandCss.includes('touch-action:none'), 'Island must accept touch swipes without browser gesture interception');
assert.ok(appCss.includes('.game-trace-grid.word-search .game-cell'), 'Word-search tiles must be compact');
assert.match(sw, /const CACHE = 'asma-v\d+'/, 'The service worker must use a versioned offline cache');


const adhkarContext = { window: {} };
vm.runInNewContext(readFileSync(new URL('../web/adhkar.js', import.meta.url), 'utf8'), adhkarContext);
const adhkar = adhkarContext.window.AsmaAdhkar;
assert.ok(Array.isArray(adhkar), 'Morning and evening adhkar must load as an array');
assert.equal(adhkar.length, 37, 'The supplied adhkar collection must contain exactly 37 entries');
assert.equal(new Set(adhkar.map(item => item.id)).size, 37, 'Adhkar IDs must be unique');
for (const item of adhkar) {
  const morning = item.morning || item;
  const evening = item.evening || item;
  assert.ok(item.title && item.en && item.ref, `Adhkar ${item.id} needs a title, meaning and source note`);
  assert.ok(morning.ar && morning.tr, `Morning adhkar ${item.id} needs Arabic and transliteration`);
  assert.ok(evening.ar && evening.tr, `Evening adhkar ${item.id} needs Arabic and transliteration`);
}
assert.ok(adhkar.find(item => item.id === 12).evening.ar.includes('أَمْسَيْنَا'), 'The evening dominion dhikr must use its evening wording');
assert.ok(adhkar.find(item => item.id === 14).evening.tr.includes('amsayna'), 'The bika dhikr must use the reported evening variant');
assert.ok(adhkar.find(item => item.id === 25).evening.tr.includes('amsaytu'), 'The witness dhikr must use its evening form');
assert.ok(adhkar.find(item => item.id === 15).evening.tr.includes('amsaytu'), 'The disputed blessing report must use its evening wording');
assert.equal(adhkar.find(item => item.id === 15).count, 3, 'The disputed report itself specifies three repetitions');
assert.ok(adhkar.find(item => item.id === 30).note.includes('disputed'), 'The Abu Dawud 5084 grading disagreement must be disclosed');
assert.ok(!adhkar.find(item => item.id === 27).tr.includes('wa rasoolaa'), 'The contentment dhikr must match the cited nabiyyan wording');
assert.equal(adhkar.find(item => item.id === 35).count, 100, 'The general istighfar report specifies 100 repetitions during the day');
assert.equal(adhkar.find(item => item.id === 23).morningCount, 3, 'The Fajr-specific dhikr count must appear only in the morning tab');
assert.equal(adhkar.find(item => item.id === 23).eveningCount, null, 'The Fajr-specific dhikr must not show an evening count');
assert.equal(adhkar.find(item => item.id === 33).eveningCount, null, 'The 100-count morning formula must not be presented as an evening repetition');
assert.equal(adhkar.find(item => item.id === 15).eveningCount, 3, 'The disputed blessing report itself states three repetitions in the evening as well as morning');
assert.equal(adhkar.find(item => item.id === 28).eveningCount, undefined, 'The place-stopping refuge dua must not be assigned an unsupported evening repetition count');
assert.match(adhkar.find(item => item.id === 30).note, /da.if|weak/i, 'The weak Abu Dawud 5084 report must be clearly labelled');
assert.match(adhkar.find(item => item.id === 15).note, /fabricated|weak/i, 'Unverified wording must not be presented as authenticated');
assert.ok(html.includes('<script src="adhkar.js"></script>'), 'The app must load the adhkar collection');
assert.ok(sw.includes("'adhkar.js'"), 'The service worker must cache adhkar data offline');

assert.ok(readFileSync(new URL('../web/app.js', import.meta.url), 'utf8').includes("duaTab === 'morning' || duaTab === 'evening'"), 'Both morning and evening tabs must render the adhkar collection');


const civicSource = readFileSync(new URL('../web/civic.js', import.meta.url), 'utf8');
assert.ok(civicSource.includes("SITE = 'https://asmaulhusnal.vercel.app'") && civicSource.includes("return '/api'"), 'Civic on Vercel must call /api, and the APK must fall back to the Vercel origin');
const vercelJson = readFileSync(new URL('../vercel.json', import.meta.url), 'utf8');
assert.ok(vercelJson.includes('"outputDirectory": "web"') && vercelJson.includes('/civic.html') && vercelJson.includes('/docs.html'), 'Vercel must publish web/ and rewrite /civic and /docs');
assert.ok(readFileSync(new URL('../api/civic-config.js', import.meta.url), 'utf8').includes('attach(handler)'), 'Vercel /api routes must export the Civic handlers');
const civicConfig = readFileSync(new URL('../api/civic-config.js', import.meta.url), 'utf8');
const civicEnv = readFileSync(new URL('../api/_civic-env.js', import.meta.url), 'utf8');
const civicImageUpload = readFileSync(new URL('../api/civic-image-upload.js', import.meta.url), 'utf8');
const headersSource = readFileSync(new URL('../vercel.json', import.meta.url), 'utf8');
const desktopMain = readFileSync(new URL('../desktop/main.js', import.meta.url), 'utf8');

assert.ok(html.includes('href="civic.html"') && html.includes('home-shortcut') && !html.includes('data-tab="civic"') && !html.includes('id="v-civic"'), 'Civic must open from the header shortcut, not the bottom nav');
assert.ok(html.includes('<script src="civic.js"></script>'), 'Civic client must load in the shared web app');
assert.ok(!headersSource.includes('https://esm.sh') && !headersSource.includes('https://unpkg.com') && headersSource.includes('https://*.neon.tech') && !headersSource.includes('https://tile.openstreetmap.org') && !headersSource.includes('nominatim.openstreetmap.org') && !civicSource.includes('map-tile') && !civicSource.includes('leaflet'), 'Civic must use search-first location selection without loading maps or tile providers');
assert.ok(civicSource.includes('nearby-location-search') && civicSource.includes('nearby-location-select') && civicSource.includes('civic.nearby.location'), 'Civic must let users search, select and save a nearby location without a map');
assert.ok(desktopMain.includes('contextIsolation: true') && desktopMain.includes('nodeIntegration: false') && desktopMain.includes('sandbox: true'), 'Electron windows must use context isolation, disabled Node integration and renderer sandboxing');
assert.ok(appSource.includes("tab === 'civic'") && appSource.includes('civic.html') && appSource.includes('window.AsmaBack'), 'The header Civic page must return to Asma Clock on hardware back');
assert.ok(appSource.includes('sourceHisnLink') && appSource.includes('sourceDorarLink') && appSource.includes('Dua & Adhkar App'), 'Settings must credit the Qur’an, hadith, Hisn al-Muslim, grading and Dua & Adhkar app sources');
assert.ok(appSource.includes('data-act="adhanPreview"') && appSource.includes('previewSelectedAdhan') && appSource.includes('premiumAdhanLibrary') && appSource.includes('premiumAdhanDownload') && appSource.includes('selectedAdhanChoice'), 'Adhan choices must be visible, previewable and assignable per prayer from the private premium library');
assert.ok(appSource.includes('CapacitorHttp') && appSource.includes('nativeHttp.post') && JSON.parse(readFileSync(new URL('../capacitor.config.json', import.meta.url), 'utf8')).plugins.CapacitorHttp.enabled, 'Android bug reports must use native HTTP to avoid WebView CORS preflight failures');
assert.ok(appSource.includes('savedLocations') && appSource.includes('savePlace') && appSource.includes('usePlace'), 'Prayer location settings must support saved Home and Workplace places');
assert.ok(appSource.includes('resolveLocationTimeZoneSafe') && appSource.includes('timeZoneFallback') && appSource.includes('retryLocationTimezone'), 'Location selection must not fail entirely when the timezone provider is unavailable; it must show a visible device-zone fallback');
const fastNoticeService = readFileSync(new URL('../android/app/src/main/java/online/digital26/asmaclock/FastNoticeService.kt', import.meta.url), 'utf8');
assert.ok(fastNoticeService.includes('noticeId.startsWith("fast-morn-")') && fastNoticeService.includes('speakText = ""') && fastNoticeService.includes('if (speakText.isBlank())'), 'Fasting notifications must remain text-only even when an older alarm is still scheduled');
assert.ok(appSource.includes('aboutTitle') && appSource.includes('aboutBody') && appSource.includes('about-app'), 'Settings must include a multilingual About Asma Clock section before the source credits');
assert.ok(sw.includes("'civic.js'") && sw.includes("'civic.html'") && sw.includes("'civic-settings.html'") && sw.includes("'civic.css'") && sw.includes('asma-v116') && !sw.includes('vendor/leaflet/leaflet.js') && sw.includes('vendor/neon-js.js') && sw.includes('icons/civic-logo.jpg'), 'Civic home, dedicated settings page, client and assets must be cached and invalidate the previous offline cache');
assert.ok(readFileSync(new URL('../web/manifest.webmanifest', import.meta.url), 'utf8').includes('icons/civic-logo.jpg') && !readFileSync(new URL('../web/manifest.webmanifest', import.meta.url), 'utf8').includes('icon-192.png'), 'The installed app icon must be the Civic logo');
assert.ok(readFileSync(new URL('../android/app/src/main/AndroidManifest.xml', import.meta.url), 'utf8').includes('@drawable/civic_logo'), 'The Android launcher must use the Civic logo');
assert.ok(existsSync(new URL('../android/app/src/main/res/drawable/civic_logo.jpg', import.meta.url)), 'The Android package must contain the Civic logo');
assert.ok(!existsSync(new URL('../web/icons/icon-192.png', import.meta.url)) && !existsSync(new URL('../android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png', import.meta.url)), 'The old clock launcher art must not remain');

const rootPackage = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const desktopPackage = JSON.parse(readFileSync(new URL('../desktop/package.json', import.meta.url), 'utf8'));
assert.equal(rootPackage.dependencies['@capacitor/android'], '6.2.2', 'Capacitor Android must remain on the patched 6.2.2 release');
assert.equal(rootPackage.dependencies['@capacitor/core'], '6.2.2', 'Capacitor core must match the patched Android runtime');
assert.equal(rootPackage.devDependencies['@capacitor/cli'], '6.2.2', 'Capacitor CLI must match the patched runtime');
assert.equal(rootPackage.overrides.tar, '8.1.3', 'Capacitor tooling must use patched node-tar');
assert.equal(rootPackage.overrides.glob, '14.0.7', 'Capacitor tooling must use patched glob');
assert.equal(rootPackage.overrides['cross-spawn'], '7.1.2', 'Capacitor tooling must use patched cross-spawn');
assert.equal(rootPackage.overrides.minimatch, '11.0.10', 'Capacitor tooling must use patched minimatch');
assert.equal(desktopPackage.devDependencies['electron-builder'], '26.18.1', 'Windows packaging must use the patched electron-builder line');
assert.equal(desktopPackage.devDependencies.electron, '45.5.0', 'Windows runtime must use supported Electron 45');
assert.equal(desktopPackage.overrides['extract-zip'], '2.0.2', 'Windows packaging must use patched extract-zip');
assert.equal(desktopPackage.build.nsis.include, 'build/installer.nsh', 'The Windows installer must enforce the minimum OS version');
const installerGuard = readFileSync(new URL('../desktop/build/installer.nsh', import.meta.url), 'utf8');
assert.ok(installerGuard.includes('CurrentBuildNumber') && installerGuard.includes('17763'), 'The installer must reject Windows builds older than Windows 10 1809');
const appVersion = JSON.parse(readFileSync(new URL('../web/version.json', import.meta.url), 'utf8'));
const androidBuild = readFileSync(new URL('../android/app/build.gradle', import.meta.url), 'utf8');
const buildCode = Number((androidBuild.match(/versionCode\s+(\d+)/) || [])[1]);
const buildName = (androidBuild.match(/versionName\s+"([^"]+)"/) || [])[1];
const runtimeBuild = Number((appSource.match(/const APP_BUILD = (\d+);/) || [])[1]);
const runtimeName = (appSource.match(/const APP_NAME = '([^']+)';/) || [])[1];
assert.ok(Number.isInteger(buildCode) && buildName, 'Android build metadata must be present');
assert.equal(appVersion.apkCode, buildCode, 'Web update manifest and Android build code must match');
assert.equal(appVersion.apkName, buildName, 'Web update manifest and Android version name must match');
assert.equal(runtimeBuild, buildCode, 'App runtime build code must match Android');
assert.equal(runtimeName, buildName, 'App runtime version name must match Android');
assert.ok(appSource.includes("alarms.openUrl({ url: String(url) })") && appSource.includes('data-act="updGo"') && !appSource.includes('target="_blank" rel="noopener noreferrer" data-act="updGo"'), 'Open download must ask the Android plugin to open the GitHub APK');
assert.ok(appSource.includes("hostname === 'localhost'") && appSource.includes('function nativeInstall'), 'The APK update check must treat https://localhost as a native install');
assert.ok(appSource.includes("'fast-morn-'") && appSource.includes("'fast-eve-'") && readFileSync(new URL('../web/content.js', import.meta.url), 'utf8').includes('Yaomul-Ithnayn') && readFileSync(new URL('../web/content.js', import.meta.url), 'utf8').includes('fastPlease'), 'Monday and Thursday fasting notices must be scheduled for the coming week with yawm names');
assert.ok(appSource.includes("'greet-'") && appSource.includes("'ramadan-eve-'") && appSource.includes("'greet-eve-'") && appSource.includes('AsmaMarkSalah') && appSource.includes('renderTaskBoard') && appSource.includes('taskSetup'), 'Salah tasks, Ramadan-eve and Islamic date greetings must be scheduled');
const letterBox = { window: {} };
vm.runInNewContext(readFileSync(new URL('../web/content.js', import.meta.url), 'utf8'), letterBox);
const letters = letterBox.window.AsmaData.AR_LETTERS;
const harakah = /[\u064B-\u0652]/;
'ابتثجحخدذرزسشصضطظعغفقكلمنهوي'.split('').forEach(ch => {
  assert.ok(letters[ch] && harakah.test(letters[ch].name) && letters[ch].tr, 'Letter ' + ch + ' needs a vocalized name and a latin label');
});
assert.equal(letterBox.window.AsmaData.arLetter('إ').name, 'أَلِف', 'Hamza on alif keeps the alif name');
assert.equal(letterBox.window.AsmaData.arLetter('ة').name, 'تَاء مَرْبُوطَة', 'Ta marbuta keeps its own name');
assert.ok(readFileSync(new URL('../android/app/src/main/java/online/digital26/asmaclock/ExactAlarmScheduler.kt', import.meta.url), 'utf8').includes('400000 + (id.hashCode()'), 'Each fasting and greeting notice must keep its own Android alarm id');
assert.ok(readFileSync(new URL('../android/app/src/main/java/online/digital26/asmaclock/AdhanPlayerService.kt', import.meta.url), 'utf8').includes('mark_salah') && readFileSync(new URL('../android/app/src/main/java/online/digital26/asmaclock/AdhanPlayerService.kt', import.meta.url), 'utf8').includes('ACTION_STOP'), 'Adhan notices must offer Stop adhan and Prayed');
assert.ok(readFileSync(new URL('../android/app/src/main/res/values/strings.xml', import.meta.url), 'utf8').includes('>Prayed<'), 'The Android adhan action must say Prayed');
assert.ok(appSource.includes("action: 'prayed'") && appSource.includes("action: 'stop-adhan'") && appSource.includes('task-check'), 'The web adhan notice must offer Stop adhan and Prayed, and a finished salah shows a check');
assert.ok(readFileSync(new URL('../web/index.html', import.meta.url), 'utf8').includes('img/acc-names.jpg') && !readFileSync(new URL('../web/index.html', import.meta.url), 'utf8').includes('land-shot') && readFileSync(new URL('../web/land.css', import.meta.url), 'utf8').includes('accordion-photo'), 'Landing must keep the original accordion layout and put photos only in that carousel');
assert.ok(appSource.includes("return 'civic.html'") && appSource.includes('isNativePlatform'), 'The APK Civic shortcut must open the bundled civic.html file, not a pretty URL on the website');
assert.ok(appSource.includes('startQiblaCompass') && appSource.includes('startCompass') && appSource.includes('submitAppReport'), 'Prayer times must use the native compass when present and Settings must post bug reports');
const redirects = readFileSync(new URL('../vercel.json', import.meta.url), 'utf8');
assert.ok(redirects.includes('/civic') && redirects.includes('/civic.html'), 'Vercel must rewrite /civic to civic.html');
const alarmsPlugin = readFileSync(new URL('../android/app/src/main/java/online/digital26/asmaclock/AsmaAlarmsPlugin.kt', import.meta.url), 'utf8');
assert.ok(alarmsPlugin.includes('fun startCompass') && alarmsPlugin.includes('TYPE_ROTATION_VECTOR') && alarmsPlugin.includes('TYPE_MAGNETIC_FIELD'), 'Android must expose a rotation-vector compass with magnetometer fallback');
assert.equal((alarmsPlugin.match(/override fun handleOnResume/g) || []).length, 1, 'Android alarms plugin must define handleOnResume only once');
assert.ok(appSource.includes('prayerOnScreen') && appSource.includes('#v-games'), 'Prayer TIME copy and game swipe must stay on the current prayer and the games tab');
assert.ok(appSource.includes('function foldSearch') && appSource.includes('dictHay') && appSource.includes('function dictMatch') && appSource.includes('dict-index'), 'Dictionary search must fold harakat, match compact English spellings, and use a side letter rail');
const dictBatch = JSON.parse(readFileSync(new URL('../web/content/dict.json', import.meta.url), 'utf8'));
assert.ok(dictBatch.words.length >= 240, 'The dictionary batch must grow with sourced Quranic and everyday entries');
assert.ok(dictBatch.words.some(w => Array.isArray(w.also) && w.also.includes('prayer')), 'Dictionary entries must carry English search aliases');
assert.ok(dictBatch.words.some(w => /jibril/i.test(w.tr) || (w.also || []).some(a => /jibril/i.test(a))), 'Jibril must be in the dictionary');
assert.ok(dictBatch.words.some(w => /mikaal|mikael|mikail/i.test(w.tr) || (w.also || []).some(a => /mikael|mikail|mikaal/i.test(a))), 'Mikaal must be in the dictionary');
assert.ok(dictBatch.words.some(w => (w.also || []).some(a => String(a).replace(/\s+/g, '').toLowerCase() === 'subhanallah') || /subhan/i.test(w.tr)), 'Subhan Allah must be searchable in English');
const salahLearn = readFileSync(new URL('../web/learn-salah.js', import.meta.url), 'utf8');
assert.ok(salahLearn.includes("id: 'jamah'") && salahLearn.includes("id: 'alone'"), 'Salah lessons must include congregational and individual accordions');
assert.ok(appSource.includes('id="salahQ"') && appSource.includes('function applySalahFilter') && appSource.includes("case 'salahHit'"), 'How to pray must search the salah cards in place and open the chosen card');
assert.ok(appSource.includes('medCollect(st, bits)') && appSource.includes('function salahSnippet'), 'How to pray search must read the whole card and show the matching passage');
assert.ok(readFileSync(new URL('../web/content.js', import.meta.url), 'utf8').includes('salahSearch:"Search titles and card text"'), 'How to pray search must have an English placeholder');
assert.ok(salahLearn.includes('اللَّهُ أَكْبَرُ') && salahLearn.includes('قَدْ قَامَتِ الصَّلَاةُ'), 'Adhan and iqamah Arabic must be vocalised');
const civicCss = readFileSync(new URL('../web/civic.css', import.meta.url), 'utf8');
assert.ok(civicCss.includes('#d4b15a') && !civicCss.includes('linear-gradient(135deg,#3b7dff'), 'Civic home must use gold, dark and brown without rainbow tiles');
assert.ok(readFileSync(new URL('../web/style.css', import.meta.url), 'utf8').includes('repeat(7,minmax(0,1fr))'), 'Bottom nav must fill seven tabs after Civic moved to the header');

assert.ok(civicSource.includes('vendor/neon-js.js') && !civicSource.includes('leaflet'), 'Civic must load the vendored Neon Auth client without a map library');
assert.ok(civicSource.includes("host.endsWith('.vercel.app')") && civicSource.includes("return '/api'"), 'Vercel hosts must call /api on the same origin');
assert.ok(civicSource.includes("client.rpc('directory_search_services'"), 'Civic search must query the database, not mock listings');
assert.ok(civicSource.includes("client.rpc('directory_save_profile'"), 'Civic profile and services must be submitted through the atomic RLS-protected RPC');
assert.ok(civicSource.includes("client.rpc('directory_my_profile')"), 'Civic private contact fields must be fetched through the owner-only RPC');
assert.ok(civicSource.includes('client.auth.token()'), 'ImageKit signing must use the Neon JWT endpoint, not the opaque session cookie');
assert.ok(!civicSource.includes('map-tile') && !civicSource.includes('renderResultsMap') && !civicSource.includes('leaflet.map'), 'Civic must not render any map or request map tiles');
assert.ok(civicSource.includes('nearby-location-search') && civicSource.includes('nearby-location-select'), 'Civic nearby location search must expose selectable location results');
assert.ok(civicSource.includes('function groupResults(items)') && civicSource.includes('grouped.get(key).services.push'), 'Civic search results must group multiple services under one person');
assert.ok(civicSource.includes('service_category:item.service_category') && civicSource.includes('service_description:item.service_description'), 'Grouped Civic cards must map the actual service_category and service_description RPC fields');
assert.ok(civicSource.includes('limit_count:100'), 'Civic must fetch a broad result set before grouping multiple services per member');
assert.ok(civicSource.includes('private_address') && civicSource.includes('distance_band'), 'Civic must store the private address and show only approximate distance');
assert.ok(civicSource.includes("contact_visibility:'public', gender:get('gender')") && civicSource.includes('name="gender" required') && !civicSource.includes('name="contact_visibility"'), 'Civic phone numbers must be required and public by profile policy, with gender collected explicitly');
assert.ok(civicConfig.includes('getCivicEnvironment') && civicEnv.includes('DATA_API_URL') && civicEnv.includes('NEON_PREVIEW_DATABASE_URL'), 'The public config endpoint must resolve environment-specific public endpoints without exposing database credentials');
assert.ok(civicEnv.includes('AUTH_JWKS_URL') && civicConfig.includes('IMAGEKIT_URL_ENDPOINT'), 'Photo-upload readiness must require server-side ImageKit and environment-specific Neon JWT verification settings');
assert.ok(civicImageUpload.includes("payload.iss !== issuer") && civicImageUpload.includes("tokenHeader.alg !== 'EdDSA'"), 'Image uploads must verify the Neon Auth issuer and supported signing algorithm');
assert.ok(civicImageUpload.includes("key.kty === 'OKP'") && civicImageUpload.includes("key.crv === 'Ed25519'"), 'Image uploads must reject signing keys with an unexpected key type or curve');
assert.ok(civicImageUpload.includes('verifyUserToken') && civicImageUpload.includes('env.jwksUrl'), 'Image uploads must require a verified environment-specific Neon Auth JWT');
assert.ok(civicImageUpload.includes('1024 * 1024') && civicImageUpload.includes('upload.imagekit.io'), 'Image uploads must be size-limited and sent server-side to ImageKit');
assert.ok(civicImageUpload.includes("Buffer.from(privateKey + ':').toString('base64')"), 'ImageKit private credentials must remain server-side');
assert.ok(!civicSource.includes('IMAGEKIT_PRIVATE_KEY'), 'The browser must never contain the ImageKit private key');
assert.ok(schema.includes('directory_save_profile(') && schema.includes('security definer'), 'Civic submissions must use the owner-bound, atomic save RPC');
assert.ok(schema.includes('directory_my_profile()') && schema.includes('from public.directory_profiles p') && schema.includes('where p.user_id = auth.user_id()'), 'Private profile fields must be exposed only through the owner-scoped profile RPC');

const sqlFunctions = [...schema.matchAll(/create or replace function public\.([a-z_]+)/g)].map(match => match[1]);
assert.equal(sqlFunctions.length, new Set(sqlFunctions).size, 'Civic SQL functions must not be duplicated');
assert.equal((schema.match(/as \$\$/g) || []).length, (schema.match(/^\$\$;/gm) || []).length, 'Every Civic SQL dollar quote must be closed');
assert.ok(!/as \$(?!\$)/.test(schema), 'Civic SQL functions must not contain malformed single-dollar delimiters');
assert.ok(schema.includes('whatsapp_phone text check'), 'Civic profiles must retain a validated WhatsApp number field');
assert.ok(schema.includes("contact_visibility in ('private', 'public')"), 'Civic phone visibility must default to private rather than imply an unbuilt in-app chat');
assert.ok(schema.includes("Provide both latitude and longitude, or neither"), 'Civic proximity search must validate coordinate pairs');
assert.ok(schema.includes("jsonb_typeof(services_payload) is distinct from 'array'"), 'Civic atomic submission must validate JSON arrays safely');

assert.ok(civicSource.includes("client.rpc('is_directory_admin')") && civicSource.includes("client.rpc('directory_moderation_queue')") && civicSource.includes("client.rpc('directory_review_profile'"), 'Civic must include a real moderator review workflow');
assert.ok(civicSource.includes("location.protocol==='capacitor:'") && civicSource.includes('nativeAuth'), 'The app must not launch broken embedded Google OAuth on native shells');
assert.ok(civicSource.includes('price_type:priceType'), 'Additional Civic services must use the selected price settings');
assert.ok(civicSource.includes("cuisine:['cook'") && civicSource.includes('mécanicien') && civicSource.includes('طبخ'), 'Civic keyword matching must support French and Arabic service terms');
assert.ok(schema.includes('directory_moderation_queue()') && schema.includes('directory_review_profile('), 'Civic moderation must be implemented in protected database functions');
assert.ok(schema.includes('directory_owns_profile(target_profile_id uuid)') && schema.includes('directory_profile_is_approved(target_profile_id uuid)') && schema.includes('public.directory_owns_profile(profile_id)'), 'Civic RLS must use safe ownership helpers instead of broad profile-table reads');

const saveProfileFunction = schema.slice(schema.indexOf('create or replace function public.directory_save_profile'), schema.indexOf('-- Return private contact fields'));
assert.ok(saveProfileFunction.includes('security definer') && saveProfileFunction.includes('user_id, display_name') && saveProfileFunction.includes('current_user_id'), 'Civic writes must run through an owner-locked RPC');
assert.ok(saveProfileFunction.includes("moderation_status = 'pending'") && saveProfileFunction.includes('is_verified = false'), 'Saving an approved Civic profile must return it to pending review');
assert.ok(civicSource.includes("t('unavailable')") && civicSource.includes("[Civic Google sign-in]") && civicSource.includes('status(signInStatus(err), true)'), 'Civic Google failures stay user-facing and are written to the console');
assert.ok(civicImageUpload.includes("Too many photo uploads") && civicImageUpload.includes("corsHeaders"), 'Image uploads must rate-limit and restrict CORS');
assert.ok(civicConfig.includes('corsHeaders') && !civicConfig.includes("Access-Control-Allow-Origin': '*'"), 'Civic config must not use wildcard CORS');
assert.ok(!schema.includes('grant delete on public.directory_profiles to authenticated') && !schema.includes('grant delete on public.directory_services to authenticated') && !schema.includes('grant delete on public.directory_private_locations to authenticated'), 'Civic base tables must not expose direct write grants');

assert.ok(!schema.includes('grant select on public.directory_services to authenticated'), 'Civic users must not read private moderation notes from service rows');
assert.ok(schema.includes('moderation_note text') && schema.includes('reviewed_by text'), 'Civic moderation decisions must be auditable');



console.log("Qur’anic content, 37-item adhkar, Arabic word search, Island gestures and Civic integration safety checks passed.");

const civicLanding = readFileSync(new URL('../web/civic.html', import.meta.url), 'utf8');
const civicLandingCss = readFileSync(new URL('../web/civic.css', import.meta.url), 'utf8');
assert.ok(civicLanding.includes('id="v-civic"') && civicLanding.includes('civic.js') && !civicLanding.includes('window.AsmaCivic.render()'), 'Standalone Civic landing page must mount through the CSP-safe Civic client');
assert.ok(civicSource.includes("if (document.getElementById('v-civic')) render();"), 'Civic client must auto-render its standalone page without an inline script blocked by CSP');
assert.ok(civicLanding.includes('CIVIC') && !civicLanding.includes('admin.html'), 'Civic landing page must hide moderator route details');
assert.ok(civicLandingCss.includes('.civic-logo-mark') && civicLandingCss.includes('.civic-intro') && civicLandingCss.includes('.civic-feed-tabs') && civicLandingCss.includes('button.on::after') && civicLandingCss.includes('.civic-chips') && civicLandingCss.includes('background:#c9a882') && civicLandingCss.includes('flex:1 1 0'), 'Civic landing page must include its branded visual system');
assert.ok(civicSource.includes("el.hidden = true") && civicSource.includes("id=\"civic-status\" hidden"), 'Civic must hide the connected status line');
assert.ok(!civicLanding.includes('civic-wave') && !civicLanding.includes('civic-tiles') && civicLanding.includes('data-jump="offer"') && civicLanding.includes('data-jump="profile"'), 'Civic home chips stay Nearby, Search, Offer work and Profile');
assert.ok(civicLanding.includes('icons/civic-logo.jpg') && civicLanding.includes('civic-account') && civicLanding.includes('civic-reload') && civicLanding.includes('civic-welcome'), 'Civic home must use the Civic logo, Google account control, reload control and welcome banner');
const landingHome = readFileSync(new URL('../web/index.html', import.meta.url), 'utf8');
assert.ok(landingHome.includes('href="/civic"') && !html.includes('admin.html') && !html.includes('Moderator'), 'Asma Clock home must expose Civic without moderator shortcut');
assert.ok(landingHome.includes('id="features"') && !landingHome.includes('id="soon"') && !landingHome.includes('soon-grid') && landingHome.includes('feat-grid') && landingHome.includes('featCivicH') && landingHome.includes('featLearnH') && landingHome.includes('featMedH') && landingHome.includes('featClockH') && landingHome.includes('featGamesH') && landingHome.includes('href="/docs"') && landingHome.includes('luma-stats') && landingHome.includes('land-hills'), 'The landing page must list the shipped catalogue (clock, Civic, games, Learn, roots) with a Docs link and no Soon block');
assert.ok(landingHome.includes('class="home-tabs"') && landingHome.includes('href="/civic"') && landingHome.includes('navClock'), 'The landing home tabs must keep Civic visible on phones');
assert.ok(landingHome.includes('data-lang-cycle') && !landingHome.includes('data-lang="fr"'), 'Landing language control is one cycling button');
assert.ok(!existsSync(new URL('../web/civic/index.html', import.meta.url)), 'A civic/ folder must not shadow the /civic rewrite');
const docsPage = readFileSync(new URL('../web/docs.html', import.meta.url), 'utf8');
assert.ok(docsPage.includes('href="/land.css"') && docsPage.includes('src="/docs.js"') && docsPage.includes('id="civic"') && docsPage.includes('id="sign"') && docsPage.includes('doc-shell') && docsPage.includes('data-lang-cycle'), 'Public /docs must explain Civic and Google sign-in without inline scripts');
assert.ok(redirects.includes('/docs') && redirects.includes('/docs.html') && redirects.includes('/Docs'), 'Vercel must rewrite /docs to docs.html');
assert.ok(sw.includes("'docs.html'") && sw.includes("'docs.js'"), 'The service worker must cache the public documentation page');
assert.ok(existsSync(new URL('../DOCUMENT.md', import.meta.url)), 'The repository must keep one public Markdown system document');
assert.ok(!existsSync(new URL('../README.md', import.meta.url)) && !existsSync(new URL('../docs/PROJECT.md', import.meta.url)) && !existsSync(new URL('../AGENTS.md', import.meta.url)), 'Older Markdown guides must not remain beside DOCUMENT.md');

const civicNativePlugin = readFileSync(new URL('../android/app/src/main/java/online/digital26/asmaclock/GoogleCredentialPlugin.java', import.meta.url), 'utf8');
const civicAdminAllowlist = readFileSync(new URL('../db/migrations/002_civic_admin_email_allowlist.sql', import.meta.url), 'utf8');
const androidGradle = readFileSync(new URL('../android/app/build.gradle', import.meta.url), 'utf8');
const mainActivity = readFileSync(new URL('../android/app/src/main/java/online/digital26/asmaclock/MainActivity.java', import.meta.url), 'utf8');
assert.ok(civicNativePlugin.includes('openBrowser') && civicNativePlugin.includes('/sign-in/social/init'), 'Android Civic auth must open only the Neon Google start address in the phone browser');
assert.ok(mainActivity.includes('deliverCivicAuth') && mainActivity.includes('civic-auth'), 'Android must return the Neon session verifier to Civic');
assert.ok(civicSource.includes('signInWithOAuth') && civicSource.includes('signInAndroid'), 'Civic must use website OAuth in the browser and the Android return flow in the APK');
assert.ok(civicSource.includes('SupabaseAuthAdapter'), 'Civic must use the neon-js adapter that maps those methods onto Managed Better Auth');
assert.ok(civicSource.includes('PUBLIC_CIVIC') && civicSource.includes('ep-frosty-poetry-bhy1c2x8'), 'Civic must keep public Neon Auth URLs when civic-config is missing');
assert.ok(civicNativePlugin.includes('setFilterByAuthorizedAccounts(false)'), 'Native Google sign-in must permit selecting an account not previously authorised');
assert.ok(civicNativePlugin.includes('return "timeout"') && civicNativePlugin.includes('return "unavailable"') && !civicNativePlugin.includes(', error)'), 'Native Google failures must reject with a short code, never the Play Services exception text');
assert.ok(civicSource.includes('function signInStatus') && civicSource.includes('signInTimeout') && civicSource.includes('signInUnavailable'), 'Civic must map Google timeout and device-unavailable failures to short user messages');
assert.ok(civicNativePlugin.includes('civic-review-portal-7m4q9x.html') && civicNativePlugin.includes('Intent.ACTION_VIEW'), 'Native moderator route must remain behind a session gate');
assert.ok(mainActivity.includes('registerPlugin(GoogleCredentialPlugin.class)') && mainActivity.includes('AsmaWebViewClient'), 'Android must register the native Google bridge and keep the WebView off the Google pages');
assert.ok(androidGradle.includes('androidx.credentials:credentials:1.3.0') && androidGradle.includes('googleid:1.1.1'), 'Android must include Credential Manager and Google ID dependencies');
assert.ok(civicAdminAllowlist.includes('directory_admin_email_allowlist') && !/@gmail\.com/.test(civicAdminAllowlist), 'Moderator emails must live in the private allowlist table, not in the committed migration');
assert.ok(civicAdminAllowlist.includes('u."emailVerified" is true') && civicAdminAllowlist.includes('coalesce(u.banned, false) is false'), 'Email allowlisting must require a verified, unbanned Neon Auth user');
assert.ok(civicAdminAllowlist.includes('never become moderators by default') && civicAdminAllowlist.includes('directory_admin_email_allowlist'), 'New Google emails must never auto-grant admin; only the Neon allowlist and directory_admins table can');
assert.ok(civicSource.includes("API+'/location-search?lat='") && civicSource.includes('store_here') && civicSource.includes('1024*1024'), 'Civic must reverse-geocode through the same-origin API and cap photos at 1 MB');
assert.ok(civicSource.includes('civic.nearby.location') && civicSource.includes('if (fillAddress) await setLocation') && civicSource.includes('nearby-location-search'), 'Civic must restore saved nearby locations, offer manual search and only fill listing address after explicit GPS use');
assert.ok(mainActivity.includes('AsmaBack') && mainActivity.includes('OnBackPressedCallback'), 'Android hardware back must ask the web app before leaving Asma Clock');
assert.ok(html.includes('https://asmaulhusnal.vercel.app') && html.includes('connect-src') && html.includes('photon.komoot.io'), 'The app must use the same-origin location-search proxy first, with a direct Photon fallback');
assert.ok(appSource.includes("locationSearchApi() + '?q='") && appSource.includes("locationSearchApi() + '?lat='") && civicSource.includes("API+'/location-search?q='") && civicSource.includes("API+'/location-search?lat='"), 'App and Civic location search must use the same-origin location-search API');
assert.ok(civicSource.includes("'/sign-in/social'") && civicSource.includes('civic-oauth-return.html'), 'Android must start Neon social sign-in and return through the Vercel page');
assert.ok(readFileSync(new URL('../android/app/src/main/java/online/digital26/asmaclock/ClockWidgetProvider.kt', import.meta.url), 'utf8').includes('WIDGET_TICK') && readFileSync(new URL('../android/app/src/main/AndroidManifest.xml', import.meta.url), 'utf8').includes('online.digital26.asmaclock.WIDGET_TICK'), 'The home widget must refresh from its own alarm as well as the live tick service');
assert.ok(civicSource.includes("y-startY>72") && civicLanding.includes('civic-account'), 'Civic must offer pull-to-refresh and a visible account control');
assert.ok(!civicSource.includes("window.addEventListener('error'"), 'Civic must not install a broad error listener that hides useful failures');
assert.ok(readFileSync(new URL('../android/app/src/main/res/xml/clock_widget_info.xml', import.meta.url), 'utf8').includes('targetCellHeight="3"'), 'Home-screen widget must pin with enough height for the clock and daily dua');
const islandService = readFileSync(new URL('../android/app/src/main/java/online/digital26/asmaclock/IslandOverlayService.kt', import.meta.url), 'utf8');
assert.ok(islandService.includes('timeLineClock') && islandService.includes('ic_island_sun') && islandService.includes('ic_island_moon'), 'Collapsed APK island must show a sun or moon icon instead of Arabic period words');
assert.ok(readFileSync(new URL('../android/app/src/main/res/layout/island_pill.xml', import.meta.url), 'utf8').includes('island_pill_sky'), 'The native island pill must include a sky icon view');
assert.ok(appCss.includes('font-size:clamp(9px,2.8vw,13.5px)') && appCss.includes('width:90%'), 'Word Cross cells must be 10 percent smaller');
const islandExpandedFlags = islandService.slice(islandService.indexOf('private fun expandedFlags()'), islandService.indexOf('private fun showWeb()'));
assert.ok(islandExpandedFlags.includes('FLAG_NOT_FOCUSABLE'), 'Expanded island must not take keyboard focus away from the app');
assert.ok(!islandService.includes('KEYCODE_BACK'), 'Expanded island must not consume Android hardware Back');
assert.ok(readFileSync(new URL('../web/names.js', import.meta.url), 'utf8').includes('الرَّحْمَٰنُ'), 'The 99 Names must use conventional harakat, not unvowelled Arabic');
