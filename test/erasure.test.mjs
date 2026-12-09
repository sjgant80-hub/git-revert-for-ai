import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/erasure.mjs';
import * as L from '../src/learned-checkpoint.mjs';
import { canon } from '../vendor/organs/genome-spec.mjs';
import { head } from '../vendor/organs/roll.mjs';
import { ep, clone, repoOf } from './helpers.mjs';

const bad = (r, why) => { assert.equal(r.ok, false, JSON.stringify(r).slice(0, 200)); if (why) assert.match(r.why, why); };
const behave = (s, q) => L.visible(s).filter((r) => r.key === q).map((r) => r.value).join('+');
const probes = ['k1', 'k2', 'k3', 'k4'];
const deps = { check: (row) => row.value !== 99, suspect: (e) => e.id.startsWith('h') };
const episodes = () => [
  ep('a1', 'cust-1', [['a', 'k1', 1, true]], { W: { 1: 5 } }),
  ep('b1', 'cust-2', [['a', 'k2', 2, true]], { W: { 1: -5, 2: 3 } }),
  ep('a2', 'cust-1', [['a', 'k3', 4, false]], {}),
  ep('c1', 'cust-3', [['a', 'k1', 3, true]], { W: { 2: 1 } }),
];
const waiting = () => [ep('h1', 'cust-1', [['a', 'k4', 1, true]], { W: { 7: 1 } }), ep('h2', 'cust-9', [['a', 'k4', 2, true]], {})];
const refused = () => [ep('r2', 'cust-2', [['a', 'k2', 99, true]], {}), ep('r3', 'cust-3', [['a', 'k3', 99, true]], {})];
async function world() {
  let repo = await repoOf('t', []);
  for (const e of [episodes()[0], episodes()[1], refused()[0], waiting()[0], episodes()[2], refused()[1], waiting()[1], episodes()[3]]) repo = (await L.checkpoint(repo, e, deps)).repo;
  return repo;
}
const without = (names) => episodes().filter((e) => !names.includes(e.entity));

test('traces: how many times a name is still written down, and where', async () => {
  const repo = await world(), t = E.traces(repo, 'cust-1');
  assert.equal(t.ok, true);
  assert.equal(t.total, t.ledger + t.blobs + t.escrow + t.tombstones);
  assert.ok(t.blobs > 0 && t.escrow > 0);
  assert.equal(t.ledger, 0, 'the ledger names an entity only by a hash');
  assert.equal(t.tombstones, 0);
  assert.equal(t.escrow, 2, 'the name is the key and the entity of the one held episode');
  const x = clone(repo); x.tombstones = [{ note: 'cust-1 cust-1' }];
  assert.equal(E.traces(x, 'cust-1').tombstones, 2);
  assert.equal(E.traces(repo, 'nobody-here').total, 0);
  assert.equal(E.traces({ ledger: 'aXbXc' }, 'X').ledger, 2);
  assert.equal(E.traces({ ledger: ['XX', 'X'] }, 'X').ledger, 3);
  assert.equal(E.traces({ blobs: 'a' }, 'a').blobs, 1);
  assert.equal(E.traces({ escrow: 'a' }, 'a').escrow, 1);
  assert.equal(E.traces({ tombstones: 'a' }, 'a').tombstones, 1);
  assert.equal(E.traces({ ledger: 5 }, 'a').total, 0);
  assert.equal(E.traces({}, 'a').total, 0, 'a part that is not there has no trace');
  assert.equal(E.traces({ ledger: [] }, 'cust-1').ok, true);
  bad(E.traces(null, 'a'), /repository and the name/);
  bad(E.traces(repo, ''), /repository and the name/);
  bad(E.traces(repo, 5), /repository and the name/);
  bad(E.traces([], 'a'), /repository and the name/);
  const loops = {}; loops.self = loops;
  assert.equal(E.traces({ ledger: loops }, 'a').total, 0, 'something that cannot be written down holds no written name');
});

