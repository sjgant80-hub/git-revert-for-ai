import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import * as L from '../src/learned-checkpoint.mjs';
import { canon } from '../vendor/organs/genome-spec.mjs';
import { ep, clone, yes, repoOf, trio } from './helpers.mjs';

const sha = (t) => createHash('sha256').update(t).digest('hex');
const ok = (r) => r.ok === true;
const bad = (r, why) => { assert.equal(r.ok, false, JSON.stringify(r).slice(0, 200)); if (why) assert.match(r.why, why); };

test('an episode has exactly one shape', () => {
  const good = ep('e1', 'cust-1', [['a', 'k1', 0, true]], { W: { 0: 1, 4: -1 } });
  const c = L.check(good);
  assert.equal(c.ok, true);
  assert.deepEqual(c.ep, good);
  assert.notEqual(c.ep, good, 'a copy, not the thing it was given');
  assert.equal(L.check(ep('e', 'c', [], {})).ok, true, 'an episode may carry nothing');
  assert.equal(L.check(ep('e', 'c', [['a', 'k', 0, false]], { W: { 0: 1000000000 } })).ok, true, 'the largest amount is allowed');
  assert.equal(L.check(ep('e', 'c', [], { W: { 0: -1000000000 } })).ok, true);
  assert.equal(L.check(ep('e', 'c', [], { W: { 123456789: 1 } })).ok, true, 'a nine digit index is allowed');
  assert.equal(L.check(ep('e', 'c', [['a', 'k', 0, true]], {})).ok, true, 'value zero is a value');
  const big = (n) => ({ id: 'e', entity: 'c', rows: Array.from({ length: n }, (_, i) => ({ id: `e.r${i}`, key: 'k', value: 1, verified: true })), delta: {} });
  assert.equal(L.check(big(1000)).ok, true);
  bad(L.check(big(1001)), /short list/);
  const cells = (n) => ({ id: 'e', entity: 'c', rows: [], delta: { W: Object.fromEntries(Array.from({ length: n }, (_, i) => [String(i), 1])) } });
  assert.equal(L.check(cells(10000)).ok, true);
  bad(L.check(cells(10001)), /short list/);
  assert.equal(L.check(good).ep.rows[0].id, 'e1.a');
});

test('what is not an episode is refused, one reason at a time', () => {
  const g = () => ep('e1', 'cust-1', [['a', 'k1', 1, true]], { W: { 1: 1 } });
  const with_ = (f) => { const x = g(); f(x); return x; };
  const cases = [
    null, undefined, 7, 'x', [], {}, { id: 'e' }, with_((x) => { x.extra = 1; }), with_((x) => { delete x.delta; }),
    with_((x) => { x.id = 5; }), with_((x) => { x.id = ''; }), with_((x) => { x.id = '-a'; }), with_((x) => { x.id = 'a'.repeat(65); }), with_((x) => { x.id = 'a b'; }),
    with_((x) => { x.entity = 5; }), with_((x) => { x.entity = ''; }), with_((x) => { x.entity = 'a/b'; }),
    with_((x) => { x.rows = {}; }), with_((x) => { x.rows = 'x'; }),
    with_((x) => { x.rows[0].extra = 1; }), with_((x) => { delete x.rows[0].verified; }), with_((x) => { x.rows[0] = 7; }), with_((x) => { x.rows[0] = null; }),
    with_((x) => { x.rows[0].id = 5; }), with_((x) => { x.rows[0].id = 'other.a'; }), with_((x) => { x.rows[0].id = 'e1'; }), with_((x) => { x.rows[0].id = 'e1.a b'; }),
    with_((x) => { x.rows.push({ ...x.rows[0] }); }),
    with_((x) => { x.rows[0].key = 5; }), with_((x) => { x.rows[0].key = ''; }), with_((x) => { x.rows[0].key = 'a b'; }),
    with_((x) => { x.rows[0].value = 1.5; }), with_((x) => { x.rows[0].value = '1'; }), with_((x) => { x.rows[0].value = -1; }), with_((x) => { x.rows[0].value = null; }), with_((x) => { x.rows[0].value = 2 ** 53; }),
    with_((x) => { x.rows[0].verified = 1; }), with_((x) => { x.rows[0].verified = 'true'; }),
    with_((x) => { x.delta = []; }), with_((x) => { x.delta = null; }), with_((x) => { x.delta = 5; }),
    with_((x) => { x.delta = { 'a b': { 1: 1 } }; }), with_((x) => { x.delta = { W: [] }; }), with_((x) => { x.delta = { W: 5 }; }),
    with_((x) => { x.delta = { W: { '01': 1 } }; }), with_((x) => { x.delta = { W: { '-1': 1 } }; }), with_((x) => { x.delta = { W: { a: 1 } }; }), with_((x) => { x.delta = { W: { 1234567890: 1 } }; }),
    with_((x) => { x.delta = { W: { 1: 0 } }; }), with_((x) => { x.delta = { W: { 1: 1.5 } }; }), with_((x) => { x.delta = { W: { 1: '1' } }; }),
    with_((x) => { x.delta = { W: { 1: 1000000001 } }; }), with_((x) => { x.delta = { W: { 1: -1000000001 } }; }), with_((x) => { x.delta = { W: { 1: null } }; }),
  ];
  cases.forEach((c, i) => { assert.equal(L.check(c).ok, false, `case ${i}: ${JSON.stringify(c)}`); assert.equal(typeof L.check(c).why, 'string'); });
  bad(L.check({ ...g(), id: 5 }), /plain names/);
  bad(L.check(null), /is \{ id, entity, rows, delta \}/);
  assert.equal(L.check(g()).ok, true);
});

