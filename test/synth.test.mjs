import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import * as S from '../src/synth.mjs';
import * as L from '../src/learned-checkpoint.mjs';
import { canon } from '../vendor/organs/genome-spec.mjs';
import { ep } from './helpers.mjs';

const sha = (x) => createHash('sha256').update(canon(x)).digest('hex');
const state = (...eps) => L.derive(eps).state;
const KEYS = ['k00', 'k01', 'k02', 'k03', 'k07', 'k39', 'q-1', 'p-3', 'n-0', 'z'];

test('the seeded generator is the same everywhere, and stays inside its range', () => {
  const r = S.rng(1), seq = Array.from({ length: 10 }, () => r(1000));
  assert.deepEqual(seq, [627, 2, 527, 981, 968, 281, 612, 720, 425, 994]);
  const z = S.rng(0);
  assert.deepEqual(Array.from({ length: 6 }, () => z(97)), [25, 0, 21, 14, 45, 52]);
  const again = S.rng(1);
  assert.deepEqual(Array.from({ length: 10 }, () => again(1000)), seq);
  const big = S.rng(5);
  for (let i = 0; i < 500; i++) { const x = big(7); assert.ok(Number.isInteger(x) && x >= 0 && x < 7); }
  assert.equal(S.rng(3)(1), 0);
  assert.equal(S.rng(3)(0), 0);
  assert.notDeepEqual(Array.from({ length: 5 }, ((g) => () => g(1000))(S.rng(2))), seq.slice(0, 5));
  assert.equal(S.rng(2 ** 32 + 1)(1000), S.rng(1)(1000), 'the seed is read as a 32 bit number');
});

test('the frozen base has an answer for every key, and the checker knows the truth', () => {
  assert.deepEqual(KEYS.map(S.baseAnswer), [3, 2, 2, 0, 0, 3, 0, 0, 1, 2]);
  assert.deepEqual(KEYS.map(S.truth), [3, 0, 1, 2, 2, 3, 3, 1, 1, 0]);
  // a private key is a fact the base had wrong: its truth is never the base's answer, and is one step on from it
  for (let i = 0; i < 30; i++) { const k = 'p-' + i; assert.notEqual(S.truth(k), S.baseAnswer(k)); assert.equal(S.truth(k), (S.baseAnswer(k) + 1) % S.L); }
  assert.equal(S.truth(7) === S.truth('7'), true);
  assert.equal(S.truth('p-3'), 1);
  assert.equal(S.truth('xp-3') === S.truth('p-3'), false, 'only a key that starts with p- is private');
  assert.deepEqual([S.L, S.F, S.MEM], [4, 24, 100]);
  const f = (S.truth('k99') + 1) % 4, c = S.check({ k99: f });
  assert.equal(c({ key: 'k00', value: 3 }), true);
  assert.equal(c({ key: 'k00', value: 2 }), false);
  assert.equal(c({ key: 'k99', value: f }), true, 'a fact the world has since learned');
  assert.equal(c({ key: 'k99', value: (f + 1) % 4 }), false);
  assert.equal(c({ key: 'k99', value: S.truth('k99') }), true);
  assert.equal(S.check(null)({ key: 'k00', value: 3 }), true);
  assert.equal(S.check(null)({ key: 'k00', value: 2 }), false);
  assert.equal(S.check([])({ key: 'k00', value: 2 }), false);
  for (const row of [null, undefined, 5, 'x', [], () => 1]) assert.equal(S.check({})(row), false);
});