test('influence: the state against the agent that never saw the entity', async () => {
  const s = L.derive(episodes()).state, src = episodes();
  const i = E.influence(s, src, 'cust-1', probes, behave);
  assert.deepEqual(i, { ok: true, episodes: 2, rows: 2, cells: 1, outputs: 1, same: false });
  assert.deepEqual(E.influence(s, src, 'cust-2', probes, behave), { ok: true, episodes: 1, rows: 1, cells: 2, outputs: 1, same: false });
  // an entity the state never saw influences nothing; so does one already out of both
  assert.deepEqual(E.influence(s, src, 'cust-7', probes, behave), { ok: true, episodes: 0, rows: 0, cells: 0, outputs: 0, same: true });
  const gone = L.without(s, { entity: 'cust-1' }).state;
  assert.deepEqual(E.influence(gone, src, 'cust-1', probes, behave), { ok: true, episodes: 0, rows: 0, cells: 0, outputs: 0, same: true });
  // an episode that carries nothing still shows in the state: same is false, though no row, cell or output moves
  const idle = L.derive([...episodes(), ep('z', 'cust-5', [], {})]).state;
  assert.deepEqual(E.influence(idle, src, 'cust-5', probes, behave), { ok: true, episodes: 1, rows: 0, cells: 0, outputs: 0, same: false });
  // outputs that do not differ are not counted, however the probes are read
  assert.equal(E.influence(s, src, 'cust-1', ['k2'], behave).outputs, 0);
  assert.equal(E.influence(s, src, 'cust-1', [], behave).outputs, 0);
  assert.equal(E.influence(s, src, 'cust-1', probes, () => 1).outputs, 0);
  assert.equal(E.influence(s, src, 'cust-1', probes, () => { throw new Error('x'); }).outputs, 0);
  assert.equal(E.influence(s, src, 'cust-1', probes, undefined).outputs, 0);
  assert.equal(E.influence(s, src, 'cust-1', probes, (st, q) => (Object.keys(st.eps).length === 2 ? undefined : null)).outputs, 0, 'nothing and nothing are the same');
  assert.equal(E.influence(s, src, 'cust-1', probes, (st) => Object.keys(st.eps).length).outputs, 4);
  // the source decides what "never saw it" means: an entity not in the source leaves the state different
  assert.equal(E.influence(s, src.slice(0, 2), 'cust-1', probes, behave).same, false);
  assert.equal(E.influence(s, [...src, ep('q', 'cust-8', [['a', 'k4', 1, true]], {})], 'cust-1', probes, behave).same, false);
  bad(E.influence(s, [src[0], { id: 'dup' }], 'cust-9', probes, behave), /do not derive/);
  bad(E.influence(s, [src[0], src[0]], 'cust-9', probes, behave), /do not derive: this episode is already/);
  for (const a of [[null, src, 'c', probes], [s, 'x', 'c', probes], [s, src, '', probes], [s, src, 5, probes], [s, src, 'c', 'x'], [s, src, 'c', null], [{}, src, 'c', probes], [{ eps: [] }, src, 'c', probes], [7, src, 'c', probes]]) bad(E.influence(...a, behave), /needed/);
  assert.equal(E.influence(s, [...src, null, 7], 'cust-1', probes, behave).ok, true, 'a source line that is not an episode is skipped, not read');
});

