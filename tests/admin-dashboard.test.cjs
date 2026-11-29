const assert = require('node:assert/strict');
const fs = require('node:fs');

const html = fs.readFileSync('web/admin.html', 'utf8');
const js = fs.readFileSync('web/admin.js', 'utf8');
const civic = fs.readFileSync('web/civic.js', 'utf8');

assert.match(html, /Content-Security-Policy/);
assert.match(html, /<script src="admin\.js" defer><\/script>/);
assert.doesNotMatch(html, /<script(?:\s[^>]*)?>\s*[^<]/i, 'The admin page must not contain inline scripts.');
assert.match(js, /client\.auth\.signIn\.social\(\{\s*provider:\s*'google'/);
assert.match(js, /function isNativeShell\(\)/, 'Installed shells must not attempt the unfinished native OAuth flow.');
assert.match(js, /showWebOnly\(\)/, 'Installed shells must direct moderators to the web dashboard.');
assert.match(js, /client\.rpc\('is_directory_admin'\)/, 'Moderator status must be checked by the database.');
assert.match(js, /if \(!isAdmin\)/, 'A signed-in non-moderator must not see the queue.');
assert.match(js, /directory_moderation_queue/);
assert.match(js, /directory_review_profile/);
assert.match(civic, /href="admin\.html"/, 'Civic must link to the standalone moderator dashboard.');

console.log('Civic moderator dashboard security and wiring tests passed.');
