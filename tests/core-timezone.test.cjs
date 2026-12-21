const test = require('node:test');
const assert = require('node:assert/strict');
const Core = require('../web/core.js');

const base = { lat: 35.6762, lng: 139.6503, method: 'MWL', asr: 1 };

test('prayer instants remain stable when an explicit valid IANA zone is supplied', () => {
  const tokyo = Core.dayTimes(2026, 12, 20, { ...base, timeZone: 'Asia/Tokyo' });
  const utc = Core.dayTimes(2026, 12, 20, { ...base, timeZone: 'UTC' });
  for (const key of ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha']) {
    assert.equal(tokyo[key].getTime(), utc[key].getTime(), key);
  }
});

test('invalid IANA timezone identifiers fail clearly', () => {
  assert.throws(
    () => Core.dayTimes(2026, 12, 20, { ...base, timeZone: 'Not/A_Real_Zone' }),
    /Invalid IANA time zone/
  );
});

test('legacy callers without a timezone remain supported', () => {
  const result = Core.dayTimes(2026, 12, 20, base);
  for (const key of ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha']) {
    assert.ok(result[key] instanceof Date);
    assert.ok(Number.isFinite(result[key].getTime()));
  }
});

test('Hijri core supports both Umm al-Qura and arithmetic calendar bases', () => {
  const date = new Date(2026, 11, 20, 12);
  for (const mode of ['ummalqura', 'arith']) {
    const result = Core.hijri(date, 0, mode);
    assert.ok(result.y > 1400 && result.y < 1600);
    assert.ok(result.m >= 1 && result.m <= 12);
    assert.ok(result.d >= 1 && result.d <= 30);
  }
});