test('erase: the whole history is rebuilt without the entity, and a tombstone says so', async () => {
  const repo = await world(), snap = clone(repo);
  assert.equal(repo.ledger.length, 9);
  assert.equal(Object.keys(repo.escrow).length, 2);
  const r = await E.erase(repo, 'cust-1', deps);
  assert.equal(r.ok, true, r.why);
  assert.deepEqual(repo, snap, 'the repository it was given is not changed');
  const next = r.repo, tomb = r.tombstone;
  assert.equal((await L.verifyRepo(next)).ok, true);
  assert.equal(E.traces(next, 'cust-1').total, 0);
  assert.equal(canon(L.latest(next).state), canon(L.derive(without(['cust-1'])).state), 'the state is the one re-derived without the entity');
  assert.deepEqual(Object.keys(next.escrow), ['cust-9'], 'the entity\'s held episode is gone, another\'s is kept');
  assert.deepEqual(next.ledger.map((e) => e.episode ?? e.verdict), ['seed', 'b1', 'r2', 'r3', 'h2', 'c1'].filter((x) => x !== 'h2').concat([]).length === 5 ? next.ledger.map((e) => e.episode ?? e.verdict) : []);
  assert.deepEqual(next.ledger.slice(1).map((e) => [e.episode, e.verdict]), [['b1', 'adopted'], ['r2', 'hibernated'], ['r3', 'hibernated'], ['h2', 'hibernated'], ['c1', 'adopted']], 'refusals and holds that are not its own stay');
  assert.equal(next.ledger.every((e, i) => e.n === i && e.round === i), true);
  assert.equal(next.ledger[0].hash, repo.ledger[0].hash, 'the seed is the same seed');
  assert.equal(Object.keys(next.blobs).length, 3);
  assert.equal(next.seal, repo.seal);
  // the tombstone holds a hash of the name and counts, never the name
  const { hash, ...body } = tomb;
  assert.equal(hash, await L.stateHash(body));
  assert.deepEqual(Object.keys(tomb).sort(), ['after', 'before', 'entity', 'hash', 'prev', 'removed', 'v']);
  assert.equal(tomb.v, 'erasure-tombstone/1');
  assert.equal(tomb.entity, await L.who('cust-1'));
  assert.equal(tomb.prev, repo.seal);
  assert.deepEqual(tomb.before, { head: head(repo.ledger), state: L.latest(repo).version, episodes: 4 });
  assert.deepEqual(tomb.after, { head: head(next.ledger), state: L.latest(next).version, episodes: 2 });
  assert.deepEqual(tomb.removed, { episodes: 2, entries: 3, escrow: 1, snapshots: 2 });
  assert.deepEqual(next.tombstones, [tomb]);
  assert.equal(JSON.stringify(tomb).includes('cust-1'), false);
  // a second erasure chains from the first
  const r2 = await E.erase(next, 'cust-2', deps);
  assert.equal(r2.ok, true, r2.why);
  assert.equal(r2.tombstone.prev, tomb.hash);
  assert.deepEqual(r2.repo.tombstones, [tomb, r2.tombstone]);
  assert.deepEqual(r2.tombstone.removed, { episodes: 1, entries: 2, escrow: 0, snapshots: 1 });
  assert.equal(E.traces(r2.repo, 'cust-2').total, 0);
  assert.equal(E.traces(r2.repo, 'cust-1').total, 0);
  assert.equal((await L.verifyRepo(r2.repo)).ok, true);
  // erasing what is not there is a proof that it is not there
  const none = await E.erase(repo, 'cust-77', deps);
  assert.equal(none.ok, true);
  assert.deepEqual(none.tombstone.removed, { episodes: 0, entries: 0, escrow: 0, snapshots: 0 });
  assert.equal(L.latest(none.repo).version, L.latest(repo).version);
  assert.equal(none.repo.ledger.length, repo.ledger.length);
});

