// synth.mjs — the made-up world the claims run on. Nothing here is a customer's: an agent with four possible answers,
// a frozen base model, a LoRA-style adapter (one sparse delta, W) and a memory of verified rows; and the made-up
// customers it learns from. Every number comes from a seed, in whole numbers only, so a run is the same everywhere.
//
//   behave(state, q)         → the agent's answer (0 to 3) to a query { key, feats }: the frozen base's liking for each
//                              answer, plus the adapter's cell for each feature, plus MEM for each VERIFIED row on that key
//   truth(key)               → the fact the outside checker knows; check(facts) → the row checker (verified-only memory)
//   makeWorld(seed, n, prefix) → { entities, episodes, probes }: n customers, each with 2 to 4 episodes, in learning order
//   heldSet(seed, n)         → n queries the agent is judged on
// Pure and total: the same seed, the same world, whatever the machine.
import { visible } from './learned-checkpoint.mjs';

export const L = 4;
export const F = 24;
export const MEM = 100;
const pad = (n, w) => String(n).padStart(w, '0');
const isObj = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);

function fnv(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
  return h;
}
/** rng(seed) → next(n): a whole number from 0 up to n, the same every time. */
export function rng(seed) {
  let a = seed >>> 0;
  return (n) => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return Math.floor(((t ^ (t >>> 14)) >>> 0) / 4294967296 * n);
  };
}

export const liking = (key, l) => fnv(`base|${key}|${l}`) % 10;
export function baseAnswer(key) {
  let best = 0;
  for (let l = 1; l < L; l++) if (liking(key, l) > liking(key, best)) best = l;
  return best;
}
/** truth(key): a private key (p-…) is a fact the base had wrong, the rest are fixed by the key alone. */
export const truth = (key) => (String(key).startsWith('p-') ? (baseAnswer(key) + 1) % L : fnv('truth|' + key) % L);
/** check(facts) → the outside checker: a row is verified when it says what is true, or what the facts say is now true. */
export const check = (facts) => (row) => {
  try { return isObj(row) && (row.value === truth(row.key) || (isObj(facts) && facts[row.key] === row.value)); } catch { return false; }
};

export function behave(state, q) {
  try { return answer(state, q); } catch { return 0; }
}
function answer(state, q) {
  const key = isObj(q) ? String(q.key) : '', feats = isObj(q) && Array.isArray(q.feats) ? q.feats : [];
  const w = isObj(state) && isObj(state.cells) && isObj(state.cells.W) ? state.cells.W : {};
  const rows = visible(state).filter((r) => r.key === key);
  let best = 0, top = -Infinity;
  for (let l = 0; l < L; l++) {
    let s = liking(key, l) + MEM * rows.filter((r) => r.value === l).length;
    for (const f of feats) s += w[l * F + f] ?? 0;
    if (s > top) { top = s; best = l; }
  }
  return best;
}

const sample = (next, n, of) => { const out = []; while (out.length < n) { const x = next(of); if (!out.includes(x)) out.push(x); } return out; };

export function makeWorld(seed, entities, prefix = 'ep') {
  const next = rng(seed), lines = [], probes = [];
  for (let i = 0; i < entities; i++) {
    const entity = 'cust-' + pad(i, 4), n = 2 + next(3), feats = sample(next, 3, F), label = (baseAnswer('n-' + i) + 1) % L;
    probes.push({ key: 'p-' + i, feats: [] }, { key: 'n-' + i, feats });
    for (let j = 0; j < n; j++) {
      const rows = [], cells = {};
      if (j === 0) {
        rows.push({ key: 'p-' + i, value: truth('p-' + i), verified: true });
        for (const f of feats) cells[label * F + f] = 8;
      }
      for (let k = 0, m = 1 + next(3); k < m; k++) {
        const key = 'k' + pad(next(40), 2), right = next(4) > 0, value = right ? truth(key) : (truth(key) + 1) % L;
        rows.push({ key, value, verified: right });
      }
      for (let k = 0, m = 1 + next(2); k < m; k++) { const at = next(L * F), by = (1 + next(6)) * (next(2) === 0 ? -1 : 1); cells[at] = (cells[at] ?? 0) + by; }
      lines.push({ j, entity, rows, cells });
    }
  }
  const order = lines.map((l, at) => ({ l, at })).sort((a, b) => a.l.j - b.l.j || a.at - b.at).map((x) => x.l);
  const episodes = order.map((l, at) => {
    const id = prefix + '-' + pad(at + 1, 4);
    return {
      id, entity: l.entity, rows: l.rows.map((r, k) => ({ id: `${id}.r${k}`, key: r.key, value: r.value, verified: r.verified })),
      delta: { W: Object.fromEntries(Object.entries(l.cells).filter(([, v]) => v !== 0)) },
    };
  }).map((e) => (Object.keys(e.delta.W).length === 0 ? { ...e, delta: {} } : e));
  for (let k = 0; k < 20; k++) probes.push({ key: 'k' + pad(next(40), 2), feats: sample(next, next(3), F) });
  return { entities: Array.from({ length: entities }, (_, i) => 'cust-' + pad(i, 4)), episodes, probes };
}

export function heldSet(seed, n) {
  const next = rng(seed), out = [];
  for (let i = 0; i < n; i++) out.push(i % 2 === 0 ? { key: 'k' + pad(next(40), 2), feats: sample(next, next(3), F) } : { key: 'q-' + i, feats: sample(next, 2 + next(2), F) });
  return out;
}

export default { L, F, MEM, rng, liking, baseAnswer, truth, check, behave, makeWorld, heldSet };