test('learning one episode: rows, cells, and nothing else', () => {
  const s0 = L.emptyState(), before = clone(s0);
  assert.deepEqual(s0, { v: 'learned-state/1', rows: {}, cells: {}, eps: {} });
  const a = L.learn(s0, trio()[0]);
  assert.equal(a.ok, true);
  assert.deepEqual(s0, before, 'the state it was given is not changed');
  assert.deepEqual(a.state.rows['e1.a'], { id: 'e1.a', ep: 'e1', entity: 'cust-1', key: 'k1', value: 2, verified: true });
  assert.equal(a.state.rows['e1.b'].verified, false, 'a row that is not verified is kept, provisional');
  assert.deepEqual(a.state.cells, { W: { 3: 5, 4: 2 } });
  assert.deepEqual(a.state.eps.e1, trio()[0]);
  // cells add, and a cell that comes to nothing is gone, and a tensor with no cell is gone
  const b = L.learn(a.state, trio()[1]);
  assert.deepEqual(b.state.cells, { W: { 4: 2, 9: 1 } });
  const c = L.learn(L.learn(L.emptyState(), ep('x', 'c', [], { W: { 1: 4 } })).state, ep('y', 'c', [], { W: { 1: -4 } }));
  assert.deepEqual(c.state.cells, {});
  assert.deepEqual(L.learn(c.state, ep('z', 'c', [], { W: { 1: 4, 2: 1 }, V: { 5: 1 } })).state.cells, { V: { 5: 1 }, W: { 1: 4, 2: 1 } });
  assert.deepEqual(L.learn(L.learn(L.emptyState(), ep('x', 'c', [], { W: { 1: 4 } })).state, ep('y', 'c', [], { W: { 1: 1 }, V: { 0: 1 } })).state.cells, { V: { 0: 1 }, W: { 1: 5 } });
});

test('what cannot be learned is refused and nothing moves', () => {
  const s = L.learn(L.emptyState(), trio()[0]).state;
  bad(L.learn(s, trio()[0]), /already in the state/);
  bad(L.learn(s, { ...trio()[0], id: 'zzz' }), /plain names|row id/);
  const stray = { ...clone(s), eps: {}, rows: { 'q.a': { id: 'q.a' } } };
  bad(L.learn(stray, ep('q', 'c', [['a', 'k', 1, true]], {})), /row of this episode is already/);
  for (const g of [null, 7, 'x', [], {}, { v: 'learned-state/1' }, { ...s, extra: 1 }, { ...s, v: 'other' }, { ...s, rows: [] }, { ...s, cells: 5 }, { ...s, eps: null }]) bad(L.learn(g, trio()[0]), /not a learned state/);
  bad(L.learn(s, null), /is \{ id, entity, rows, delta \}/);
  bad(L.learn({ ...clone(s), cells: { W: 5 } }, ep('n', 'c', [], { W: { 1: 1 } })), /not data a learned state can read/);
  assert.deepEqual(s, L.learn(L.emptyState(), trio()[0]).state);
});

test('a state is the same whatever order its episodes came in', () => {
  const [a, b, c] = trio();
  const x = L.derive([a, b, c]), y = L.derive([c, a, b]), z = L.derive([b, c, a]);
  assert.equal(canon(x.state), canon(y.state));
  assert.equal(canon(y.state), canon(z.state));
  assert.deepEqual(L.derive([]).state, L.emptyState());
  bad(L.derive([a, a]), /already in the state/);
  bad(L.derive([a, { id: 5 }]), /is { id, entity, rows, delta }/);
  bad(L.derive('x'), /list of episodes/);
  bad(L.derive(null), /list of episodes/);
  bad(L.derive({}), /list of episodes/);
  bad(L.derive([a, ep('e1', 'cust-9', [], {})]), /already/);
  // two episodes cannot share a row id even from different episode ids when handed over by hand
  assert.equal(L.derive([a, b]).ok, true);
});