test('behave: the base, the adapter and verified memory, and nothing else', () => {
  const empty = L.emptyState(), q = (key, feats = []) => ({ key, feats });
  for (const k of KEYS) assert.equal(S.behave(empty, q(k)), S.baseAnswer(k));
  // a verified row adds 100 to the answer it names; one that is not verified adds nothing
  const verified = state(ep('a', 'c', [['r', 'k00', 1, true]], {})), provisional = state(ep('a', 'c', [['r', 'k00', 1, false]], {}));
  assert.equal(S.behave(verified, q('k00')), 1);
  assert.equal(S.behave(provisional, q('k00')), S.baseAnswer('k00'));
  assert.equal(S.behave(verified, q('k01')), S.baseAnswer('k01'), 'a row names its own key only');
  // two rows beat one; a tie goes to the lower answer
  assert.equal(S.behave(state(ep('a', 'c', [['r', 'k00', 2, true], ['s', 'k00', 2, true], ['t', 'k00', 0, true]], {})), q('k00')), 2);
  // the base never likes two answers alike, so a tie is made with the adapter: the lower answer wins it
  const top = S.baseAnswer('k00');
  for (const u of [0, 1, 2, 3].filter((l) => l !== top)) assert.equal(S.behave(state(ep('a', 'c', [], { W: { [u * S.F + 5]: S.liking('k00', top) - S.liking('k00', u) } })), q('k00', [5])), Math.min(top, u), `tie between ${top} and ${u}`);
  assert.equal(S.liking('k00', 0) >= 0 && S.liking('k00', 0) < 10, true);
  // the adapter: cell (answer x 24 + feature) adds to that answer for a query that carries the feature
  const F = S.F, w = (cells) => state(ep('a', 'c', [], { W: cells }));
  assert.equal(S.behave(w({ [1 * F + 5]: 50 }), q('k00', [5])), 1);
  assert.equal(S.behave(w({ [1 * F + 5]: 50 }), q('k00', [6])), S.baseAnswer('k00'), 'another feature does not feel it');
  assert.equal(S.behave(w({ [1 * F + 5]: 50 }), q('k00')), S.baseAnswer('k00'));
  assert.equal(S.behave(w({ [2 * F + 5]: 50, [1 * F + 5]: 30 }), q('k00', [5])), 2);
  assert.equal(S.behave(w({ [2 * F + 5]: 50, [2 * F + 6]: -80 }), q('k00', [5, 6])), S.baseAnswer('k00') === 2 ? 3 : S.baseAnswer('k00'), 'cells add');
  assert.equal(S.behave(w({ [3 * F + 0]: 20, [3 * F + 1]: 20 }), q('q-9', [0, 1])), 3);
  // memory and adapter together
  assert.equal(S.behave(state(ep('a', 'c', [['r', 'k00', 2, true]], { W: { [3 * F + 5]: 500 } })), q('k00', [5])), 3);
  // anything that is not a query or a state is read as nothing, never an error
  assert.equal(S.behave(empty, null), S.baseAnswer(''));
  assert.equal(S.behave(empty, { feats: [1] }), S.baseAnswer('undefined'));
  assert.equal(S.behave(empty, { key: 5 }), S.baseAnswer('5'));
  assert.equal(S.behave(empty, { key: 'k00', feats: 'x' }), S.baseAnswer('k00'));
  assert.equal(S.behave(empty, { key: 'k00', feats: ['x', null] }), S.baseAnswer('k00'));
  for (const g of [null, 7, 'x', {}, { cells: { W: 5 } }, { cells: [] }, { v: 'learned-state/1', rows: {}, cells: { W: 'x' }, eps: {} }]) assert.equal(S.behave(g, q('k00', [1])), S.baseAnswer('k00'));
});

