// shared by the tests: small episodes, a small repository, and a deep copy that shows nothing was changed in place
import { checkpoint, newRepo } from '../src/learned-checkpoint.mjs';

export const ep = (id, entity, rows = [], delta = {}) => ({ id, entity, rows: rows.map(([n, key, value, verified], i) => ({ id: `${id}.${n ?? 'r' + i}`, key, value, verified: verified !== false })), delta });
export const clone = (x) => JSON.parse(JSON.stringify(x));
export const yes = { check: () => true };
export async function repoOf(label, episodes, deps = yes) {
  let repo = (await newRepo(label)).repo;
  for (const e of episodes) { const g = await checkpoint(repo, e, deps); if (!g.ok) throw new Error(g.why); repo = g.repo; }
  return repo;
}
// three small episodes from two entities: they touch the same adapter cell and the same memory key
export const trio = () => [
  ep('e1', 'cust-1', [['a', 'k1', 2, true], ['b', 'k2', 1, false]], { W: { 3: 5, 4: 2 } }),
  ep('e2', 'cust-2', [['a', 'k1', 3, true]], { W: { 3: -5, 9: 1 } }),
  ep('e3', 'cust-1', [['a', 'k3', 0, true]], { W: { 3: 4 }, V: { 0: 7 } }),
];

// a run that meets every bar, and nothing more: the shape src/run.mjs makes, made by hand (the seed's good case, and
// what the claims tests break one field at a time)
const own = () => ({ status: 'adopted', rowsMatch: true, cellsMatch: true, exact: true, targeted: true });
export const sampleC1 = () => ({ v: 'c1-run/1', trials: Array.from({ length: 30 }, (_, i) => ({ trial: i, held: 40, restored: 40, stateSame: true, verified: true, differAfterX: 20 + (i % 5) })) });
export const sampleA1 = () => ({
  verified: true, planted: Array.from({ length: 30 }, () => own()), unrelated: Array.from({ length: 60 }, () => ({ ...own(), touchesPlanted: 0 })),
  never: Array.from({ length: 20 }, () => ({ status: 'unknown', rows: 0, cells: 0 })), held: [{ status: 'held', rows: 0, cells: 0 }, { status: 'held', rows: 0, cells: 0 }],
  released: { status: 'adopted', rows: 2, stillHeld: 'held' },
});
export const sampleE1 = () => ({
  people: Array.from({ length: 4 }, () => ({ erased: true, proved: true, tracesBefore: 9, tracesAfter: 0, outputsBefore: 2, influenceAfter: { rows: 0, cells: 0, outputs: 0 } })),
  stay: Array.from({ length: 4 }, () => ({ same: false, outputs: 1 })),
  sequence: { erased: [true, true, true, true], provedAtEnd: [true, true, true, true], tombstones: 4 },
  naive: Array.from({ length: 8 }, () => ({ rejected: true })),
});
export const sampleRun = () => ({ c1: sampleC1(), a1: sampleA1(), e1: sampleE1() });