test('taking one thing out re-derives from what is left', () => {
  const s = L.derive(trio()).state;
  const noId = L.without(s, { id: 'e2' });
  assert.equal(noId.ok, true);
  assert.equal(canon(noId.state), canon(L.derive([trio()[0], trio()[2]]).state));
  const noEntity = L.without(s, { entity: 'cust-1' });
  assert.equal(canon(noEntity.state), canon(L.derive([trio()[1]]).state));
  assert.deepEqual(Object.keys(noEntity.state.eps), ['e2']);
  assert.equal(canon(L.without(s, { id: 'nope' }).state), canon(s), 'taking out what is not there changes nothing');
  assert.equal(canon(L.without(s, { entity: 'nobody' }).state), canon(s));
  for (const p of [null, 7, 'x', [], {}, { id: 'e1', entity: 'cust-1' }, { id: 5 }, { entity: 5 }, { id: 5, entity: 5 }]) bad(L.without(s, p), /name one episode id or one entity/);
  bad(L.without(null, { id: 'e1' }), /not a learned state/);
  bad(L.without({}, { id: 'e1' }), /not a learned state/);
  assert.equal(L.without(s, { id: 'e1' }).ok, true);
});

test('intact: a state is exactly what its episodes derive, so nothing can hide in it', () => {
  const s = L.derive(trio()).state;
  assert.equal(L.intact(s), true);
  assert.equal(L.intact(L.emptyState()), true);
  const cell = clone(s); cell.cells.W[3] += 1;
  const row = clone(s); row.rows['e1.a'].value = 0;
  const stray = clone(s); stray.rows.ghost = { id: 'ghost' };
  const eps = clone(s); delete eps.eps.e2;
  const tensor = clone(s); tensor.cells.Z = { 0: 1 };
  for (const t of [cell, row, stray, eps, tensor, null, 7, 'x', {}, { ...s, cells: { W: 5 } }, { ...s, eps: { e1: 7 } }]) assert.equal(L.intact(t), false);
});

test('visible: only verified rows, by id', () => {
  const s = L.derive(trio()).state;
  assert.deepEqual(L.visible(s).map((r) => r.id), ['e1.a', 'e2.a', 'e3.a']);
  assert.equal(L.visible(s).every((r) => r.verified === true), true);
  assert.deepEqual(L.visible(L.derive([ep('b', 'c', [['z', 'k', 1, true], ['a', 'k', 1, true]], {})]).state).map((r) => r.id), ['b.a', 'b.z']);
  for (const g of [null, 7, 'x', [], {}, { ...s, rows: 5 }]) assert.deepEqual(L.visible(g), []);
});

test('hashes are sha-256 of the sealed canonical form', async () => {
  const s = L.derive(trio()).state;
  assert.equal(await L.stateHash(s), sha(canon(s)));
  assert.equal(await L.stateHash({ b: 1, a: 2 }), sha('{"a":2,"b":1}'));
  assert.equal(await L.stateHash(undefined), null);
  assert.equal(await L.stateHash(() => 1), null);
  assert.equal(await L.who('cust-1'), sha('learned-who/1|cust-1'));
  for (const x of [5, null, undefined, {}]) assert.equal(await L.who(x), null);
});

test('a repository starts as a ledger of one entry and its snapshot', async () => {
  const r = await L.newRepo('t');
  assert.equal(r.ok, true);
  const repo = r.repo, h = await L.stateHash(L.emptyState());
  assert.deepEqual(Object.keys(repo).sort(), ['blobs', 'escrow', 'ledger', 'seal', 'tombstones', 'v']);
  assert.equal(repo.v, 'learned-repo/1');
  assert.equal(repo.seal, sha(canon({ v: 'learned-repo-seal/1', label: 't' })));
  assert.equal(repo.ledger.length, 1);
  assert.deepEqual({ ...repo.ledger[0], hash: 'x' }, {
    n: 0, prev: repo.seal, round: 0, verdict: 'seed', version: h, sha: null, parent: null, changed: [], act: null, fitness: { base: null, got: null }, controls: null, why: [], hash: 'x',
  });
  assert.deepEqual(repo.blobs, { [h]: L.emptyState() });
  assert.deepEqual(repo.escrow, {});
  assert.deepEqual(repo.tombstones, []);
  assert.equal((await L.verifyRepo(repo)).ok, true);
  assert.equal(canon((await L.newRepo('t')).repo), canon(repo), 'the same label makes the same repository');
  assert.notEqual((await L.newRepo('u')).repo.seal, repo.seal);
  bad(await L.newRepo(undefined), /plain data/);
  bad(await L.newRepo(() => 1), /plain data/);
  for (const s of [null, 7, 'abc', 'G'.repeat(64), 'a'.repeat(63), 'a'.repeat(65), 'A'.repeat(64)]) bad(await L.startRepo(s), /sha-256 in hex/);
  assert.equal((await L.startRepo('a'.repeat(64))).ok, true);
});

