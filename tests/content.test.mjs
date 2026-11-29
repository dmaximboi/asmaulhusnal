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
const html = readFileSync(new URL('../web/app.html', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../web/sw.js', import.meta.url), 'utf8');
assert.ok(html.includes('<script src="rabbana.js"></script>'), 'The app must load Rabbana data');
assert.ok(sw.includes("'rabbana.js'"), 'The service worker must cache Rabbana data offline');
console.log("Rabbana, Arabic Word Cross and directory schema safety checks passed.");