test('the made-up world: customers, episodes in learning order, and probes', () => {
  const w = S.makeWorld(7, 4);
  assert.equal(sha(w), '1707ddc34ce08c1dad201f175d6b77a8c593aa3d87de4f460e4cf9abfc71f659');
  assert.deepEqual(w.entities, ['cust-0000', 'cust-0001', 'cust-0002', 'cust-0003']);
  assert.equal(w.episodes.length, 13);
  assert.equal(w.probes.length, 4 * 2 + 20);
  assert.deepEqual(w.episodes.slice(0, 5).map((e) => `${e.id}:${e.entity}`), ['ep-0001:cust-0000', 'ep-0002:cust-0001', 'ep-0003:cust-0002', 'ep-0004:cust-0003', 'ep-0005:cust-0000'], 'every customer\'s first episode comes first');
  const per = {};
  for (const e of w.episodes) { assert.equal(L.check(e).ok, true, e.id); per[e.entity] = (per[e.entity] ?? 0) + 1; }
  for (const n of Object.values(per)) assert.ok(n >= 2 && n <= 4);
  assert.deepEqual(w.episodes.map((e) => e.id), Array.from({ length: 13 }, (_, i) => 'ep-' + String(i + 1).padStart(4, '0')));
  // a customer's first episode carries its private fact, verified and right, and an adapter nudge on three features
  for (const [i, e] of w.episodes.slice(0, 4).entries()) {
    assert.deepEqual(e.rows[0], { id: e.id + '.r0', key: 'p-' + i, value: S.truth('p-' + i), verified: true });
    assert.equal(Object.keys(e.delta.W).length >= 3 && Object.values(e.delta.W).filter((v) => v === 8).length >= 1, true);
  }
  // a row is verified exactly when it says what is true
  for (const e of w.episodes) for (const r of e.rows) assert.equal(r.verified, r.value === S.truth(r.key), r.id);
  assert.equal(w.episodes.some((e) => e.rows.some((r) => !r.verified)), true, 'some rows are wrong, and kept out of memory');
  // an episode with nothing to move has no tensor at all
  assert.equal(w.episodes.every((e) => Object.keys(e.delta).length === 0 || Object.keys(e.delta.W).length > 0), true);
  assert.equal(w.episodes.every((e) => Object.values(e.delta.W ?? {}).every((v) => v !== 0)), true);
  assert.equal(sha(S.makeWorld(7, 4)), sha(w));
  assert.notEqual(sha(S.makeWorld(8, 4)), sha(w));
  const x = S.makeWorld(9, 3, 'x');
  assert.equal(sha(x), '26a5abdb9c27928ed996441cfae45f94df5b7239e7eedc1c78b904282a4ce4b8');
  assert.equal(x.episodes[0].id, 'x-0001');
  assert.deepEqual(w.probes.slice(0, 4).map((p) => p.key), ['p-0', 'n-0', 'p-1', 'n-1']);
  assert.deepEqual(w.probes[0].feats, []);
  assert.equal(w.probes[1].feats.length, 3);
  for (const p of w.probes.slice(8)) { assert.ok(/^k[0-9]{2}$/.test(p.key)); assert.ok(p.feats.length <= 2); assert.equal(new Set(p.feats).size, p.feats.length); }
  // the nudge flips the entity's own private probe: it is the one thing that customer changes
  const alone = state(w.episodes[0]), probe = w.probes[1];
  assert.notEqual(S.behave(alone, probe), S.baseAnswer('n-0'));
  assert.equal(S.behave(alone, w.probes[0]), S.truth('p-0'));
});

test('the held set: queries on keys the memory knows, and novel ones only the adapter can move', () => {
  const h = S.heldSet(3, 10);
  assert.equal(sha(h), '35ea838304a4ba3f12ba233f19c1f07575280ae2b4b0eb5e451649ef2bd20ea0');
  assert.deepEqual(S.heldSet(3, 4), [{ key: 'k28', feats: [] }, { key: 'q-1', feats: [1, 18] }, { key: 'k19', feats: [3] }, { key: 'q-3', feats: [13, 4] }]);
  assert.equal(h.length, 10);
  h.forEach((q, i) => { assert.equal(q.key.startsWith(i % 2 === 0 ? 'k' : 'q-'), true); if (i % 2 === 1) assert.ok(q.feats.length >= 2 && q.feats.length <= 3); });
  assert.deepEqual(S.heldSet(3, 0), []);
  assert.notDeepEqual(S.heldSet(4, 10), h);
});

test('nothing here throws on garbage', () => {
  const junk = [undefined, null, 0, -1, NaN, 1.5, '', 'x', true, [], [1], {}, { a: [] }, () => 1, Symbol('s').description, new Proxy({}, { get() { throw new Error('boom'); } })];
  for (const a of junk) { assert.equal(typeof S.behave(a, a), 'number'); assert.doesNotThrow(() => S.behave(a, a)); assert.doesNotThrow(() => S.check(a)(a)); if (a !== junk[junk.length - 1]) { assert.doesNotThrow(() => S.truth(a)); assert.doesNotThrow(() => S.baseAnswer(a)); } }
  assert.equal(S.behave(junk[junk.length - 1], junk[junk.length - 1]), 0, 'what cannot be read answers 0');
  assert.equal(S.check({})(junk[junk.length - 1]), false);
  assert.equal(typeof S.default.behave, 'function');
});