test('checkpoint: an episode that passes the four controls is adopted and chained', async () => {
  const repo = (await L.newRepo('t')).repo, snap = clone(repo);
  const g = await L.checkpoint(repo, trio()[0], yes);
  assert.equal(g.ok, true);
  assert.equal(g.adopted, true);
  assert.deepEqual(repo, snap, 'the repository it was given is not changed');
  const e = g.entry, s = L.derive([trio()[0]]).state, v = await L.stateHash(s);
  assert.deepEqual({ ...e, hash: 'x', prev: 'x' }, {
    n: 1, prev: 'x', round: 1, verdict: 'adopted', version: v, sha: v, parent: repo.ledger[0].version, changed: ['rows/e1.a', 'rows/e1.b'], act: 'learn', fitness: { base: null, got: null },
    controls: { previous: true, clones: true, 'plain-training': true, external: true }, why: [], who: await L.who('cust-1'), episode: 'e1', hash: 'x',
  });
  assert.equal(e.prev, repo.ledger[0].hash);
  assert.equal(g.repo.ledger.length, 2);
  assert.deepEqual(g.repo.blobs[v], s);
  assert.equal(Object.keys(g.repo.blobs).length, 2);
  assert.equal((await L.verifyRepo(g.repo)).ok, true);
  assert.equal(L.latest(g.repo).version, v);
  assert.deepEqual(g.repo.escrow, {});
});

test('checkpoint: a row that claims to be verified must pass the outside check, or the episode is hibernated, never applied', async () => {
  const repo = await repoOf('t', []);
  const lying = ep('e1', 'c', [['a', 'k', 1, true]], { W: { 1: 1 } });
  for (const deps of [{ check: () => false }, { check: () => 1 }, { check: () => { throw new Error('x'); } }, {}, undefined, { check: 'no' }]) {
    const g = await L.checkpoint(repo, lying, deps);
    assert.equal(g.ok, true);
    assert.equal(g.adopted, false);
    assert.equal(g.entry.verdict, 'hibernated');
    assert.deepEqual(g.entry.why, ['it did not pass the control: external']);
    assert.equal(g.entry.controls, null);
    assert.equal(g.entry.version, 'e1', 'a refusal is named by the episode, not by a version');
    assert.equal(g.entry.sha, null);
    assert.equal(g.entry.parent, repo.ledger[0].version);
    assert.equal(g.repo.ledger.length, 2);
    assert.deepEqual(g.repo.blobs, repo.blobs, 'no snapshot is made');
    assert.equal((await L.verifyRepo(g.repo)).ok, true);
    assert.equal(L.latest(g.repo).version, repo.ledger[0].version);
  }
  // rows that do not claim to be verified need no check; one lying row among honest ones is enough
  assert.equal((await L.checkpoint(repo, ep('e2', 'c', [['a', 'k', 1, false]], {}), undefined)).adopted, true);
  assert.equal((await L.checkpoint(repo, ep('e2', 'c', [], { W: { 1: 1 } }), undefined)).adopted, true);
  let asked = 0;
  const seen = await L.checkpoint(repo, ep('e3', 'c', [['a', 'k', 1, true], ['b', 'k', 2, false], ['c', 'k', 3, true]], {}), { check: (r) => { asked += 1; return r.id !== 'e3.c'; } });
  assert.equal(seen.adopted, false);
  assert.equal(asked, 2, 'only the rows that claim to be verified are asked');
});

