// run.mjs — the three sealed runs, on the made-up world of synth.mjs. Each returns a plain record; src/claims.mjs rules
// on the record and on nothing else, and the page can make the same record again in your browser, byte for byte.
//   runC1(seed, trials)   learn, learn X, learn two more, then revert to before X: is the agent exactly what it was?
//   runA1(seed, planted)  plant items among made-up episodes: does attribution name exactly what each one moved?
//   runE1(seed, erased)   erase customers: do they influence nothing, by re-derivation? (waits for Simon's seal)
// Pure and total (async only for hashing): the same seed, the same record, whatever the machine.
import { checkpoint, derive, latest, newRepo, revertBefore, verifyRepo, release } from './learned-checkpoint.mjs';
import { attribute, diff, footprint, targeted } from './attribution.mjs';
import { erase, influence, traces, verifyErasure } from './erasure.mjs';
import { F, L, behave, check, heldSet, makeWorld, rng } from './synth.mjs';
import { canon } from '../vendor/organs/genome-spec.mjs';

const same = (a, b) => canon(a) === canon(b);
const count = (xs, f) => xs.filter(f).length;
const pad = (n, w) => String(n).padStart(w, '0');
const UNRELATED = 60;   // the bar's count of unrelated items (src/claims.mjs): the first sixty episodes of the world

export const SEEDS = Object.freeze({ c1: 1209100, a1: 1209200, e1: 1209300 });

export async function build(episodes, deps, from) {
  let repo = from ?? (await newRepo('git-revert-for-ai')).repo, adopted = 0, held = 0;
  for (const ep of episodes) {
    const got = await checkpoint(repo, ep, deps);
    repo = got.ok ? got.repo : repo;
    if (got.adopted === true) adopted += 1;
    if (got.held === true) held += 1;
  }
  return { repo, adopted, held };
}

// X: the thing the agent learns that we later take back. New facts on six held keys, and adapter cells on the features of
// the novel held queries, all pointing one answer away from where each query stood.
export function makeX(held, before, facts) {
  const rows = [], cells = {}, keys = new Set();
  held.forEach((q, i) => {
    const target = (before[i] + 1) % L;
    if (q.key.startsWith('k') && rows.length < 6 && !keys.has(q.key)) {
      keys.add(q.key); facts[q.key] = target;
      rows.push({ id: `learn-x.r${rows.length}`, key: q.key, value: target, verified: true });
    } else if (q.key.startsWith('q-')) for (const f of q.feats) cells[target * F + f] = (cells[target * F + f] ?? 0) + 30;
  });
  return { id: 'learn-x', entity: 'source-x', rows, delta: { W: cells } };
}

export async function runC1(seed, trials, entities = 6, hands = {}) {
  const out = [];
  for (let t = 0; t < trials; t++) {
    const s = seed + t, world = makeWorld(s, entities), facts = {}, deps = { check: check(facts) };
    const held = heldSet(s + 1000, 40), start = await build(world.episodes, deps), at0 = latest(start.repo);
    const before = held.map((q) => behave(at0.state, q));
    const x = makeX(held, before, facts), more = makeWorld(s + 5000, 1, 'later').episodes.slice(0, 2);
    const learned = await build([x, ...more], deps, start.repo), now = latest(learned.repo);
    const rev = await (hands.revert ?? revertBefore)(learned.repo, 'learn-x'), back = rev.ok ? latest(rev.repo) : null;
    out.push({
      trial: t, seed: s, episodes: world.episodes.length, held: held.length, adopted: learned.adopted,
      differAfterX: count(held, (q, i) => behave(now.state, q) !== before[i]),
      restored: back === null ? 0 : count(held, (q, i) => behave(back.state, q) === before[i]),
      stateSame: back !== null && back.version === at0.version, verified: rev.ok === true && (await verifyRepo(rev.repo)).ok === true,
      dropped: rev.ok ? rev.dropped.length : -1,
      ledger: learned.repo.ledger.map((e) => `${e.verdict[0]}:${e.episode ?? 'seed'}`).slice(-6),
      versions: { before: at0.version.slice(0, 12), afterX: now.version.slice(0, 12), reverted: back === null ? null : back.version.slice(0, 12) },
    });
  }
  return { v: 'c1-run/1', seed, trials: out };
}