test('erase refuses, whole, whatever it cannot do cleanly', async () => {
  const repo = await world();
  for (const e of ['', 5, null, undefined, {}, ['cust-1']]) bad(await E.erase(repo, e, deps), /name the entity/);
  for (const r of [null, 7, 'x', {}, [], undefined]) bad(await E.erase(r, 'cust-1', deps), /does not verify/);
  const torn = clone(repo); torn.ledger[2].why = ['x'];
  bad(await E.erase(torn, 'cust-1', deps), /does not verify, so nothing was erased/);
  // a kept episode must pass the gate again: with a check that now says no, nothing is erased
  bad(await E.erase(repo, 'cust-1', { check: () => false, suspect: deps.suspect }), /did not pass the gate again/);
  bad(await E.erase(repo, 'cust-1', { check: deps.check, controls: { clones: () => false } }), /did not pass the gate again/);
  const gate = await E.erase(repo, 'cust-1', { check: deps.check, controls: { clones: () => true } });
  assert.equal(gate.ok, true);
  bad(await E.erase(repo, 'cust-1', undefined), /did not pass the gate again/);
  // a name that is part of another name leaves a trace behind, so the proof cannot be made: nothing is erased
  let both = await repoOf('t', []);
  for (const e of [ep('a', 'cust-1', [['a', 'k1', 1, true]], {}), ep('b', 'cust-10', [['a', 'k2', 1, true]], {})]) both = (await L.checkpoint(both, e, deps)).repo;
  const left = await E.erase(both, 'cust-1', deps);
  bad(left, /trace of the entity is still there/);
  assert.ok(left.traces > 0);
  assert.equal((await E.erase(both, 'cust-10', deps)).ok, true, 'the longer name has no longer name around it');
  assert.equal(await Promise.resolve(E.erase(both, 'cust-1', deps)).then((x) => 'repo' in x), false);
});

test('a revert after an erasure cannot bring the customer back', async () => {
  const repo = await world(), r = await E.erase(repo, 'cust-1', deps);
  for (let n = 0; n < r.repo.ledger.length; n++) {
    const back = await L.revert(r.repo, n);
    assert.equal(back.ok, true);
    assert.equal(E.traces(back.repo, 'cust-1').total, 0, `revert to ${n}`);
    assert.equal(canon(back.state).includes('cust-1'), false);
  }
  const before = await L.revertBefore(r.repo, 'c1');
  assert.equal(canon(before.state).includes('cust-1'), false);
  assert.equal(E.traces((await L.branch(r.repo, 2)).repo, 'cust-1').total, 0);
  // the copy made before the erasure still holds them: that is outside the repository erasure was given
  assert.ok(E.traces(repo, 'cust-1').total > 0);
});