test('checkpoint: a caller\'s own hand for any of the four slots must say yes as well', async () => {
  const repo = await repoOf('t', []), e = ep('e1', 'c', [['a', 'k', 1, true]], { W: { 1: 1 } });
  for (const kind of ['previous', 'clones', 'plain-training', 'external']) {
    for (const hand of [() => false, () => 1, () => 'yes', () => undefined, () => { throw new Error('x'); }]) {
      const g = await L.checkpoint(repo, e, { check: () => true, controls: { [kind]: hand } });
      assert.equal(g.adopted, false, kind);
      assert.deepEqual(g.entry.why, ['it did not pass the control: ' + kind]);
    }
    const yesHand = await L.checkpoint(repo, e, { check: () => true, controls: { [kind]: () => true } });
    assert.equal(yesHand.adopted, true, kind);
  }
  const seenArgs = [];
  await L.checkpoint(repo, e, { check: () => true, controls: { previous: (child, parent) => { seenArgs.push([Object.keys(child.eps), Object.keys(parent.eps)]); return true; } } });
  assert.deepEqual(seenArgs, [[['e1'], []]], 'a hand is given the new state, then the one before it');
  const two = await L.checkpoint(repo, e, { check: () => true, controls: { clones: () => false, external: () => false } });
  assert.deepEqual(two.entry.why, ['it did not pass the control: clones', 'it did not pass the control: external']);
  const notObj = await L.checkpoint(repo, e, { check: () => true, controls: 'x' });
  assert.equal(notObj.adopted, true);
});

test('checkpoint: a version before it that is not the bytes the ledger names, or hides state, stops the episode', async () => {
  const one = await repoOf('t', [trio()[0]]), e = trio()[1];
  const v = one.ledger[1].version;
  // the snapshot is another intact state: the hash is not the one the ledger names
  const swapped = clone(one); swapped.blobs[v] = L.emptyState();
  const a = await L.checkpoint(swapped, e, yes);
  assert.equal(a.adopted, false);
  assert.deepEqual(a.entry.why, ['it did not pass the control: previous']);
  // the snapshot hashes to its name but its rows and cells are not what its episodes derive: state is hiding
  const hid = clone(one.blobs[v]); hid.cells.W[99] = 1;
  const hv = await L.stateHash(hid), hiding = clone(one);
  hiding.blobs = { [hv]: hid, [one.ledger[0].version]: L.emptyState() }; hiding.ledger[1].version = hv;
  const b = await L.checkpoint(hiding, e, yes);
  assert.equal(b.adopted, false);
  assert.deepEqual(b.entry.why, ['it did not pass the control: clones', 'it did not pass the control: plain-training']);
  // no snapshot at all
  const gone = clone(one); delete gone.blobs[v];
  bad(await L.checkpoint(gone, e, yes), /version before it is missing/);
});

test('checkpoint: an episode from a suspect source waits in escrow and changes nothing', async () => {
  const repo = await repoOf('t', [trio()[0]]), e = trio()[1], snap = clone(repo);
  const g = await L.checkpoint(repo, e, { check: () => true, suspect: (x) => x.entity === 'cust-2' });
  assert.equal(g.ok, true);
  assert.equal(g.held, true);
  assert.equal(g.adopted, undefined);
  assert.deepEqual(repo, snap);
  assert.deepEqual(g.repo.escrow, { 'cust-2': [e] });
  assert.deepEqual(g.repo.blobs, repo.blobs);
  const last = g.repo.ledger[2];
  assert.equal(last.verdict, 'hibernated');
  assert.equal(last.act, 'escrow');
  assert.deepEqual(last.why, ['held in escrow: its source is under suspicion']);
  assert.equal(last.version, 'e2');
  assert.equal(last.episode, 'e2');
  assert.equal(last.who, await L.who('cust-2'));
  assert.equal(last.parent, repo.ledger[1].version);
  assert.equal((await L.verifyRepo(g.repo)).ok, true);
  assert.equal(L.latest(g.repo).version, repo.ledger[1].version);
  // only a plain true holds an episode back
  for (const suspect of [() => false, () => 1, () => 'true', () => undefined, () => { throw new Error('x'); }]) assert.equal((await L.checkpoint(repo, e, { check: () => true, suspect })).adopted, true);
  assert.equal((await L.checkpoint(repo, e, { check: () => true, suspect: 'x' })).adopted, true);
});

