import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import S from '../src/saving.mjs';
import { wageOf } from '../vendor/organs/cost.mjs';

const wage = (name) => wageOf(readFileSync(new URL(`../costs/bls-oews-${name}.json`, import.meta.url), 'utf8'));

test('the published wages are read from the snapshots on file', () => {
  assert.deepEqual(wage('data-scientists'), { cents: 5780, year: '2025', series: 'OEUN000000000000015205108' });
  assert.deepEqual(wage('software-developers'), { cents: 6538, year: '2025', series: 'OEUN000000000000015125208' });
  assert.deepEqual(wage('compliance-officers'), { cents: 3881, year: '2025', series: 'OEUN000000000000013104108' });
});

test('a line saves what the tool saves, at the published wage', () => {
  assert.deepEqual(S.LINES.map((l) => [l.id, l.staff, l.perYear, l.handMinutes, l.toolMinutes]), [
    ['unpick', 'data-scientists', 4, 2400, 120], ['remove', 'software-developers', 12, 960, 60], ['prove', 'compliance-officers', 12, 240, 15],
  ]);
  const rows = S.LINES.map((l) => S.saving(wage(l.staff), l));
  assert.deepEqual(rows, [{ minutes: 9120, cents: 878560 }, { minutes: 10800, cents: 1176840 }, { minutes: 2700, cents: 174645 }]);
  assert.deepEqual(S.total(rows), { minutes: 22620, cents: 2230045 });
  assert.deepEqual(S.saving({ cents: 6000 }, { perYear: 1, handMinutes: 90, toolMinutes: 30 }), { minutes: 60, cents: 6000 });
  assert.deepEqual(S.saving({ cents: 1 }, { perYear: 1, handMinutes: 31, toolMinutes: 1 }), { minutes: 30, cents: 1 }, 'cents are rounded to the nearest');
  assert.deepEqual(S.saving({ cents: 1 }, { perYear: 1, handMinutes: 29, toolMinutes: 0 }), { minutes: 29, cents: 0 });
  assert.deepEqual(S.saving({ cents: 100 }, { perYear: 0, handMinutes: 90, toolMinutes: 30 }), { minutes: 0, cents: 0 });
  assert.deepEqual(S.saving({ cents: 100 }, { perYear: 1, handMinutes: 30, toolMinutes: 30 }), { minutes: 0, cents: 0 }, 'a tool no faster than the hand saves nothing, and is not an error');
  assert.equal(Object.isFrozen(S.LINES) && Object.isFrozen(S.LINES[0]), true);
});

test('what is not a wage or a line is refused, not guessed', () => {
  const l = { perYear: 1, handMinutes: 90, toolMinutes: 30 };
  for (const w of [null, undefined, 5, 'x', [], {}, { cents: -1 }, { cents: 1.5 }, { cents: '10' }]) assert.equal(S.saving(w, l), null);
  for (const x of [null, undefined, 5, 'x', [], {}, { ...l, perYear: -1 }, { ...l, perYear: 1.5 }, { ...l, handMinutes: '9' }, { ...l, toolMinutes: null }, { ...l, toolMinutes: 91 }, { perYear: 1, handMinutes: 90 }]) assert.equal(S.saving({ cents: 100 }, x), null);
  assert.deepEqual(S.total([]), { minutes: 0, cents: 0 });
  for (const r of [null, undefined, 'x', {}, [null], [5], [{ minutes: 1 }], [{ minutes: -1, cents: 0 }], [{ minutes: 1, cents: 1.5 }], [{ minutes: 1, cents: 1 }, 'x']]) assert.equal(S.total(r), null);
  assert.deepEqual(S.total([{ minutes: 1, cents: 2 }, { minutes: 3, cents: 4 }]), { minutes: 4, cents: 6 });
  const hostile = new Proxy({}, { get() { throw new Error('boom'); } });
  assert.equal(S.saving(hostile, hostile), null);
  assert.equal(S.saving({ cents: 1 }, hostile), null);
  assert.equal(S.total(new Proxy([], { get() { throw new Error('boom'); } })), null);
});
