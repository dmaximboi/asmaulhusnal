import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../web/', import.meta.url);
const read = name => readFile(new URL(name, root), 'utf8');

test('crawler guidance points to the public sitemap and does not block public pages', async () => {
  const robots = await read('robots.txt');
  assert.match(robots, /^User-agent: \*/m);
  assert.match(robots, /Allow: \/\s*$/m);
  assert.match(robots, /Sitemap: https:\/\/asmaulhusnal\.vercel\.app\/sitemap\.xml/);
});

test('sitemap contains only canonical public product pages', async () => {
  const sitemap = await read('sitemap.xml');
  assert.match(sitemap, /^<\?xml version="1\.0" encoding="UTF-8"\?>/);
  assert.match(sitemap, /<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/);
  for (const path of ['/', '/app.html', '/civic', '/docs']) {
    assert.ok(sitemap.includes('https://asmaulhusnal.vercel.app' + path), 'missing ' + path);
  }
  assert.doesNotMatch(sitemap, /\/api\/|\/admin|\/account/);
});

test('llms.txt describes the product and includes safety context', async () => {
  const llms = await read('llms.txt');
  for (const phrase of ['Asma Clock', 'Hijri calendar', 'Prayer times', 'Civic', 'moon-sighting', 'moderation']) {
    assert.ok(llms.toLowerCase().includes(phrase.toLowerCase()), 'missing ' + phrase);
  }
});

test('public pages declare canonical URLs and social metadata', async () => {
  const [home, app, civic] = await Promise.all([read('index.html'), read('app.html'), read('civic.html')]);
  for (const [html, canonical] of [
    [home, 'https://asmaulhusnal.vercel.app/'],
    [app, 'https://asmaulhusnal.vercel.app/app.html'],
    [civic, 'https://asmaulhusnal.vercel.app/civic']
  ]) {
    assert.ok(html.includes('<link rel="canonical" href="' + canonical + '">'));
    assert.match(html, /<meta property="og:title"/);
    assert.match(html, /<meta property="og:description"/);
  }
});
