import { test } from 'node:test';
import assert from 'node:assert/strict';
import D from '../page/desk.mjs';
import { footprint, targeted } from '../src/attribution.mjs';
import { latest } from '../src/learned-checkpoint.mjs';
import { behave } from '../src/synth.mjs';

const desk = await D.openDesk(21, 4);
const mine = (e) => desk.world.episodes.filter((x) => x.entity === e);

test('the desk opens a made-up agent built through the ledger, and lists its customers', () => {
  assert.equal(desk.seed, 21);
  assert.equal(desk.world.episodes.length, 13);
  assert.equal(desk.adopted, 13, 'every episode passed the four checks');
  assert.deepEqual(D.people(desk), [{ entity: 'cust-0000', episodes: 3 }, { entity: 'cust-0001', episodes: 3 }, { entity: 'cust-0002', episodes: 4 }, { entity: 'cust-0003', episodes: 3 }]);
  assert.equal(desk.probes.length, 28);
  assert.equal(desk.repo.ledger.length, 14);
});

test('where a customer\'s data went: counted from the world, not taken from the desk', () => {
  const w = D.whereItWent(desk, 'cust-0001'), eps = mine('cust-0001');
  assert.deepEqual(w.episodes, ['ep-0002', 'ep-0006', 'ep-0010']);
  assert.equal(w.rows.total, eps.reduce((n, e) => n + e.rows.length, 0));
  assert.equal(w.rows.verified, eps.reduce((n, e) => n + e.rows.filter((r) => r.verified).length, 0));
  assert.deepEqual([w.rows.total, w.rows.verified], [7, 5]);
  const cells = new Set(eps.flatMap((e) => footprint(e).cells.map((c) => c.i)));
  assert.equal(w.cells, cells.size, 'the cells moved are the union of the episodes\' own cells');
  assert.equal(w.cells, 8);
  assert.deepEqual([w.outputs, w.probes, w.laterItems], [5, 28, 2]);
  assert.equal(w.grid.length, 4);
  assert.equal(w.grid.every((row) => row.length === 24), true);
  assert.deepEqual(w.grid.map((row) => row.filter((c) => c.touched).length), [4, 0, 3, 1]);
  assert.equal(w.grid.flat().filter((c) => c.touched).length, w.cells);
  const net = {};
  for (const e of eps) for (const c of footprint(e).cells) net[c.i] = (net[c.i] ?? 0) + c.by;
  w.grid.forEach((row, l) => row.forEach((c, f) => { assert.equal(c.by, net[String(l * 24 + f)] ?? 0); }));
  const now = desk.repo.blobs[desk.repo.ledger[desk.repo.ledger.length - 1].version].cells.W;
  w.grid.forEach((row, l) => row.forEach((c, f) => { assert.equal(c.now, now[l * 24 + f] ?? 0); }));
  assert.equal(D.whereItWent(desk, 'nobody'), null);
  assert.deepEqual(D.whereItWent(desk, 'cust-0000').episodes, ['ep-0001', 'ep-0005', 'ep-0009']);
});

test('consent withdrawn: the most influential source comes out alone and everything else stays', () => {
  const golden = { 'cust-0000': ['ep-0001', 3, 3, 5, 3], 'cust-0001': ['ep-0002', 3, 4, 4, 4], 'cust-0002': ['ep-0011', 4, 3, 1, 3], 'cust-0003': ['ep-0004', 3, 3, 4, 4] };
  for (const [entity, [episode, sources, rows, cells, outputs]] of Object.entries(golden)) {
    const w = D.withdraw(desk, entity), eps = mine(entity), fp = footprint(eps.find((e) => e.id === episode));
    assert.deepEqual([w.episode, w.sources, w.rows, w.cells, w.outputs, w.exact, w.kept, w.was], [episode, sources, rows, cells, outputs, true, 12, 13], entity);
    assert.equal(w.rows, fp.rows.length, 'exactly its own rows');
    assert.equal(w.cells, fp.cells.length, 'exactly its own cells');
    // independent: no other source of this customer moves more answers, and an earlier one that ties would have been chosen
    const base = desk.probes.map((q) => behave(latest(desk.repo).state, q));
    const per = eps.map((e) => { const t = targeted(desk.repo, e.id); return desk.probes.filter((q, i) => behave(t.state, q) !== base[i]).length; });
    assert.equal(w.outputs, Math.max(...per));
    assert.equal(eps[per.indexOf(Math.max(...per))].id, episode);
  }
  assert.equal(D.withdraw(desk, 'nobody'), null);
});

