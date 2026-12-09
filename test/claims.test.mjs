import { test } from 'node:test';
import assert from 'node:assert/strict';
import K from '../src/claims.mjs';
import { clone, sampleC1, sampleA1, sampleE1, sampleRun } from './helpers.mjs';

const c1 = sampleC1, a1 = sampleA1, e1 = sampleE1, good = sampleRun, own = () => ({ status: 'adopted', rowsMatch: true, cellsMatch: true, exact: true, targeted: true });
const pass = (run, i) => K.verdicts(run)[i].pass;
const breaks = (part, i, make, cases) => cases.forEach(([name, f]) => { const run = { ...good() }; const x = make(); f(x); run[part] = x; assert.equal(pass(run, i), false, `${part}: ${name}`); });

test('with no run every claim is pending: never passed, never failed, by default', () => {
  for (const bad of [null, undefined, 7, 'x', [], {}, { c1: null }, { c1: 5 }, { c1: 'x' }, { a1: undefined }]) {
    assert.deepEqual(K.verdicts(bad).map((v) => v.pass), [null, null, null], JSON.stringify(bad));
    assert.deepEqual(K.receipts(bad), []);
  }
  const v = K.verdicts(null);
  assert.deepEqual(v.map((x) => [x.id, x.name, x.bar]), K.CLAIMS.map((c) => [c.id, c.name, c.bar]));
  assert.equal(v[0].result, 'the run has not been made');
  assert.equal(v[1].result, 'the run has not been made');
  assert.equal(v[2].result, 'sealed and pushed; the run waits for Simon\'s seal');
  assert.deepEqual(K.CLAIMS.map((c) => c.id), ['C1', 'A1', 'E1']);
  assert.deepEqual(K.CLAIMS.map((c) => c.part), ['c1', 'a1', 'e1']);
  assert.deepEqual([K.TRIALS, K.HELD, K.MOVES, K.PLANTED, K.UNRELATED, K.NEVER, K.ERASED, K.CONTROL, K.NAIVE], [30, 40, 3, 30, 60, 20, 4, 4, 8]);
  // one claim can be on file while the others wait
  assert.deepEqual(K.verdicts({ c1: c1() }).map((x) => x.pass), [true, null, null]);
  assert.deepEqual(K.verdicts({ e1: e1() }).map((x) => x.pass), [null, null, true]);
});

test('a good run passes all three, and says in numbers what it found', () => {
  const v = K.verdicts(good());
  assert.deepEqual(v.map((x) => [x.id, x.pass]), [['C1', true], ['A1', true], ['E1', true]]);
  assert.equal(v[0].result, '30 of 30 trials restored the exact state and all 40 held answers; after X the answers differed on 20 to 24 of 40');
  assert.equal(v[1].result, '30 of 30 planted items named exactly; 60 of 60 unrelated items touch no planted row; 20 of 20 never-seen items and 2 of 2 held items name nothing');
  assert.equal(v[2].result, '4 of 4 erased customers influence nothing by re-derivation; 4 of 4 customers not erased still influence; 8 of 8 naive erasures refused');
  assert.match(v[0].bar, /30 trials.*all 40 held queries.*at least 3 of the 40/);
  assert.match(v[1].bar, /30 planted items.*60 unrelated.*20 items never ingested/);
  assert.match(v[2].bar, /4 customers erased.*4 customers not erased.*8 naive erasures/);
  assert.equal(v.every((x) => typeof x.name === 'string' && x.name.length > 0), true);
});

test('C1: the exact state back, every held answer, and a control with teeth', () => {
  breaks('c1', 0, c1, [
    ['one trial short', (x) => x.trials.pop()], ['one trial over', (x) => x.trials.push({ ...x.trials[0] })], ['not a list', (x) => { x.trials = 'x'; }], ['no trials', (x) => { x.trials = []; }],
    ['held 39', (x) => { x.trials[7].held = 39; }], ['held 41', (x) => { x.trials[7].held = 41; }], ['restored 39', (x) => { x.trials[7].restored = 39; }], ['restored over', (x) => { x.trials[7].restored = 41; }],
    ['state differs', (x) => { x.trials[7].stateSame = false; }], ['state not true', (x) => { x.trials[7].stateSame = 1; }], ['ledger fails', (x) => { x.trials[7].verified = false; }], ['ledger missing', (x) => { delete x.trials[7].verified; }],
    ['control too weak', (x) => { x.trials[7].differAfterX = 2; }], ['control missing', (x) => { delete x.trials[7].differAfterX; }], ['control not a number', (x) => { x.trials[7].differAfterX = 'many'; }],
    ['a trial that is not one', (x) => { x.trials[7] = null; }], ['a trial that is a number', (x) => { x.trials[7] = 5; }],
  ]);
  const edge = c1(); edge.trials[3].differAfterX = 3;
  assert.equal(pass({ c1: edge }, 0), true, 'three is enough');
  const edge2 = c1(); edge2.trials[3].differAfterX = 40; edge2.trials[4].differAfterX = 3;
  assert.equal(K.verdicts({ c1: edge2 })[0].result.endsWith('differed on 3 to 40 of 40'), true);
  assert.equal(K.verdicts({ c1: { trials: [] } })[0].result, '0 of 0 trials restored the exact state and all 40 held answers; after X the answers differed on 0 to 0 of 40');
  assert.equal(K.verdicts({ c1: {} })[0].pass, false, 'a run that is on file but empty has failed, it is not pending');
  const part = c1(); part.trials[0].restored = 12;
  assert.equal(K.verdicts({ c1: part })[0].result.startsWith('29 of 30 trials restored'), true);
});

