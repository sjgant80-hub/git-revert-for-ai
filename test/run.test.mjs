import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import * as R from '../src/run.mjs';
import K from '../src/claims.mjs';
import { canon } from '../vendor/organs/genome-spec.mjs';
import { targeted } from '../src/attribution.mjs';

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
  assert.equal(sha(e), 'd8b050a7e63a6aec8906c8b1e6b26c175946e7d5007f86e53afe42f568c35f95');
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
  assert.deepEqual(e.naive.map((n) => n.left), [{ episodes: 0, rows: 0, cells: 9, outputs: 3 }, { episodes: 0, rows: 0, cells: 6, outputs: 1 }, { episodes: 0, rows: 0, cells: 0, outputs: 0 }, { episodes: 0, rows: 0, cells: 0, outputs: 0 }], 'what the naive eraser left: adapter cells that still move outputs');
  assert.equal(sha(await R.runE1(7000, ['cust-0001', 'cust-0003'], ['cust-0002'], 5, ['cust-0003', 'cust-0004'])), sha(e));
  // the sealed defaults
  const d = await R.runE1(7100);
  assert.equal(d.people.length, 4);
  assert.equal(d.stay.length, 4);
  assert.equal(d.naive.length, 8);
  assert.equal(d.escrowed, 4);
  assert.equal(K.verdicts({ e1: d })[2].pass, true, K.verdicts({ e1: d })[2].result);
});

test('the seeds are fixed in the file, before any run, and the helpers the page uses are the ones the runs use', async () => {
  assert.deepEqual(R.SEEDS, { c1: 1209100, a1: 1209200, e1: 1209300 });
  assert.equal(Object.isFrozen(R.SEEDS), true);
  assert.equal(typeof R.default.runC1, 'function');
  assert.deepEqual(Object.keys(R.default).sort(), ['SEEDS', 'build', 'makeX', 'plant', 'runA1', 'runC1', 'runE1']);
});

test('a revert that does not hold is recorded as a failure, not hidden', async () => {
  const none = (await R.runC1(5000, 1, 4, { revert: async () => ({ ok: false, why: 'x' }) })).trials[0];
  assert.deepEqual([none.restored, none.stateSame, none.verified, none.dropped, none.versions.reverted], [0, false, false, -1, null]);
  const refused = (await R.runC1(5000, 1, 4, { revert: async (repo) => ({ ok: false, repo }) })).trials[0];
  assert.deepEqual([refused.restored, refused.stateSame, refused.verified, refused.dropped], [0, false, false, -1], 'a refusal is a failure even when it hands a good repository back');
  const same = (await R.runC1(5000, 1, 4, { revert: async (repo) => ({ ok: true, repo, dropped: [] }) })).trials[0];
  assert.deepEqual([same.restored, same.stateSame, same.verified, same.dropped, same.differAfterX], [12, false, true, 0, 28], 'a revert that changes nothing restores only the answers X had not changed');
  assert.equal(same.versions.reverted, same.versions.afterX);
  for (const t of [none, refused, same]) assert.equal(K.verdicts({ c1: { trials: Array.from({ length: 30 }, () => t) } })[0].pass, false);
});

test('attribution that does not hold is recorded as a failure, not hidden', async () => {
  const flags = (a) => [...a.planted, ...a.unrelated].map((x) => [x.rowsMatch, x.cellsMatch, x.exact, x.targeted]);
  const refuse = await R.runA1(6000, 4, 6, { targeted: () => ({ ok: false }) });
  assert.equal(flags(refuse).every((f) => f[0] && f[1] && f[2] && !f[3]), true, 'a targeted revert that is refused names nothing');
  const wrong = (f) => (repo, id) => { const t = targeted(repo, id), s = JSON.parse(JSON.stringify(t.state)); f(s, id); return { ok: true, state: s }; };
  const cells = await R.runA1(6000, 4, 6, { targeted: wrong((s) => { delete s.cells.W; }) });
  assert.equal(flags(cells).every((f) => f[0] && f[1] && f[2] && !f[3]), true, 'taking out more cells than it moved');
  const rows = await R.runA1(6000, 4, 6, { targeted: wrong((s, id) => { delete s.rows[Object.keys(s.rows).find((r) => !r.startsWith(id + '.'))]; }) });
  assert.equal(flags(rows).every((f) => f[0] && f[1] && f[2] && !f[3]), true, 'taking out another items row');
  const fine = await R.runA1(6000, 4, 6, { targeted });
  assert.equal(flags(fine).every((f) => f[0] && f[1] && f[2] && f[3]), true);
  assert.equal(K.verdicts({ a1: cells })[1].pass, false);
});

test('the world is big enough for the bar: sixty unrelated items, whatever the seed', async () => {
  const a = await R.runA1(4343, 30);
  assert.equal(a.unrelated.length, K.UNRELATED);
  assert.equal(a.episodes >= K.UNRELATED, true);
  assert.equal(a.unrelated.every((u) => own(u) && u.touchesPlanted === 0), true);
  assert.equal(K.verdicts({ a1: a })[1].pass, true, K.verdicts({ a1: a })[1].result);
});