test('checkpoint: what is not an episode, or not a repository, or an episode twice, writes nothing', async () => {
  const repo = await repoOf('t', [trio()[0]]);
  bad(await L.checkpoint(repo, null, yes), /is \{ id, entity, rows, delta \}/);
  bad(await L.checkpoint(repo, trio()[0], yes), /already in the state/);
  assert.equal(repo.ledger.length, 2);
  const e = trio()[1], r = (f) => { const x = clone(repo); f(x); return x; };
  const wrecks = [null, undefined, 7, 'x', [], {}, r((x) => { delete x.v; }), r((x) => { x.v = 'other'; }), r((x) => { delete x.seal; }), r((x) => { x.seal = 'zz'; }), r((x) => { x.seal = x.seal.toUpperCase(); }),
    r((x) => { x.ledger = []; }), r((x) => { x.ledger = {}; }), r((x) => { delete x.blobs; }), r((x) => { x.blobs = []; }), r((x) => { delete x.escrow; }), r((x) => { x.escrow = []; }), r((x) => { delete x.tombstones; }), r((x) => { x.tombstones = {}; })];
  for (const w of wrecks) bad(await L.checkpoint(w, e, yes), /not a learned repository/);
});

test('reading the repository at a checkpoint', async () => {
  const repo = await repoOf('t', trio());
  assert.equal(repo.ledger.length, 4);
  const s0 = L.stateAt(repo, 0), s1 = L.stateAt(repo, 1), s3 = L.stateAt(repo, 3);
  assert.deepEqual(s0.state, L.emptyState());
  assert.deepEqual(Object.keys(s1.state.eps), ['e1']);
  assert.deepEqual(Object.keys(s3.state.eps), ['e1', 'e2', 'e3']);
  assert.equal(s3.version, repo.ledger[3].version);
  assert.equal(L.latest(repo).version, s3.version);
  for (const n of [-1, 4, 1.5, '1', null, undefined, NaN]) bad(L.stateAt(repo, n), /no such checkpoint/);
  bad(L.stateAt(null, 0), /not a learned repository/);
  bad(L.latest(null), /not a learned repository/);
  bad(L.latest({}), /not a learned repository/);
  // a hibernated entry is not a checkpoint: it reads as the one before it
  const held = (await L.checkpoint(repo, ep('e9', 'c', [['a', 'k', 1, true]], {}), { check: () => false })).repo;
  assert.equal(held.ledger.length, 5);
  assert.equal(L.stateAt(held, 4).version, s3.version);
  const noBlob = clone(repo); delete noBlob.blobs[s3.version];
  bad(L.latest(noBlob), /no such checkpoint/);
});

test('verifyRepo: whole, or it says where it is not', async () => {
  const repo = await repoOf('t', trio());
  assert.equal((await L.verifyRepo(repo)).ok, true);
  assert.equal((await L.verifyRepo(repo, repo.ledger[3].hash)).ok, true);
  bad(await L.verifyRepo(repo, 'f'.repeat(64)), /ledger breaks at entry 3/);
  const r = (f) => { const x = clone(repo); f(x); return x; };
  bad(await L.verifyRepo(r((x) => { x.ledger[1].why = ['x']; })), /ledger breaks/);
  bad(await L.verifyRepo(r((x) => { x.ledger.pop(); }), repo.ledger[3].hash), /ledger breaks/);
  bad(await L.verifyRepo(r((x) => { x.seal = 'a'.repeat(64); })), /ledger breaks at entry 0/);
  bad(await L.verifyRepo(r((x) => { x.blobs.extra = L.emptyState(); })), /left over, or one is missing/);
  bad(await L.verifyRepo(r((x) => { delete x.blobs[x.ledger[2].version]; })), /left over, or one is missing/);
  bad(await L.verifyRepo(r((x) => { const k = x.ledger[2].version; x.blobs.other = x.blobs[k]; delete x.blobs[k]; })), /left over, or one is missing/);
  bad(await L.verifyRepo(r((x) => { x.blobs[x.ledger[2].version] = L.emptyState(); })), /not what the ledger says/);
  bad(await L.verifyRepo(r((x) => { x.blobs[x.ledger[2].version] = 7; })), /not what the ledger says/);
  bad(await L.verifyRepo(r((x) => { x.blobs[x.ledger[3].version].cells.W[3] = 99; })), /not what the ledger says/);
  bad(await L.verifyRepo(null), /not a learned repository/);
  bad(await L.verifyRepo({}), /not a learned repository/);
  // a snapshot that hashes to its name but hides state is caught by the re-derivation, not by the hash
  const hid = clone(repo.blobs[repo.ledger[3].version]); hid.rows.ghost = { id: 'ghost' };
  const swapped = r((x) => { delete x.blobs[x.ledger[3].version]; });
  const hv = await L.stateHash(hid); swapped.blobs[hv] = hid; swapped.ledger[3].version = hv;
  bad(await L.verifyRepo(swapped, undefined), /ledger breaks|not what the ledger says/);
});

