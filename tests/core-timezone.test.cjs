const test = require('node:test');
const assert = require('node:assert/strict');
const Core = require('../web/core.js');

const base = { lat: 35.6762, lng: 139.6503, method: 'MWL', asr: 1 };

test('explicit Tokyo timezone is independent of the host timezone', () => {
  const tokyo = Core.dayTimes(2026, 12, 20, { ...base, timeZone: 'Asia/Tokyo' });
  const utc = Core.dayTimes(2026, 12, 20, { ...base, timeZone: 'UTC' });
  assert.equal(tokyo.dhuhr.getTime() - utc.dhuhr.getTime(), -9 * 60 * 60 * 1000);
});

test('London daylight-saving changes are applied to the selected date', () => {
  const london = { ...base, lat: 51.5072, lng: -0.1276, timeZone: 'Europe/London' };
  const winter = Core.dayTimes(2026, 1, 15, london);
  const summer = Core.dayTimes(2026, 7, 15, london);
  assert.equal(winter.dhuhr.getTime() - summer.dhuhr.getTime(), 60 * 60 * 1000);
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
