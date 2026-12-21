const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

test('Asma Clock resolves selected coordinates to a validated IANA timezone', () => {
  const app = read('web/app.js');
  const core = read('web/core.js');
  assert.match(app, /resolveLocationTimeZone/);
  assert.match(app, /timeZone: S\.loc\.timeZone/);
  assert.match(app, /new Intl\.DateTimeFormat\('en-CA',\{timeZone:zone/);
  assert.match(core, /Invalid IANA time zone/);
  assert.match(app, /locationSearchApi\(\) \+ '\?q='/, 'Location search should call the same-origin endpoint that returns up to five candidates');
  assert.match(app, /locationSearchApi\(\) \+ '\?lat='/, 'Manual GPS and coordinate selection should support reverse geocoding through the same-origin API');
  assert.match(app, /p\.housenumber/);
  assert.match(app, /locSelectResult/);
  assert.match(app, /locationSearchCache/);
  assert.match(app, /if \(manual\) \{\s*try \{ name = await reverseGeocodeLocation/, 'Precise reverse lookup should only run after a manual location update');
});

test('worldwide place search uses the same-origin location API in the clock and Civic', () => {
  assert.match(read('web/app.js'), /locationSearchApi\(\) \+ '\?q='/);
  const civic = read('web/civic.js');
  assert.match(civic, /API\+'\/location-search\?q='/);
  assert.doesNotMatch(civic, /nominatim\.openstreetmap\.org/);
  assert.match(read('api/location-search.js'), /searchParams\.set\('limit', '5'\)/, 'The location API should return several address candidates');
  assert.match(civic, /props\.housenumber/);
  assert.match(civic, /data-civic="geo-select"/);
  assert.match(civic, /geocodeCache\.size>50/);
});

test('Civic currency selector is populated from supported ISO currency codes', () => {
  const civic = read('web/civic.js');
  assert.match(civic, /supportedValuesOf\('currency'\)/);
  assert.match(civic, /codes\.includes\('XOF'\)/);
  assert.match(civic, /codes\.includes\('XAF'\)/);
  assert.match(civic, /name="currency_code" required/);
});

test('content security policy permits only the required external lookup hosts', () => {
  assert.match(read('web/app.html'), /https:\/\/timeapi\.io/);
  assert.doesNotMatch(read('web/app.html'), /https:\/\/photon\.komoot\.io/);
  assert.doesNotMatch(read('web/civic.html'), /https:\/\/photon\.komoot\.io/);
  assert.match(read('vercel.json'), /https:\/\/timeapi\.io/);
  assert.doesNotMatch(read('vercel.json'), /https:\/\/photon\.komoot\.io/);
});
