// attribution.mjs — change attribution and blast radius. For one learning episode it says exactly which memory rows and
// which adapter cells that episode moved, and which later episodes touched the same ground, so a revert can be targeted
// (take out this one thing, keep the rest) instead of total.
// It does not read what the episode SAYS it did. It reads the two checkpoints on either side of it in the ledger and
// compares them: what moved is what differs. The episode's own declared footprint is then set beside it (exact).
//
//   diff(a, b)               → { rows: [{ id, was, now }], cells: [{ t, i, was, now }] } between two states, sorted
//   footprint(ep)            → { rows: [ids], cells: [{ t, i, by }] } what an episode declares it will move
//   attribute(repo, epId)    → { ok, status, rows, cells, exact, overlaps }; status is adopted, held (in escrow, so it
//                              moved nothing yet), hibernated (refused, moved nothing) or unknown (never seen)
//   targeted(repo, epId)     → { ok, state }: the learned state now, with that one episode taken out and every other kept
// Pure and total: nothing here throws.
import { canon, plain } from '../vendor/organs/genome-spec.mjs';
import { check, latest, without } from './learned-checkpoint.mjs';

const isObj = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
const no = (why) => ({ ok: false, why });
const names = (o) => (isObj(o) ? Object.keys(o) : []);
const byIndex = (x, y) => Number(x) - Number(y);
const cellList = (cells) => names(cells).sort().flatMap((t) => names(cells[t]).sort(byIndex).map((i) => ({ t, i, at: cells[t][i] })));

/** diff(a, b) → what differs between two learned states: rows added, changed or gone; cells by tensor and index. */
export function diff(aIn, bIn) {
  const a = plain(aIn), b = plain(bIn), ra = isObj(a?.rows) ? a.rows : {}, rb = isObj(b?.rows) ? b.rows : {};
  const rows = [...new Set([...names(ra), ...names(rb)])].sort().filter((id) => canon(ra[id] ?? null) !== canon(rb[id] ?? null)).map((id) => ({ id, was: ra[id] ?? null, now: rb[id] ?? null }));
  const ca = isObj(a?.cells) ? a.cells : {}, cb = isObj(b?.cells) ? b.cells : {}, cells = [];
  for (const t of [...new Set([...names(ca), ...names(cb)])].sort()) {
    for (const i of [...new Set([...names(ca[t]), ...names(cb[t])])].sort(byIndex)) {
      const was = ca[t]?.[i] ?? 0, now = cb[t]?.[i] ?? 0;
      if (was !== now) cells.push({ t, i, was, now });
    }
  }
  return { rows, cells };
}

/** footprint(ep) → the rows and cells an episode declares: the rows by id, the cells with the amount each moves. */
export function footprint(epIn) {
  const c = check(epIn);
  if (!c.ok) return c;
  const cells = cellList(c.ep.delta).map(({ t, i, at }) => ({ t, i, by: at }));
  return { ok: true, rows: c.ep.rows.map((r) => r.id).sort(), cells };
}

/** attribute(repo, epId) → which rows and cells that episode moved, read off the checkpoints either side of it. */
function look(r, epId) {
  const at = latest(r);
  if (!at.ok) return at;
  const n = r.ledger.findIndex((e) => isObj(e) && e.verdict === 'adopted' && e.episode === epId);
  if (n === -1) {
    const status = r.ledger.some((e) => isObj(e) && e.episode === epId) ? 'hibernated' : 'unknown';
    const held = Object.values(r.escrow).some((list) => Array.isArray(list) && list.some((e) => isObj(e) && e.id === epId));
    return { ok: true, status: held ? 'held' : status, rows: [], cells: [], exact: true, overlaps: [] };
  }
  const entry = r.ledger[n], from = r.blobs[entry.parent], to = r.blobs[entry.version];
  if (!isObj(from) || !isObj(to) || !isObj(to.eps?.[epId])) return no('the checkpoints either side of it are missing');
  const d = diff(from, to), declared = footprint(to.eps[epId]);
  const rows = d.rows.map((x) => x.id), cells = d.cells.map((x) => ({ t: x.t, i: x.i, by: x.now - x.was }));
  const keys = new Set(to.eps[epId].rows.map((x) => x.key)), cellKeys = new Set(cells.map((x) => x.t + '/' + x.i));
  const overlaps = [];
  for (const later of r.ledger.slice(n + 1)) {
    if (!isObj(later) || later.verdict !== 'adopted') continue;
    const e = r.blobs[later.version]?.eps?.[later.episode];
    if (!isObj(e)) continue;
    const sameKeys = [...new Set(e.rows.filter((x) => keys.has(x.key)).map((x) => x.key))].sort();
    const sameCells = cellList(e.delta).filter(({ t, i }) => cellKeys.has(t + '/' + i)).map(({ t, i }) => ({ t, i }));
    if (sameKeys.length > 0 || sameCells.length > 0) overlaps.push({ ep: e.id, keys: sameKeys, cells: sameCells });
  }
  return { ok: true, status: 'adopted', rows, cells, exact: canon({ rows: declared.rows, cells: declared.cells }) === canon({ rows, cells }), overlaps };
}

export const attribute = (repo, epId) => { try { return look(repo, epId); } catch { return no('this is not data attribution can read'); } };

/** targeted(repo, epId) → the learned state now with that one episode taken out and everything else kept. */
export function targeted(repoIn, epId) {
  const at = latest(repoIn);
  return at.ok ? without(at.state, { id: epId }) : at;
}

export default { diff, footprint, attribute, targeted };