test('revert, branch and revertBefore: back to a checkpoint, exactly, and the first line is untouched', async () => {
  const repo = await repoOf('t', trio()), snap = clone(repo);
  const rv = await L.revert(repo, 1);
  assert.equal(rv.ok, true);
  assert.deepEqual(repo, snap, 'the repository it was given is not changed');
  assert.equal(rv.repo.ledger.length, 2);
  assert.deepEqual(rv.dropped, ['e2', 'e3']);
  assert.deepEqual(rv.state, L.stateAt(repo, 1).state);
  assert.deepEqual(Object.keys(rv.repo.blobs).sort(), [repo.ledger[0].version, repo.ledger[1].version].sort());
  assert.equal((await L.verifyRepo(rv.repo)).ok, true);
  assert.equal(rv.repo.seal, repo.seal);
  assert.equal(canon(L.latest(rv.repo).state), canon(L.derive([trio()[0]]).state), 'the same state, byte for byte');
  // back to the seed, and to the very end
  assert.deepEqual((await L.revert(repo, 0)).dropped, ['e1', 'e2', 'e3']);
  assert.deepEqual((await L.revert(repo, 3)).dropped, []);
  assert.equal(canon((await L.revert(repo, 3)).repo), canon(repo));
  for (const n of [-1, 4, 1.5, '1', null, undefined]) bad(await L.revert(repo, n), /no such checkpoint/);
  bad(await L.revert(null, 1), /not a learned repository/);
  const broken = clone(repo); broken.ledger[2].why = ['x'];
  bad(await L.revert(broken, 1), /ledger breaks/);
  // a branch is a second line from there; each line can go on without the other
  const br = await L.branch(repo, 1);
  assert.equal(br.ok, true);
  assert.deepEqual(Object.keys(br), ['ok', 'repo']);
  assert.equal(br.repo.ledger.length, 2);
  const alt = await L.checkpoint(br.repo, ep('x1', 'cust-7', [['a', 'k9', 1, true]], {}), yes);
  assert.equal(alt.adopted, true);
  assert.equal((await L.verifyRepo(alt.repo)).ok, true);
  assert.notEqual(L.latest(alt.repo).version, L.latest(repo).version);
  assert.equal((await L.verifyRepo(repo)).ok, true);
  bad(await L.branch(repo, 9), /no such checkpoint/);
  bad(await L.branch(null, 0), /not a learned repository/);
  // revertBefore: the checkpoint just before an episode was learned, and what came after it goes too
  const before = await L.revertBefore(repo, 'e2');
  assert.equal(before.ok, true);
  assert.deepEqual(before.dropped, ['e2', 'e3']);
  assert.equal(L.latest(before.repo).version, repo.ledger[1].version);
  assert.deepEqual((await L.revertBefore(repo, 'e1')).dropped, ['e1', 'e2', 'e3']);
  assert.deepEqual((await L.revertBefore(repo, 'e1')).state, L.emptyState());
  bad(await L.revertBefore(repo, 'nope'), /never learned here/);
  bad(await L.revertBefore(null, 'e1'), /not a learned repository/);
  // a refusal after the checkpoint is not an episode learned: it is not listed as dropped
  const withRefusal = (await L.checkpoint(repo, ep('e9', 'c', [['a', 'k', 1, true]], {}), { check: () => false })).repo;
  assert.deepEqual((await L.revert(withRefusal, 2)).dropped, ['e3']);
  bad(await L.revertBefore(withRefusal, 'e9'), /never learned here/);
});