test('when two sources tie for the most answers moved, the earlier one is taken out', async () => {
  const tie = await D.openDesk(4, 2), w = D.withdraw(tie, 'cust-0001'), eps = tie.world.episodes.filter((e) => e.entity === 'cust-0001');
  assert.equal(w.episode, eps[0].id);
  assert.equal(w.outputs, 2);
});

test('the footprint check fails when either half of it differs', () => {
  const eps = desk.world.episodes, last = eps.filter((e) => e.entity === 'cust-0001')[2];
  const wrong = (f) => ({ ...desk, world: { ...desk.world, episodes: eps.map((e) => (e.id === 'ep-0002' ? f(e) : e)) } });
  assert.equal(D.withdraw(desk, 'cust-0001').exact, true);
  const cells = D.withdraw(wrong((e) => ({ ...e, delta: { W: Object.fromEntries(Object.entries(e.delta.W).map(([k, v]) => [k, v + 1])) } })), 'cust-0001');
  assert.equal(cells.episode, 'ep-0002');
  assert.equal(cells.exact, false, 'rows agree, cells do not');
  const rows = D.withdraw(wrong((e) => ({ ...e, rows: e.rows.map((r, i) => (i === 0 ? { ...r, id: e.id + '.zz' } : r)) })), 'cust-0001');
  assert.equal(rows.episode, 'ep-0002');
  assert.equal(rows.exact, false, 'cells agree, rows do not');
  assert.ok(last);
});

test('a fact corrected: the wrong item out, the right one in, and the right one passes the outside check', () => {
  const c = D.correct(desk, 'cust-0001');
  assert.deepEqual(c, { episode: 'ep-0002', key: 'p-1', from: 3, to: 0, outputs: 4, passes: true, kept: 13 });
  assert.equal(D.correct(desk, 'nobody'), null);
  const bare = { ...desk, world: { ...desk.world, episodes: desk.world.episodes.map((e) => ({ ...e, rows: e.rows.map((r) => ({ ...r, verified: false })) })) } };
  assert.equal(D.correct(bare, 'cust-0001'), null, 'a customer with no verified fact has nothing to correct');
});

test('a new source held in escrow changes nothing until it is released', async () => {
  const h = await D.hold(desk, 'cust-0001');
  assert.equal(h.to, (h.from + 1) % 4, 'the held fact is one answer away from what the agent says now');
  assert.deepEqual(h, { key: 'k39', from: h.from, to: h.to, held: true, whileHeld: 0, afterRelease: 1, entries: ['hibernated', 'adopted'] });
  assert.equal(h.from, desk.probes.length > 0 ? behave(latest(desk.repo).state, desk.probes.find((q) => q.key === 'k39')) : -1);
  assert.equal(await D.hold({}, 'cust-0001'), null);
});

test('an erasure is planned and counted, and nothing is removed', async () => {
  const before = JSON.stringify(desk.repo), p = await D.planErase(desk, 'cust-0001');
  assert.deepEqual(p, { entity: 'cust-0001', episodes: 3, entries: 3, snapshots: 12, traces: 92, rows: 7, cells: 8, outputs: 5, run: false });
  assert.equal(p.run, false, 'the erasure claim waits for its owner: this is a plan');
  assert.equal(JSON.stringify(desk.repo), before, 'the repository is untouched');
  assert.equal(await D.planErase(desk, 'nobody'), null);
  assert.equal(p.entries, mine('cust-0001').length);
});

test('nothing here throws on garbage', async () => {
  const hostile = new Proxy({}, { get() { throw new Error('boom'); } });
  for (const g of [undefined, null, 0, 'x', [], {}, { world: 5 }, hostile]) {
    assert.equal(D.whereItWent(g, 'cust-0001'), null);
    assert.equal(D.withdraw(g, 'cust-0001'), null);
    assert.equal(D.correct(g, 'cust-0001'), null);
    assert.equal(await D.hold(g, 'cust-0001'), null);
    assert.equal(await D.planErase(g, 'cust-0001'), null);
  }
  assert.equal(typeof D.openDesk, 'function');
});