// a planted item: rows on keys nobody else uses, and adapter cells that sit on cells already moved by others: the first taken
// back to exactly nothing, the second moved a little, the third a new one
export function plant(next, state, id, facts) {
  const used = Object.entries(state.cells.W ?? {}), take = () => used[next(used.length)] ?? ['0', 0];
  const rows = [0, 1].map((k) => { const key = `z${pad(k * 45 + next(45), 2)}`, value = next(L); facts[key] = value; return { id: `${id}.r${k}`, key, value, verified: true }; });
  const cells = {}, first = take(), second = take(), fresh = next(L * F);
  cells[first[0]] = first[1] === 0 ? 5 : -first[1];
  cells[second[0]] = cells[second[0]] ?? 7;
  cells[fresh] = (cells[fresh] ?? 0) + 3;
  return { id, entity: 'source-' + id, rows, delta: { W: cells } };
}

export async function runA1(seed, planted = 30, entities = 25, hands = {}) {
  const next = rng(seed), world = makeWorld(seed, entities), facts = {}, deps = { check: check(facts), suspect: (ep) => ep.id.startsWith('held-') };
  const slots = new Set(Array.from({ length: planted }, (_, k) => Math.floor(((k + next(1000) / 1000) * world.episodes.length) / planted)));
  let repo = (await newRepo('git-revert-for-ai')).repo, p = 0;
  const plantedEps = [];
  for (let at = 0; at < world.episodes.length; at++) {
    if (slots.has(at)) { const ep = plant(next, latest(repo).state, 'plant-' + pad(++p, 2), facts); plantedEps.push(ep); repo = (await checkpoint(repo, ep, deps)).repo; }
    repo = (await checkpoint(repo, world.episodes[at], deps)).repo;
  }
  while (p < planted) { const ep = plant(next, latest(repo).state, 'plant-' + pad(++p, 2), facts); plantedEps.push(ep); repo = (await checkpoint(repo, ep, deps)).repo; }
  const state = latest(repo).state, plantedRows = new Set(plantedEps.flatMap((e) => e.rows.map((r) => r.id)));
  // two more items wait in escrow: moved nothing, and attribution says so; one of them is then released
  const waiting = makeWorld(seed + 1, 2, 'held').episodes.slice(0, 2).map((e, k) => ({ ...e, entity: 'wait-' + k }));
  for (const e of waiting) repo = (await checkpoint(repo, e, deps)).repo;
  const heldNow = waiting.map((e) => attribute(repo, e.id));
  repo = (await release(repo, 'wait-1', { check: deps.check })).repo;
  const released = attribute(repo, waiting[1].id), still = attribute(repo, waiting[0].id);
  const rest = latest(repo).state;
  const rows = (x) => x.map((r) => r.id);
  const cellsOf = (d) => d.map(({ t, i, was, now }) => ({ t, i, by: was - now }));
  const judge = (ep) => {
    const a = attribute(repo, ep.id), fp = footprint(ep), t = (hands.targeted ?? targeted)(repo, ep.id), d = t.ok === true ? diff(rest, t.state) : null;
    return { id: ep.id, status: a.status, rowsMatch: same(a.rows, fp.rows), cellsMatch: same(a.cells, fp.cells), exact: a.exact === true, targeted: d !== null && same(rows(d.rows), fp.rows) && same(cellsOf(d.cells), fp.cells), overlaps: a.overlaps.length, rows: a.rows.length, cells: a.cells.length, named: { rows: a.rows, cells: a.cells } };
  };
  const never = Array.from({ length: 20 }, (_, k) => attribute(repo, `never-${pad(k, 2)}`));
  return {
    v: 'a1-run/1', seed, episodes: world.episodes.length, verified: (await verifyRepo(repo)).ok === true,
    planted: plantedEps.map(judge),
    unrelated: world.episodes.slice(0, UNRELATED).map((e) => ({ ...judge(e), touchesPlanted: count(attribute(repo, e.id).rows, (r) => plantedRows.has(r)) })),
    never: never.map((a) => ({ status: a.status, rows: a.rows.length, cells: a.cells.length })),
    held: heldNow.map((a) => ({ status: a.status, rows: a.rows.length, cells: a.cells.length })),
    released: { status: released.status, rows: released.rows.length, stillHeld: still.status },
  };
}

