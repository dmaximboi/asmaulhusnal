const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const web = path.join(__dirname, '..', 'web');
const read = name => fs.readFileSync(path.join(web, name), 'utf8');

test('robots.txt advertises the sitemap and keeps API paths out of indexing', () => {
  const robots = read('robots.txt');
  assert.match(robots, /User-agent:\s*\*/);
  assert.match(robots, /Disallow:\s*\/api\//);
  assert.match(robots, /Sitemap:\s*https:\/\/asmaulhusnal\.vercel\.app\/sitemap\.xml/);
});

test('sitemap lists the public landing, Civic and documentation pages', () => {
  const sitemap = read('sitemap.xml');
  for (const url of [
    'https://asmaulhusnal.vercel.app/',
    'https://asmaulhusnal.vercel.app/civic',
    'https://asmaulhusnal.vercel.app/docs'
  ]) assert.ok(sitemap.includes('<loc>' + url + '</loc>'), 'Missing sitemap URL: ' + url);
});

test('llms.txt describes the real public product pages and Islamic features', () => {
  const llms = read('llms.txt');
  for (const phrase of ['Asma Clock', 'Civic', 'prayer-time', 'Hijri', 'https://asmaulhusnal.vercel.app/docs']) {
    assert.ok(llms.toLowerCase().includes(phrase.toLowerCase()), 'Missing llms.txt phrase: ' + phrase);
  }
});

test('public landing and Civic pages declare canonical URLs', () => {
  assert.match(read('index.html'), /<link rel="canonical" href="https:\/\/asmaulhusnal\.vercel\.app\/">/);
  assert.match(read('civic.html'), /<link rel="canonical" href="https:\/\/asmaulhusnal\.vercel\.app\/civic">/);
});