test('A1: each planted item named exactly, the unrelated and the unseen named nothing', () => {
  breaks('a1', 1, a1, [
    ['a planted item lost', (x) => x.planted.pop()], ['one too many', (x) => x.planted.push(own())], ['planted not a list', (x) => { x.planted = 5; }],
    ['status', (x) => { x.planted[3].status = 'hibernated'; }], ['rows', (x) => { x.planted[3].rowsMatch = false; }], ['cells', (x) => { x.planted[3].cellsMatch = false; }],
    ['exact', (x) => { x.planted[3].exact = false; }], ['targeted', (x) => { x.planted[3].targeted = false; }], ['rows not true', (x) => { x.planted[3].rowsMatch = 1; }],
    ['unrelated short', (x) => x.unrelated.pop()], ['unrelated over', (x) => x.unrelated.push({ ...own(), touchesPlanted: 0 })], ['unrelated touches planted', (x) => { x.unrelated[9].touchesPlanted = 1; }],
    ['unrelated touches missing', (x) => { delete x.unrelated[9].touchesPlanted; }], ['unrelated not its own', (x) => { x.unrelated[9].cellsMatch = false; }], ['unrelated not exact', (x) => { x.unrelated[9].exact = false; }],
    ['unrelated not targeted', (x) => { x.unrelated[9].targeted = false; }], ['unrelated status', (x) => { x.unrelated[9].status = 'unknown'; }], ['unrelated rows', (x) => { x.unrelated[9].rowsMatch = false; }],
    ['never short', (x) => x.never.pop()], ['never over', (x) => x.never.push({ status: 'unknown', rows: 0, cells: 0 })], ['never has rows', (x) => { x.never[2].rows = 1; }], ['never has cells', (x) => { x.never[2].cells = 1; }],
    ['never has a status', (x) => { x.never[2].status = 'adopted'; }], ['never missing rows', (x) => { delete x.never[2].rows; }],
    ['held short', (x) => x.held.pop()], ['held over', (x) => x.held.push({ status: 'held', rows: 0, cells: 0 })], ['held moved rows', (x) => { x.held[0].rows = 1; }], ['held moved cells', (x) => { x.held[1].cells = 2; }], ['held status', (x) => { x.held[0].status = 'adopted'; }],
    ['release not named', (x) => { x.released.status = 'held'; }], ['release moved no rows', (x) => { x.released.rows = 0; }], ['other still not held', (x) => { x.released.stillHeld = 'adopted'; }], ['no release', (x) => { delete x.released; }],
    ['ledger does not verify', (x) => { x.verified = false; }], ['ledger not said', (x) => { delete x.verified; }],
  ]);
  const r = K.verdicts({ a1: (() => { const x = a1(); x.planted[0].rowsMatch = false; x.unrelated[0].touchesPlanted = 2; x.never[0].rows = 1; x.held[0].cells = 1; return x; })() })[1];
  assert.equal(r.result, '29 of 30 planted items named exactly; 59 of 60 unrelated items touch no planted row; 19 of 20 never-seen items and 1 of 2 held items name nothing');
});

