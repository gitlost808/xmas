import test from 'node:test';
import assert from 'node:assert/strict';
import { newYear, pixels } from '../src/newyear.js';

const at = (...a) => newYear(new Date(...a));

test('is off outside 26 December to 1 January', () => {
  for (const d of [[2026, 11, 25, 23, 59, 59], [2027, 0, 2], [2027, 5, 1]]) assert.equal(at(...d).mode, 'off');
});
test('counts whole hours across days', () => {
  assert.equal(at(2026, 11, 26).text, '144:00:00');
  assert.equal(at(2026, 11, 31, 22, 58, 57).text, '01:01:03');
});
test('counts the last ten seconds alone and reaches the party without showing zero', () => {
  assert.equal(at(2026, 11, 31, 23, 59, 49).text, '00:00:11');
  assert.equal(at(2026, 11, 31, 23, 59, 50).text, '10');
  assert.equal(at(2026, 11, 31, 23, 59, 59, 999).text, '1');
  assert.deepEqual(at(2027, 0, 1), { mode: 'party', text: 'HAPPY 2027', year: 2027, since: 0 });
});
test('has a five-row glyph for every character used', () => {
  for (const c of '0123456789: HAPY') assert.ok(pixels(c).width > 0);
  assert.equal(pixels('10').width, 7);
});
