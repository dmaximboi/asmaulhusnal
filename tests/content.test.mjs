import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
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
for (const table of ['directory_profiles', 'directory_private_locations', 'directory_services', 'directory_reports', 'directory_admins']) {
  assert.ok(schema.includes(`alter table public.${table} enable row level security`), `${table} must have RLS enabled`);
}
assert.ok(schema.includes('auth.user_id()'), 'Ownership must use the authenticated Neon user ID');
assert.ok(schema.includes('directory_protect_profile_moderation'), 'Profile approval must be moderator-controlled');
assert.ok(schema.includes('directory_protect_service_moderation'), 'Service approval must be moderator-controlled');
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
assert.ok(!/latitude|longitude/i.test(searchFunction), 'The Civic search function must never return exact provider coordinates');
assert.ok(schema.includes("case when p.contact_visibility = 'public' then p.contact_phone else null end"), 'Search results must keep phone visibility opt-in');

const html = readFileSync(new URL('../web/app.html', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../web/sw.js', import.meta.url), 'utf8');
assert.ok(html.includes('<script src="rabbana.js"></script>'), 'The app must load Rabbana data');
assert.ok(sw.includes("'rabbana.js'"), 'The service worker must cache Rabbana data offline');

const gameSource = readFileSync(new URL('../web/games.js', import.meta.url), 'utf8');
const islandSource = readFileSync(new URL('../web/island.js', import.meta.url), 'utf8');
const islandCss = readFileSync(new URL('../web/island.css', import.meta.url), 'utf8');
const appCss = readFileSync(new URL('../web/style.css', import.meta.url), 'utf8');
assert.ok(gameSource.includes('Math.min(32, ws.length)'), 'Word Cross should target more than 30 words per board');
assert.ok(gameSource.includes('lv.grid'), 'Word Cross should render a full letter-search grid');
assert.ok(gameSource.includes('Math.max(Math.abs(r1 - r2), Math.abs(c1 - c2)) !== 1'), 'Word tracing should support diagonal neighbouring letters');
assert.ok(gameSource.includes("k === 'cross' ? 9999"), 'Word Cross should continue beyond the original fixed level pack');
assert.ok(islandSource.includes("t('stopAdhan')"), 'The Island must expose an explicit Stop Adhan action');
assert.ok(islandSource.includes('function finishIslandGesture'), 'Island swipe navigation must have a shared pointer completion handler');
assert.ok(islandSource.includes('mode === \'e\' && dy > 32'), 'Swiping up should move to the next Island page');
assert.ok(islandCss.includes('touch-action:none'), 'Island must accept touch swipes without browser gesture interception');
assert.ok(appCss.includes('.game-trace-grid.word-search .game-cell'), 'Word-search tiles must be compact');
assert.ok(sw.includes('asma-v39'), 'Offline cache must refresh after the game and Island changes');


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
assert.match(adhkar.find(item => item.id === 30).note, /da.if|weak/i, 'The weak Abu Dawud 5084 report must be clearly labelled');
assert.match(adhkar.find(item => item.id === 15).note, /not located|not independently verified/i, 'Unverified wording must not be presented as authenticated');
assert.ok(html.includes('<script src="adhkar.js"></script>'), 'The app must load the adhkar collection');
assert.ok(sw.includes("'adhkar.js'"), 'The service worker must cache adhkar data offline');
assert.ok(sw.includes('asma-v39'), 'Offline cache must refresh after adding the adhkar collection');
assert.ok(readFileSync(new URL('../web/app.js', import.meta.url), 'utf8').includes("duaTab === 'morning' || duaTab === 'evening'"), 'Both morning and evening tabs must render the adhkar collection');

console.log("Qur’anic content, 37-item adhkar, Arabic word search, Island gestures and directory schema safety checks passed.");
