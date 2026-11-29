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
  assert.match(item.ref, /^Qur'an \\d+:\\d+$/, `Entry ${item.id} needs a Qur'an verse reference`);
}
const html = readFileSync(new URL('../web/app.html', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../web/sw.js', import.meta.url), 'utf8');
assert.ok(html.includes('<script src="rabbana.js"></script>'), 'The app must load Rabbana data');
assert.ok(sw.includes("'rabbana.js'"), 'The service worker must cache Rabbana data offline');
console.log('Rabbana content: 40 entries, unique IDs, required fields, references and offline loading verified.');