test('E1: nothing left of the customer, the control still influences, the naive eraser refused', () => {
  const person = (f) => (x) => f(x.people[1]);
  breaks('e1', 2, e1, [
    ['one erased fewer', (x) => x.people.pop()], ['one more', (x) => x.people.push({ ...x.people[0] })], ['people not a list', (x) => { x.people = 'x'; }],
    ['not erased', person((p) => { p.erased = false; })], ['not proved', person((p) => { p.proved = false; })], ['traces after', person((p) => { p.tracesAfter = 1; })], ['traces after missing', person((p) => { delete p.tracesAfter; })],
    ['nothing was there to erase', person((p) => { p.tracesBefore = 0; })], ['it influenced nothing before', person((p) => { p.outputsBefore = 0; })], ['rows remain', person((p) => { p.influenceAfter.rows = 1; })],
    ['cells remain', person((p) => { p.influenceAfter.cells = 1; })], ['outputs remain', person((p) => { p.influenceAfter.outputs = 1; })], ['no influence record', person((p) => { p.influenceAfter = null; })],
    ['erased not true', person((p) => { p.erased = 1; })], ['proved not true', person((p) => { p.proved = 'yes'; })],
    ['control short', (x) => x.stay.pop()], ['control over', (x) => x.stay.push({ same: false, outputs: 1 })], ['control same', (x) => { x.stay[2].same = true; }], ['control influences nothing', (x) => { x.stay[2].outputs = 0; }],
    ['control same missing', (x) => { delete x.stay[2].same; }],
    ['naive short', (x) => x.naive.pop()], ['naive over', (x) => x.naive.push({ rejected: true })], ['a naive one passed', (x) => { x.naive[5].rejected = false; }], ['a naive one not said', (x) => { delete x.naive[5].rejected; }],
    ['sequence short', (x) => x.sequence.erased.pop()], ['sequence one failed', (x) => { x.sequence.erased[1] = false; }], ['sequence over', (x) => x.sequence.erased.push(true)],
    ['proof at end short', (x) => x.sequence.provedAtEnd.pop()], ['a proof at the end failed', (x) => { x.sequence.provedAtEnd[3] = false; }], ['proof at end over', (x) => x.sequence.provedAtEnd.push(true)],
    ['tombstones', (x) => { x.sequence.tombstones = 3; }], ['no sequence', (x) => { delete x.sequence; }], ['a sequence entry not true', (x) => { x.sequence.erased[0] = 1; }],
  ]);
  const once = e1(); once.people.forEach((p) => { p.outputsBefore = 1; });
  assert.equal(pass({ e1: once }, 2), true, 'one output influenced before is enough');
  const v = K.verdicts({ e1: (() => { const x = e1(); x.people[0].proved = false; x.stay[0].same = true; x.naive[0].rejected = false; return x; })() })[2];
  assert.equal(v.result, '3 of 4 erased customers influence nothing by re-derivation; 3 of 4 customers not erased still influence; 7 of 8 naive erasures refused');
  assert.equal(K.verdicts({ e1: {} })[2].pass, false);
});

test('receipts: the numbers on the page, from the run', () => {
  assert.deepEqual(K.receipts(good()), [
    { was: '20+ of 40', now: '30 of 30', label: 'held answers changed by learning X, then trials where the revert gave every one back' },
    { was: '30 planted', now: '30 pinpointed', label: 'planted items, then those whose rows and adapter cells attribution named exactly' },
    { was: '8 outputs', now: '0 outputs', label: 'probe outputs the erased customers influenced, before and after the erasure' },
  ]);
  assert.deepEqual(K.receipts({ c1: c1() }).length, 1);
  assert.deepEqual(K.receipts({ a1: a1() }).map((r) => r.was), ['30 planted']);
  assert.deepEqual(K.receipts({ e1: e1() }).map((r) => r.was), ['8 outputs']);
  const part = c1(); part.trials[0].restored = 7; part.trials[1].differAfterX = 'x';
  assert.deepEqual(K.receipts({ c1: part })[0], { was: '20+ of 40', now: '29 of 30', label: 'held answers changed by learning X, then trials where the revert gave every one back' });
  const pl = a1(); pl.planted[0].rowsMatch = false; pl.planted[1].cellsMatch = false; pl.planted[2].rowsMatch = 1;
  assert.equal(K.receipts({ a1: pl })[0].now, '27 pinpointed');
  const er = e1(); er.people[0].outputsBefore = -4; er.people[1].influenceAfter.outputs = 3; er.people[2].influenceAfter = null; er.people[3].outputsBefore = 'x';
  assert.deepEqual(K.receipts({ e1: er }).map((r) => [r.was, r.now]), [['4 outputs', '3 outputs']]);
  assert.deepEqual(K.receipts({ c1: { trials: [] } }), [{ was: '0+ of 40', now: '0 of 0', label: 'held answers changed by learning X, then trials where the revert gave every one back' }]);
  assert.deepEqual(K.receipts({ a1: {} })[0], { was: '0 planted', now: '0 pinpointed', label: 'planted items, then those whose rows and adapter cells attribution named exactly' });
  assert.deepEqual(K.receipts({ e1: {} })[0].was, '0 outputs');
});

test('nothing here throws on garbage', () => {
  const hostile = new Proxy({}, { get() { throw new Error('boom'); } });
  const loops = {}; loops.self = loops;
  const junk = [undefined, null, 0, -1, NaN, '', 'x', true, [], [1], {}, { a: [] }, loops, hostile, () => 1, Symbol('s'), 10n];
  for (const a of junk) {
    assert.doesNotThrow(() => K.verdicts(a));
    assert.doesNotThrow(() => K.receipts(a));
    for (const part of ['c1', 'a1', 'e1']) { assert.doesNotThrow(() => K.verdicts({ [part]: a })); assert.doesNotThrow(() => K.receipts({ [part]: a })); }
    assert.doesNotThrow(() => K.verdicts({ c1: { trials: [a, a] }, a1: { planted: [a], unrelated: [a], never: [a], held: [a], released: a }, e1: { people: [a], stay: [a], sequence: a, naive: [a] } }));
  }
  assert.equal(clone(K.verdicts(good()).length), 3);
  assert.equal(typeof K.verdicts, 'function');
});
