import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import * as R from '../src/run.mjs';
import K from '../src/claims.mjs';
import { canon } from '../vendor/organs/genome-spec.mjs';

const sha = (x) => createHash('sha256').update(canon(x)).digest('hex');
const own = (x) => x.status === 'adopted' && x.rowsMatch && x.cellsMatch && x.exact && x.targeted;

test('C1 on a small world: learn X and two more, revert to before X, and the agent is exactly what it was', async () => {
  const c = await R.runC1(5000, 2, 4);
  assert.deepEqual(c, {
    v: 'c1-run/1', seed: 5000, trials: [
      { trial: 0, seed: 5000, episodes: 11, held: 40, adopted: 3, differAfterX: 28, restored: 40, stateSame: true, verified: true, dropped: 3, ledger: ['a:ep-0009', 'a:ep-0010', 'a:ep-0011', 'a:learn-x', 'a:later-0001', 'a:later-0002'], versions: { before: '7e52b9a479bf', afterX: '18afb0e20fbd', reverted: '7e52b9a479bf' } },
      { trial: 1, seed: 5001, episodes: 15, held: 40, adopted: 3, differAfterX: 27, restored: 40, stateSame: true, verified: true, dropped: 3, ledger: ['a:ep-0013', 'a:ep-0014', 'a:ep-0015', 'a:learn-x', 'a:later-0001', 'a:later-0002'], versions: { before: '4a1cff05c744', afterX: 'f2c0920668de', reverted: '4a1cff05c744' } },
    ],
  });
  assert.equal(sha(await R.runC1(5000, 2, 4)), sha(c), 'the same seed makes the same record');
  assert.notEqual(sha(await R.runC1(5001, 2, 4)), sha(c));
  assert.deepEqual((await R.runC1(5000, 0, 4)).trials, []);
  const more = await R.runC1(5100, 3);
  assert.equal(more.trials.length, 3);
  assert.equal(more.trials.every((t) => t.restored === 40 && t.stateSame && t.verified && t.differAfterX >= 3 && t.adopted === 3 && t.dropped === 3), true);
  assert.equal(more.trials.every((t, i) => t.trial === i && t.seed === 5100 + i), true);
});

test('A1 on a small world: each planted item named exactly, the rest named for what they are', async () => {
  const a = await R.runA1(6000, 4, 6);
  assert.equal(sha(a), '62d093b169614583184643d650cd09870644563aaa0d245e9e0f64d9a3ba4191');
  assert.equal(a.v, 'a1-run/1');
  assert.equal(a.episodes, 17);
  assert.equal(a.verified, true);
  assert.equal(a.planted.length, 4);
  assert.deepEqual(a.planted.map((p) => p.id), ['plant-01', 'plant-02', 'plant-03', 'plant-04']);
  assert.equal(a.planted.every(own), true);
  assert.equal(a.planted.every((p) => p.rows === 2 && p.cells >= 2), true);
  assert.deepEqual(a.planted[0].named, { rows: ['plant-01.r0', 'plant-01.r1'], cells: [{ t: 'W', i: '40', by: -3 }, { t: 'W', i: '47', by: 3 }] });
  assert.equal(a.unrelated.length, 17);
  assert.equal(a.unrelated.every((u) => own(u) && u.touchesPlanted === 0), true);
  assert.equal(a.never.length, 20);
  assert.deepEqual(a.never[0], { status: 'unknown', rows: 0, cells: 0 });
  assert.equal(a.never.every((n) => n.status === 'unknown' && n.rows === 0 && n.cells === 0), true);
  assert.deepEqual(a.held, [{ status: 'held', rows: 0, cells: 0 }, { status: 'held', rows: 0, cells: 0 }]);
  assert.deepEqual(a.released, { status: 'adopted', rows: 3, stillHeld: 'held' });
  assert.equal(K.verdicts({ a1: a })[1].pass, false, 'a smaller run is not the sealed one: the bar wants 30');
  const full = await R.runA1(6001, 30, 6);
  assert.equal(full.planted.length, 30);
  assert.equal(full.planted.every(own), true, 'planted items at the very start and the very end are named too');
  assert.equal(full.unrelated.every((u) => own(u) && u.touchesPlanted === 0), true);
  assert.equal(sha(await R.runA1(6000, 4, 6)), sha(a));
});

test('E1 on a small world: erased customers influence nothing, the others still do, the naive erasers are refused', async () => {
  const e = await R.runE1(7000, ['cust-0001', 'cust-0003'], ['cust-0002'], 5, ['cust-0003', 'cust-0004']);
  assert.equal(sha(e), '8f968236993a5370f612a71681ebeef83d75a0f20be0f040aae5770c5ea99e4e');
  assert.equal(e.v, 'e1-run/1');
  assert.equal(e.episodes, 17);
  assert.equal(e.escrowed, 2);
  assert.deepEqual(e.people.map((p) => [p.entity, p.erased, p.proved, p.tracesAfter, p.influenceAfter]), [
    ['cust-0001', true, true, 0, { rows: 0, cells: 0, outputs: 0 }], ['cust-0003', true, true, 0, { rows: 0, cells: 0, outputs: 0 }],
  ]);
  assert.equal(e.people.every((p) => p.tracesBefore > 0 && p.outputsBefore >= 1 && Object.values(p.checks).every((x) => x === true) && /^[0-9a-f]{12}$/.test(p.tombstone)), true);
  assert.deepEqual(e.people[1].removed, { episodes: 2, entries: 3, escrow: 1, snapshots: 2 }, 'the second customer also had an item waiting in escrow');
  assert.deepEqual(e.stay.map((s) => [s.entity, s.same, s.outputs >= 1]), [['cust-0002', false, true]]);
  assert.deepEqual(e.sequence, { erased: [true, true], provedAtEnd: [true, true], tombstones: 2 });
  assert.equal(e.naive.length, 4);
  assert.equal(e.naive.every((n) => n.rejected === true && n.failed.length >= 3), true);
  assert.deepEqual(e.naive.map((n) => n.kind), ['rows', 'rows', 'history', 'history']);
  assert.deepEqual(e.naive[0].failed, ['repository', 'tombstone', 'traces', 'rederived', 'influence'], 'deleting rows and leaving the adapter is caught by the re-derivation');
  assert.deepEqual(e.naive[2].failed, ['repository', 'tombstone', 'traces'], 'a clean state with the history left behind is caught by the trace scan');
  assert.equal(sha(await R.runE1(7000, ['cust-0001', 'cust-0003'], ['cust-0002'], 5, ['cust-0003', 'cust-0004'])), sha(e));
  // the sealed defaults
  const d = await R.runE1(7100);
  assert.equal(d.people.length, 4);
  assert.equal(d.stay.length, 4);
  assert.equal(d.naive.length, 8);
  assert.equal(d.escrowed, 4);
  assert.equal(K.verdicts({ e1: d })[2].pass, true, K.verdicts({ e1: d })[2].result);
});
