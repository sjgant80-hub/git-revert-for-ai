// desk.mjs — the data-rights desk on the page: for one customer of a made-up agent, where did their data go, what did it
// influence, and what happens to everything else when their rights change. It only reads and asks the kernels
// (attribution, erasure's read-only influence measure, the ledger's escrow); it decides nothing of its own and it never
// erases: the erasure claim (E1) is sealed and waits for its owner, so an erasure here is a PLAN, not an act.
//   openDesk(seed, n)          → the made-up agent, built from n customers' episodes through the ledger
//   people(desk)               → [{ entity, episodes }]
//   whereItWent(desk, entity)  → episodes, memory rows, the adapter cells they moved (a 4 by 24 grid), the outputs they
//                                influence, and the later items that touched the same ground
//   withdraw(desk, entity)     → consent withdrawn for the customer's most influential source: take that one item out, keep the rest
//   correct(desk, entity)      → a fact corrected: take the wrong item out, learn the right one
//   hold(desk, entity)         → a new source held in escrow (it changes nothing), then released (it does)
//   planErase(desk, entity)    → what an erasure would have to remove, counted, with nothing removed
// Pure and total (async only for hashing): garbage in gives null, never a throw.
import { checkpoint, latest, learn, release, visible, who } from '../src/learned-checkpoint.mjs';
import { attribute, diff, footprint, targeted } from '../src/attribution.mjs';
import { influence, traces } from '../src/erasure.mjs';
import { build } from '../src/run.mjs';
import { F, L, behave, check, makeWorld } from '../src/synth.mjs';
import { canon } from '../vendor/organs/genome-spec.mjs';

const answers = (state, probes) => probes.map((q) => behave(state, q));
const changed = (a, b) => a.filter((x, i) => x !== b[i]).length;
const mineOf = (desk, entity) => desk.world.episodes.filter((e) => e.entity === entity);

export async function openDesk(seed = 21, n = 8) {
  const world = makeWorld(seed, n), facts = {};
  const built = await build(world.episodes, { check: check(facts) });
  return { seed, world, facts, repo: built.repo, probes: world.probes, adopted: built.adopted };
}

export const people = (desk) => desk.world.entities.map((entity) => ({ entity, episodes: mineOf(desk, entity).length }));

export function whereItWent(desk, entity) {
  try {
    const mine = mineOf(desk, entity), at = latest(desk.repo);
    if (mine.length === 0 || !at.ok) return null;
    const moved = {}, later = new Set(), rows = mine.flatMap((e) => e.rows);
    for (const e of mine) {
      const a = attribute(desk.repo, e.id);
      for (const c of a.cells) moved[`${c.i}`] = (moved[`${c.i}`] ?? 0) + c.by;
      for (const o of a.overlaps) later.add(o.ep);
    }
    for (const e of mine) later.delete(e.id);
    const w = at.state.cells.W ?? {};
    const grid = Array.from({ length: L }, (_, l) => Array.from({ length: F }, (_, f) => ({ now: w[l * F + f] ?? 0, by: moved[`${l * F + f}`] ?? 0, touched: `${l * F + f}` in moved })));
    const inf = influence(at.state, desk.world.episodes, entity, desk.probes, behave);
    return {
      entity, episodes: mine.map((e) => e.id), rows: { total: rows.length, verified: rows.filter((r) => r.verified).length },
      cells: Object.keys(moved).length, outputs: inf.outputs, probes: desk.probes.length, laterItems: later.size, grid,
    };
  } catch { return null; }
}

export function withdraw(desk, entity) {
  try {
    const mine = mineOf(desk, entity), at = latest(desk.repo);
    if (mine.length === 0) return null;
    const base = answers(at.state, desk.probes);
    const tries = mine.map((ep) => { const t = targeted(desk.repo, ep.id); return { ep, t, outputs: changed(base, answers(t.state, desk.probes)) }; });
    const { ep, t, outputs } = tries.reduce((best, x) => (x.outputs > best.outputs ? x : best));
    const d = diff(at.state, t.state), fp = footprint(ep);
    return {
      episode: ep.id, sources: mine.length, rows: d.rows.length, cells: d.cells.length, outputs,
      exact: canon(d.rows.map((r) => r.id)) === canon(fp.rows) && canon(d.cells.map((c) => ({ t: c.t, i: c.i, by: c.was - c.now }))) === canon(fp.cells),
      kept: Object.keys(t.state.eps).length, was: Object.keys(at.state.eps).length,
    };
  } catch { return null; }
}

export function correct(desk, entity) {
  try {
    const keys = desk.probes.map((q) => q.key), at = latest(desk.repo);
    const facts = mineOf(desk, entity).flatMap((e) => e.rows.filter((r) => r.verified).map((r) => ({ ep: e, row: r })));
    const pick = facts.find((f) => keys.includes(f.row.key)) ?? facts[0];
    if (pick === undefined) return null;
    const { ep, row } = pick, value = (row.value + 1) % L, id = `${ep.id}-fix`;
    const fix = { id, entity, rows: [{ id: `${id}.r0`, key: row.key, value, verified: true }], delta: {} };
    const t = targeted(desk.repo, ep.id), l = learn(t.state, fix);
    return {
      episode: ep.id, key: row.key, from: row.value, to: value, outputs: changed(answers(at.state, desk.probes), answers(l.state, desk.probes)),
      passes: check({ ...desk.facts, [row.key]: value })(fix.rows[0]) === true, kept: Object.keys(l.state.eps).length,
    };
  } catch { return null; }
}

export async function hold(desk, entity) {
  try {
    const at = latest(desk.repo), seen = visible(at.state).map((r) => r.key);
    const probe = desk.probes.find((q) => q.key.startsWith('k') && !seen.includes(q.key)) ?? desk.probes.find((q) => q.key.startsWith('k'));
    const from = behave(at.state, probe), value = (from + 1) % L, id = 'hold-1';
    const item = { id, entity, rows: [{ id: `${id}.r0`, key: probe.key, value, verified: true }], delta: {} };
    const deps = { check: check({ ...desk.facts, [probe.key]: value }) };
    const held = await checkpoint(desk.repo, item, { ...deps, suspect: () => true });
    const freed = await release(held.repo, entity, deps);
    const base = answers(at.state, desk.probes);
    return {
      key: probe.key, from, to: value, held: held.held === true, whileHeld: changed(base, answers(latest(held.repo).state, desk.probes)),
      afterRelease: changed(base, answers(latest(freed.repo).state, desk.probes)), entries: freed.repo.ledger.slice(-2).map((e) => e.verdict),
    };
  } catch { return null; }
}

export async function planErase(desk, entity) {
  try {
    const mine = mineOf(desk, entity), at = latest(desk.repo);
    if (mine.length === 0 || !at.ok) return null;
    const w = await who(entity), inf = influence(at.state, desk.world.episodes, entity, desk.probes, behave);
    return {
      entity, episodes: mine.length, entries: desk.repo.ledger.filter((e) => e.who === w).length,
      snapshots: Object.values(desk.repo.blobs).filter((s) => Object.values(s.eps).some((e) => e.entity === entity)).length,
      traces: traces(desk.repo, entity).total, rows: inf.rows, cells: inf.cells, outputs: inf.outputs, run: false,
    };
  } catch { return null; }
}

export default { openDesk, people, whereItWent, withdraw, correct, hold, planErase };
