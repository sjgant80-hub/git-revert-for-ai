import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as A from '../src/attribution.mjs';
import * as L from '../src/learned-checkpoint.mjs';
import { canon } from '../vendor/organs/genome-spec.mjs';
import { ep, clone, yes, repoOf, trio } from './helpers.mjs';

const bad = (r, why) => { assert.equal(r.ok, false, JSON.stringify(r).slice(0, 200)); if (why) assert.match(r.why, why); };
const st = (eps) => L.derive(eps).state;

test('diff: what is added, changed or gone, sorted, and nothing that stayed', () => {
  const a = st([ep('e1', 'c', [['a', 'k', 1, true]], { W: { 2: 5, 10: 1 } })]);
  const b = clone(a);
  assert.deepEqual(A.diff(a, b), { rows: [], cells: [] });
  b.rows['e1.a'].value = 3; b.rows['e2.a'] = { id: 'e2.a', v: 1 }; b.cells.W[10] = 4; b.cells.W[2] = 5; b.cells.W[9] = 2; b.cells.V = { 0: 1 };
  const d = A.diff(a, b);
  assert.deepEqual(d.rows, [{ id: 'e1.a', was: a.rows['e1.a'], now: b.rows['e1.a'] }, { id: 'e2.a', was: null, now: b.rows['e2.a'] }]);
  assert.deepEqual(d.cells, [{ t: 'V', i: '0', was: 0, now: 1 }, { t: 'W', i: '9', was: 0, now: 2 }, { t: 'W', i: '10', was: 1, now: 4 }], 'tensors in order, indexes by number (9 before 10)');
  const e = A.diff(b, a);
  assert.deepEqual(e.rows.map((r) => [r.id, r.now === null]), [['e1.a', false], ['e2.a', true]]);
  assert.deepEqual(e.cells.map((c) => [c.t, c.i, c.was, c.now]), [['V', '0', 1, 0], ['W', '9', 2, 0], ['W', '10', 4, 1]]);
  // a cell that comes to nothing and one that appears
  assert.deepEqual(A.diff({ rows: {}, cells: { W: { 1: 3 } } }, { rows: {}, cells: {} }).cells, [{ t: 'W', i: '1', was: 3, now: 0 }]);
  assert.deepEqual(A.diff({ rows: {}, cells: {} }, { rows: {}, cells: { W: { 1: 3 } } }).cells, [{ t: 'W', i: '1', was: 0, now: 3 }]);
  assert.deepEqual(A.diff({ rows: {}, cells: { A: { 1: 1 }, B: { 1: 1 } } }, { rows: {}, cells: { A: { 1: 1 }, B: { 1: 2 } } }).cells.map((c) => c.t), ['B']);
  for (const g of [null, undefined, 7, 'x', [], {}, { rows: 5, cells: 5 }, { rows: [], cells: [] }]) assert.deepEqual(A.diff(g, g), { rows: [], cells: [] });
  assert.deepEqual(A.diff(null, { rows: { x: { id: 'x' } }, cells: { W: { 0: 1 } } }), { rows: [{ id: 'x', was: null, now: { id: 'x' } }], cells: [{ t: 'W', i: '0', was: 0, now: 1 }] });
  assert.deepEqual(A.diff({ rows: { x: { id: 'x' } }, cells: { W: { 0: 1 } } }, null), { rows: [{ id: 'x', was: { id: 'x' }, now: null }], cells: [{ t: 'W', i: '0', was: 1, now: 0 }] });
  assert.deepEqual(A.diff({ rows: {}, cells: { W: 5 } }, { rows: {}, cells: { W: { 1: 1 } } }).cells.length, 1);
});