test('escrow: held episodes are applied only on a release, and dropped on a discard', async () => {
  let repo = await repoOf('t', [trio()[0]]);
  const suspect = (x) => x.entity === 'cust-2' || x.entity === 'cust-3';
  const e2 = trio()[1], e3 = ep('e3', 'cust-2', [['a', 'k5', 1, true]], { W: { 7: 1 } }), e4 = ep('e4', 'cust-3', [['a', 'k6', 1, true]], {});
  for (const e of [e2, e3, e4]) repo = (await L.checkpoint(repo, e, { check: () => true, suspect })).repo;
  assert.deepEqual(Object.keys(repo.escrow).sort(), ['cust-2', 'cust-3']);
  assert.equal(repo.escrow['cust-2'].length, 2);
  const rel = await L.release(repo, 'cust-2', yes);
  assert.equal(rel.ok, true);
  assert.deepEqual(rel.entries.map((e) => e.episode), ['e2', 'e3'], 'in the order they came');
  assert.equal(rel.entries.every((e) => e.verdict === 'adopted'), true);
  assert.deepEqual(Object.keys(rel.repo.escrow), ['cust-3']);
  assert.deepEqual(Object.keys(L.latest(rel.repo).state.eps).sort(), ['e1', 'e2', 'e3']);
  assert.equal((await L.verifyRepo(rel.repo)).ok, true);
  // a release goes through the gate: a row that fails the check is hibernated, not applied
  const gate = await L.release(repo, 'cust-2', { check: () => false });
  assert.equal(gate.ok, true);
  assert.equal(gate.entries.every((e) => e.verdict === 'hibernated'), true);
  assert.deepEqual(Object.keys(L.latest(gate.repo).state.eps), ['e1']);
  const viaControls = await L.release(repo, 'cust-2', { check: () => true, controls: { external: () => false } });
  assert.equal(viaControls.entries.every((e) => e.verdict === 'hibernated'), true);
  // the suspect hand is not carried into the release, or nothing could ever be released
  assert.equal((await L.release(repo, 'cust-3', { check: () => true, suspect })).entries[0].verdict, 'adopted');
  // nothing held: nothing happens
  const none = await L.release(repo, 'cust-9', yes);
  assert.equal(none.ok, true);
  assert.deepEqual(none.entries, []);
  assert.equal(none.repo.ledger.length, repo.ledger.length);
  const d = L.discard(repo, 'cust-2');
  assert.equal(d.ok, true);
  assert.equal(d.discarded, 2);
  assert.deepEqual(Object.keys(d.repo.escrow), ['cust-3']);
  assert.deepEqual(Object.keys(L.latest(d.repo).state.eps), ['e1']);
  assert.equal(L.discard(repo, 'cust-9').discarded, 0);
  bad(L.discard(null, 'x'), /not a learned repository/);
  bad(await L.release(null, 'x', yes), /not a learned repository/);
  // the same episode held twice cannot be released twice: the second is refused whole
  const twice = (await L.checkpoint((await L.checkpoint(await repoOf('t', []), e2, { check: () => true, suspect })).repo, e2, { check: () => true, suspect })).repo;
  bad(await L.release(twice, 'cust-2', yes), /already in the state/);
});

test('carry: a refusal is written again at the end of a rebuilt history', async () => {
  const base = await repoOf('t', [trio()[0]]);
  const refused = (await L.checkpoint(base, ep('e9', 'cust-9', [['a', 'k', 1, true]], {}), { check: () => false })).repo;
  const old = refused.ledger[2];
  const fresh = (await L.startRepo(base.seal)).repo;
  const c = await L.carry(fresh, old);
  assert.equal(c.ok, true);
  const e = c.repo.ledger[1];
  assert.deepEqual({ ...e, hash: 'x', prev: 'x' }, { ...old, n: 1, round: 1, parent: fresh.ledger[0].version, prev: 'x', hash: 'x' });
  assert.equal(e.prev, fresh.ledger[0].hash);
  assert.equal((await L.verifyRepo(c.repo)).ok, true);
  bad(await L.carry(fresh, base.ledger[1]), /only a hibernated entry/);
  bad(await L.carry(fresh, null), /only a hibernated entry/);
  bad(await L.carry(fresh, 7), /only a hibernated entry/);
  bad(await L.carry(null, old), /not a learned repository/);
});

test('nothing here throws on garbage', async () => {
  const hostile = new Proxy({}, { get() { throw new Error('boom'); }, ownKeys() { throw new Error('boom'); }, getPrototypeOf() { throw new Error('boom'); } });
  const loops = {}; loops.self = loops;
  const junk = [undefined, null, 0, -1, 1.5, NaN, Infinity, '', 'x', true, [], [1, [2]], {}, { a: { b: [] } }, loops, hostile, () => 1, Symbol('s'), 10n, new Date(0), new Map(), { v: 'learned-repo/1' }, { v: 'learned-state/1' }];
  const repo = await repoOf('t', [trio()[0]]);
  const sync = [L.check, L.learn, L.derive, L.without, L.intact, L.visible, L.stateAt, L.latest, L.discard];
  for (const f of sync) for (const a of junk) for (const b of [undefined, ...junk.slice(0, 8), repo]) assert.doesNotThrow(() => f(a, b), f.name);
  const wait = [L.stateHash, L.who, L.startRepo, L.newRepo, L.checkpoint, L.verifyRepo, L.revert, L.branch, L.revertBefore, L.release, L.carry];
  for (const f of wait) for (const a of [...junk, repo]) for (const b of [undefined, ...junk.slice(0, 8), trio()[1]]) await assert.doesNotReject(async () => f(a, b, undefined), f.name);
  for (const d of junk) await assert.doesNotReject(async () => L.checkpoint(repo, trio()[1], d));
  assert.equal(typeof L.default.checkpoint, 'function');
});