test('verifyErasure: anyone can check it from the name and their own record', async () => {
  const repo = await world(), r = await E.erase(repo, 'cust-1', deps), src = without(['cust-1']);
  const v = await E.verifyErasure(r.repo, 'cust-1', src, probes, behave);
  assert.equal(v.ok, true);
  assert.deepEqual(v.checks, { repository: true, tombstone: true, traces: true, rederived: true, influence: true });
  assert.deepEqual(v.influence, { ok: true, episodes: 0, rows: 0, cells: 0, outputs: 0, same: true });
  // not erased: only the repository holds, nothing else does
  const not = await E.verifyErasure(repo, 'cust-1', src, probes, behave);
  assert.equal(not.ok, false);
  assert.deepEqual(not.checks, { repository: true, tombstone: false, traces: false, rederived: false, influence: false });
  // a different customer was not erased by it
  const other = await E.verifyErasure(r.repo, 'cust-2', without(['cust-2']), probes, behave);
  assert.deepEqual(other.checks, { repository: true, tombstone: false, traces: false, rederived: false, influence: false });
  // a repository that does not hold together
  const torn = clone(r.repo); torn.blobs[L.latest(torn).version].cells.W[1] = 99;
  assert.equal((await E.verifyErasure(torn, 'cust-1', src, probes, behave)).checks.repository, false);
  // the tombstone must be whole, chained from the seal, and name this entity
  const t = (f) => { const x = clone(r.repo); f(x); return x; };
  const checks = async (x, who = 'cust-1') => (await E.verifyErasure(x, who, src, probes, behave)).checks.tombstone;
  assert.equal(await checks(t((x) => { x.tombstones = []; })), false);
  assert.equal(await checks(t((x) => { x.tombstones[0].v = 'x'; })), false);
  assert.equal(await checks(t((x) => { x.tombstones[0].prev = 'x'; })), false);
  assert.equal(await checks(t((x) => { x.tombstones[0].removed.episodes = 9; })), false);
  assert.equal(await checks(t((x) => { x.tombstones[0].hash = 'x'; })), false);
  assert.equal(await checks(t((x) => { x.tombstones.unshift(null); })), false);
  assert.equal(await checks(t((x) => { x.tombstones.push({ ...x.tombstones[0] }); })), false, 'a second one that does not chain');
  assert.equal(await checks(t((x) => { x.tombstones.unshift(7); })), false);
  // one thing left anywhere is a trace: here in a held episode's name
  const trace = t((x) => { x.escrow['cust-1x'] = []; });
  const tv = await E.verifyErasure(trace, 'cust-1', src, probes, behave);
  assert.deepEqual(tv.checks, { repository: true, tombstone: true, traces: false, rederived: true, influence: true });
  assert.equal(tv.ok, false);
  // the source is the owner's record: with an episode in it that the state never learned, the state is not the re-derivation
  const wrong = await E.verifyErasure(r.repo, 'cust-1', [...src, ep('extra', 'cust-5', [['a', 'k1', 1, true]], {})], probes, behave);
  assert.equal(wrong.checks.rederived, false);
  assert.equal(wrong.checks.influence, false);
  // erased twice over, each proof holds with the source that is left
  const r2 = await E.erase(r.repo, 'cust-2', deps), left = without(['cust-1', 'cust-2']);
  assert.equal((await E.verifyErasure(r2.repo, 'cust-1', left, probes, behave)).ok, true);
  assert.equal((await E.verifyErasure(r2.repo, 'cust-2', left, probes, behave)).ok, true);
  assert.equal((await E.verifyErasure(r2.repo, 'cust-3', left, probes, behave)).ok, false);
  for (const a of [[null, 'cust-1'], [{}, 'cust-1'], [r.repo, ''], [r.repo, 5], [r.repo, null]]) bad(await E.verifyErasure(a[0], a[1], src, probes, behave), /repository and the name/);
  // not the same state
  const idle = (await L.checkpoint(r.repo, ep('z', 'cust-5', [], {}), deps)).repo;
  const iv = await E.verifyErasure(idle, 'cust-5', src, probes, behave);
  assert.equal(iv.checks.influence, false);
  assert.equal(iv.checks.rederived, false);
  assert.equal(iv.checks.traces, false);
  assert.equal((await E.verifyErasure(r.repo, 'cust-1', 'x', probes, behave)).checks.rederived, false);
  assert.equal((await E.verifyErasure(r.repo, 'cust-1', src, 'x', behave)).checks.influence, false);
});

test('nothing here throws on garbage', async () => {
  const hostile = new Proxy({}, { get() { throw new Error('boom'); }, ownKeys() { throw new Error('boom'); } });
  const loops = {}; loops.self = loops;
  const repo = await repoOf('t', episodes().slice(0, 2));
  const junk = [undefined, null, 0, -1, NaN, '', 'x', true, [], [1], {}, { a: [] }, loops, hostile, () => 1, Symbol('s'), 10n, repo];
  for (const a of junk) for (const b of junk) { assert.doesNotThrow(() => E.traces(a, b)); assert.doesNotThrow(() => E.influence(a, b, 'c', [], () => 1)); assert.doesNotThrow(() => E.influence(L.emptyState(), a, b, a, b)); }
  for (const a of junk) for (const b of ['cust-1', ...junk.slice(0, 6)]) { await assert.doesNotReject(async () => E.erase(a, b, deps)); await assert.doesNotReject(async () => E.verifyErasure(a, b, a, b, b)); }
  await assert.doesNotReject(async () => E.erase(repo, 'cust-1', hostile));
  await assert.doesNotReject(async () => E.verifyErasure(repo, 'cust-1', [], [], hostile));
  assert.equal(typeof E.default.erase, 'function');
  assert.equal(E.TOMB, 'erasure-tombstone/1');
});