test('footprint: what an episode says it will move', () => {
  const f = A.footprint(ep('e1', 'c', [['b', 'k', 1, true], ['a', 'k', 2, false]], { W: { 10: 3, 2: -1 }, V: { 0: 5 } }));
  assert.deepEqual(f, { ok: true, rows: ['e1.a', 'e1.b'], cells: [{ t: 'V', i: '0', by: 5 }, { t: 'W', i: '2', by: -1 }, { t: 'W', i: '10', by: 3 }] });
  assert.deepEqual(A.footprint(ep('e', 'c', [], {})), { ok: true, rows: [], cells: [] });
  bad(A.footprint(null), /is \{ id, entity, rows, delta \}/);
  bad(A.footprint({ id: 'e' }), /is \{ id/);
});

test('attribute: the rows and cells an episode moved, read from the checkpoints either side of it', async () => {
  const repo = await repoOf('t', trio());
  const a = A.attribute(repo, 'e1');
  assert.deepEqual({ ...a, overlaps: 'x' }, { ok: true, status: 'adopted', rows: ['e1.a', 'e1.b'], cells: [{ t: 'W', i: '3', by: 5 }, { t: 'W', i: '4', by: 2 }], exact: true, overlaps: 'x' });
  // e2 takes cell 3 back by exactly what e1 put in, so the cell is gone from the state: it still moved it
  const b = A.attribute(repo, 'e2');
  assert.deepEqual(b.cells, [{ t: 'W', i: '3', by: -5 }, { t: 'W', i: '9', by: 1 }]);
  assert.deepEqual(b.rows, ['e2.a']);
  assert.equal(b.exact, true);
  const c = A.attribute(repo, 'e3');
  assert.deepEqual(c.cells, [{ t: 'V', i: '0', by: 7 }, { t: 'W', i: '3', by: 4 }]);
  assert.deepEqual(c.overlaps, []);
  // who else touched the same ground, later: the same cell, or the same memory key
  assert.deepEqual(a.overlaps, [{ ep: 'e2', keys: ['k1'], cells: [{ t: 'W', i: '3' }] }, { ep: 'e3', keys: [], cells: [{ t: 'W', i: '3' }] }]);
  assert.deepEqual(b.overlaps, [{ ep: 'e3', keys: [], cells: [{ t: 'W', i: '3' }] }]);
  const keyOnly = await repoOf('t', [ep('a', 'c', [['a', 'k1', 1, true]], {}), ep('b', 'c', [['a', 'k1', 2, true], ['b', 'k1', 3, true], ['c', 'k2', 3, true]], { W: { 1: 1 } })]);
  assert.deepEqual(A.attribute(keyOnly, 'a').overlaps, [{ ep: 'b', keys: ['k1'], cells: [] }], 'a key once, however many rows carry it');
  const none = await repoOf('t', [ep('a', 'c', [['a', 'k1', 1, true]], { W: { 1: 1 } }), ep('b', 'c', [['a', 'k2', 2, true]], { W: { 2: 1 }, V: { 1: 1 } })]);
  assert.deepEqual(A.attribute(none, 'a').overlaps, []);
  const manyCells = await repoOf('t', [ep('a', 'c', [], { W: { 1: 1, 2: 1 } }), ep('b', 'c', [], { W: { 2: 1, 1: 1, 5: 1 } })]);
  assert.deepEqual(A.attribute(manyCells, 'a').overlaps, [{ ep: 'b', keys: [], cells: [{ t: 'W', i: '1' }, { t: 'W', i: '2' }] }]);
  // an item that moves nothing is an item that did nothing
  const empty = await repoOf('t', [ep('a', 'c', [], {})]);
  assert.deepEqual(A.attribute(empty, 'a'), { ok: true, status: 'adopted', rows: [], cells: [], exact: true, overlaps: [] });
});

test('attribute: refused, held and unknown items moved nothing, and say so', async () => {
  let repo = await repoOf('t', [trio()[0]]);
  repo = (await L.checkpoint(repo, ep('lie', 'c', [['a', 'k', 1, true]], { W: { 1: 1 } }), { check: () => false })).repo;
  repo = (await L.checkpoint(repo, ep('wait', 'cust-8', [['a', 'k', 1, true]], { W: { 1: 1 } }), { check: () => true, suspect: () => true })).repo;
  repo = (await L.checkpoint(repo, trio()[1], yes)).repo;
  assert.deepEqual(A.attribute(repo, 'lie'), { ok: true, status: 'hibernated', rows: [], cells: [], exact: true, overlaps: [] });
  assert.deepEqual(A.attribute(repo, 'wait'), { ok: true, status: 'held', rows: [], cells: [], exact: true, overlaps: [] });
  assert.deepEqual(A.attribute(repo, 'never'), { ok: true, status: 'unknown', rows: [], cells: [], exact: true, overlaps: [] });
  assert.deepEqual(A.attribute(repo, 5), { ok: true, status: 'unknown', rows: [], cells: [], exact: true, overlaps: [] });
  // the refusal and the escrow entry are not adopted entries, so they are never listed as overlaps either
  assert.deepEqual(A.attribute(repo, 'e1').overlaps.map((o) => o.ep), ['e2']);
  // released from escrow it is adopted, and from then on it is named
  const freed = (await L.release(repo, 'cust-8', yes)).repo;
  assert.equal(A.attribute(freed, 'wait').status, 'adopted');
  assert.deepEqual(A.attribute(freed, 'wait').rows, ['wait.a']);
  // held in escrow under a name and a list that are not episodes
  const odd = clone(repo); odd.escrow = { x: [7, null, { id: 'z' }], y: 'no' };
  assert.equal(A.attribute(odd, 'z').status, 'held');
  assert.equal(A.attribute(odd, 'y').status, 'unknown');
});

test('attribute: it does not take the episode\'s word for it', async () => {
  const repo = await repoOf('t', trio());
  // what an episode declares in a later snapshot is not what moved between the two snapshots: exact says so
  const lie = clone(repo), v = lie.ledger[3].version;
  lie.blobs[v].eps.e3.delta.W[3] = 40;
  const a = A.attribute(lie, 'e3');
  assert.equal(a.exact, false);
  assert.deepEqual(a.cells, [{ t: 'V', i: '0', by: 7 }, { t: 'W', i: '3', by: 4 }], 'what moved is what differs');
  const rows = clone(repo); rows.blobs[rows.ledger[3].version].eps.e3.rows[0].key = 'other';
  assert.equal(A.attribute(rows, 'e3').exact, true, 'keys are not rows moved');
  const gone = clone(repo); delete gone.blobs[gone.ledger[2].version];
  bad(A.attribute(gone, 'e2'), /either side of it are missing/);
  const noParent = clone(repo); delete noParent.blobs[noParent.ledger[1].version];
  bad(A.attribute(noParent, 'e2'), /either side of it are missing|no such checkpoint/);
  const noEp = clone(repo); delete noEp.blobs[noEp.ledger[2].version].eps.e2;
  bad(A.attribute(noEp, 'e2'), /either side of it are missing/);
  const notObj = clone(repo); notObj.blobs[notObj.ledger[2].version].eps.e2 = 5;
  bad(A.attribute(notObj, 'e2'), /either side of it are missing/);
  const noLaterBlob = clone(repo); delete noLaterBlob.blobs[noLaterBlob.ledger[3].version];
  bad(A.attribute(noLaterBlob, 'e1'), /no such checkpoint/);
  const laterJunk = clone(repo); laterJunk.ledger[3] = { ...laterJunk.ledger[3], episode: 'nope' };
  assert.deepEqual(A.attribute(laterJunk, 'e1').overlaps.map((o) => o.ep), ['e2'], 'a later entry that names no episode is skipped');
  const laterNonObj = clone(repo); laterNonObj.ledger.push(7);
  assert.equal(A.attribute(laterNonObj, 'e1').ok, true);
  for (const g of [null, 7, 'x', [], {}, undefined]) bad(A.attribute(g, 'e1'), /not a learned repository/);
  const hostile = new Proxy({}, { get() { throw new Error('boom'); } });
  bad(A.attribute(hostile, 'e1'), /can read/);
  const sneaky = clone(repo); sneaky.escrow = new Proxy({}, { ownKeys() { throw new Error('boom'); } });
  bad(A.attribute(sneaky, 'nope'), /not data attribution can read/);
});

test('a refusal that borrows the name of a snapshot is still not an adopted item', async () => {
  const repo = await repoOf('t', trio());
  const x = clone((await L.checkpoint(repo, ep('lie', 'c', [['a', 'k', 1, true]], {}), { check: () => false })).repo), last = x.ledger[x.ledger.length - 1];
  assert.equal(last.verdict, 'hibernated');
  last.version = x.ledger[3].version; last.episode = 'e3';
  assert.deepEqual(A.attribute(x, 'e1').overlaps.map((o) => o.ep), ['e2', 'e3'], 'listed once, as the adopted item it is, not again for the refusal');
});

test('targeted: take one episode out and keep the rest, so a revert is not total', async () => {
  const repo = await repoOf('t', trio());
  const t = A.targeted(repo, 'e2');
  assert.equal(t.ok, true);
  assert.equal(canon(t.state), canon(L.derive([trio()[0], trio()[2]]).state));
  assert.deepEqual(Object.keys(t.state.eps), ['e1', 'e3'], 'what came after it is kept');
  // what moved when it was taken out is exactly what attribution said it moved
  const d = A.diff(L.latest(repo).state, t.state), a = A.attribute(repo, 'e2');
  assert.deepEqual(d.rows.map((r) => r.id), a.rows);
  assert.deepEqual(d.cells.map((c) => [c.t, c.i, c.was - c.now]), a.cells.map((c) => [c.t, c.i, c.by]));
  assert.equal(canon(A.targeted(repo, 'nope').state), canon(L.latest(repo).state));
  bad(A.targeted(null, 'e2'), /not a learned repository/);
});

test('nothing here throws on garbage', () => {
  const hostile = new Proxy({}, { get() { throw new Error('boom'); }, ownKeys() { throw new Error('boom'); } });
  const loops = {}; loops.self = loops;
  const junk = [undefined, null, 0, -1, NaN, '', 'x', true, [], [1], {}, { a: [] }, { rows: {}, cells: {} }, { rows: [], cells: [], eps: {} }, loops, hostile, () => 1, Symbol('s'), 10n];
  for (const f of [A.diff, A.footprint, A.attribute, A.targeted]) for (const a of junk) for (const b of junk) assert.doesNotThrow(() => f(a, b), f.name);
  assert.equal(typeof A.default.attribute, 'function');
});