// the naive erasers the proof must refuse: one deletes the rows and episodes from the newest snapshot and leaves the
// adapter cells; one cleans the newest state properly and leaves the whole history behind
function naive(kind, repo, entity, source) {
  const at = latest(repo), r = JSON.parse(JSON.stringify(repo)), s = r.blobs[at.version];
  if (kind === 'rows') {
    for (const e of Object.values(s.eps)) if (e.entity === entity) { for (const row of e.rows) delete s.rows[row.id]; delete s.eps[e.id]; }
    return r;
  }
  r.blobs[at.version] = derive(source.filter((e) => e.entity !== entity)).state;
  return r;
}

export async function runE1(seed, erased = ['cust-0001', 'cust-0005', 'cust-0010', 'cust-0012'], control = ['cust-0002', 'cust-0003', 'cust-0006', 'cust-0007'], entities = 14, waits = ['cust-0010', 'cust-0011', 'cust-0012', 'cust-0013']) {
  const world = makeWorld(seed, entities), facts = {}, deps = { check: check(facts), suspect: (ep) => ep.id.startsWith('held-') };
  const waiting = makeWorld(seed + 900, waits.length, 'held').episodes.slice(0, waits.length).map((e, k) => ({ ...e, entity: waits[k] }));
  const full = await build([...world.episodes, ...waiting], deps), source = world.episodes, probes = world.probes;
  const start = latest(full.repo).state;
  const people = [];
  for (const entity of erased) {
    const before = influence(start, source, entity, probes, behave), seen = traces(full.repo, entity).total;
    const gone = await erase(full.repo, entity, deps);
    const proof = gone.ok ? await verifyErasure(gone.repo, entity, source.filter((e) => e.entity !== entity), probes, behave) : { ok: false, checks: {} };
    people.push({
      entity, erased: gone.ok === true, proved: proof.ok === true, checks: proof.checks, tracesBefore: seen, tracesAfter: gone.ok ? traces(gone.repo, entity).total : -1,
      outputsBefore: before.outputs, removed: gone.ok ? gone.tombstone.removed : null, influenceAfter: gone.ok ? { rows: proof.influence.rows, cells: proof.influence.cells, outputs: proof.influence.outputs } : null,
      tombstone: gone.ok ? gone.tombstone.hash.slice(0, 12) : null,
    });
  }
  // the control: customers who were not erased still influence
  const stay = control.map((entity) => { const i = influence(start, source, entity, probes, behave); return { entity, same: i.same, outputs: i.outputs, rows: i.rows, cells: i.cells }; });
  // erased one after another in the same repository: each proof still holds at the end
  let seq = full.repo;
  const order = [];
  for (const entity of erased) { const g = await erase(seq, entity, deps); order.push(g.ok === true); seq = g.ok ? g.repo : seq; }
  const left = source.filter((e) => !erased.includes(e.entity));
  const together = [];
  for (const entity of erased) together.push((await verifyErasure(seq, entity, left, probes, behave)).ok === true);
  const refused = [];
  for (const kind of ['rows', 'history']) for (const entity of erased) {
    const v = await verifyErasure(naive(kind, full.repo, entity, source), entity, source.filter((e) => e.entity !== entity), probes, behave);
    refused.push({ kind, entity, rejected: v.ok === false, failed: Object.entries(v.checks).filter(([, ok]) => ok !== true).map(([k]) => k), left: { episodes: v.influence.episodes, rows: v.influence.rows, cells: v.influence.cells, outputs: v.influence.outputs } });
  }
  return { v: 'e1-run/1', seed, episodes: source.length, escrowed: full.held, people, stay, sequence: { erased: order, provedAtEnd: together, tombstones: seq.tombstones.length }, naive: refused };
}

export default { SEEDS, build, makeX, plant, runC1, runA1, runE1 };
