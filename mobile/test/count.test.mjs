import test from 'node:test'; import assert from 'node:assert/strict'; import { planned } from '../src/count.plan.js';
const w = (o = {}) => ({ started: true, items: [{ t: 'a', d: 0 }], ...o }), now = new Date(2026, 11, 27, 23, 50); // a Sunday night
test('counts weeks with something on a day, up to this one', () => {
  assert.deepEqual(planned({ '2026-12-21': w(), '2026-12-07': w(), '2026-12-28': w(), '2026-12-14': w({ items: [{ t: 'nest' }] }), '2026-11-30': w({ started: false }), settings: { toured: true } }, now), ['2026-12-07', '2026-12-21']);
  assert.deepEqual(planned({ '2026-12-28': w() }, new Date(2026, 11, 28, 0, 5)), ['2026-12-28']); assert.deepEqual(planned({}), []);
});
