// claims.mjs — this build's claims, each a verdict worked out from a recorded run and nothing else. A claim with no run
// behind it is PENDING (pass: null): never passed, never failed, by default. The bars here are the bars in CLAIMS.md,
// written and sealed BEFORE the runs; no bar is moved after a run, and a claim that fails stays on the page, failed.
//
//   CLAIMS                the claims, each with its bar in words and the test that rules on its part of a run
//   verdicts(run)         → [{ id, name, bar, pass, result }]; run = { c1, a1, e1 }, each the record src/run.mjs makes
//   receipts(run)         → the page's receipts: [{ was, now, label }], one for each claim whose run is on file
// Pure and total: garbage in gives pending or failed, never a throw.
const get = (o, k) => { try { return o === null || o === undefined ? undefined : o[k]; } catch { return undefined; } };
const list = (x) => (Array.isArray(x) ? x : []);
const all = (xs, f) => xs.every((x) => f(x) === true);
const ZERO = (x) => get(x, 'rows') === 0 && get(x, 'cells') === 0;

export const TRIALS = 30, HELD = 40, MOVES = 3, PLANTED = 30, UNRELATED = 60, NEVER = 20, ERASED = 4, CONTROL = 4, NAIVE = 8;

const c1 = (run) => {
  const t = list(get(run, 'trials')), n = t.length;
  const exact = t.filter((x) => get(x, 'held') === HELD && get(x, 'restored') === HELD && get(x, 'stateSame') === true && get(x, 'verified') === true).length;
  const moved = t.map((x) => get(x, 'differAfterX')).filter((d) => Number.isInteger(d));
  const power = t.filter((x) => get(x, 'differAfterX') >= MOVES).length;
  const pass = n === TRIALS && exact === n && power === n;
  return { pass, result: `${exact} of ${n} trials restored the exact state and all ${HELD} held answers; after X the answers differed on ${moved.length > 0 ? Math.min(...moved) : 0} to ${moved.length > 0 ? Math.max(...moved) : 0} of ${HELD}` };
};
const a1 = (run) => {
  const p = list(get(run, 'planted')), u = list(get(run, 'unrelated')), nv = list(get(run, 'never')), h = list(get(run, 'held')), rel = get(run, 'released');
  const own = (x) => get(x, 'status') === 'adopted' && get(x, 'rowsMatch') === true && get(x, 'cellsMatch') === true && get(x, 'exact') === true && get(x, 'targeted') === true;
  const planted = p.filter(own).length, quiet = u.filter((x) => own(x) && get(x, 'touchesPlanted') === 0).length;
  const none = nv.filter((x) => get(x, 'status') === 'unknown' && ZERO(x)).length, waiting = h.filter((x) => get(x, 'status') === 'held' && ZERO(x)).length;
  const freed = get(rel, 'status') === 'adopted' && get(rel, 'rows') > 0 && get(rel, 'stillHeld') === 'held';
  const pass = p.length === PLANTED && planted === PLANTED && u.length === UNRELATED && quiet === UNRELATED && nv.length === NEVER && none === NEVER && h.length === 2 && waiting === 2 && freed && get(run, 'verified') === true;
  return { pass, result: `${planted} of ${p.length} planted items named exactly; ${quiet} of ${u.length} unrelated items touch no planted row; ${none} of ${nv.length} never-seen items and ${waiting} of ${h.length} held items name nothing` };
};
const e1 = (run) => {
  const p = list(get(run, 'people')), s = list(get(run, 'stay')), q = get(run, 'sequence'), nv = list(get(run, 'naive'));
  const gone = p.filter((x) => get(x, 'erased') === true && get(x, 'proved') === true && get(x, 'tracesAfter') === 0 && get(x, 'tracesBefore') > 0 && get(x, 'outputsBefore') >= 1
    && get(get(x, 'influenceAfter'), 'rows') === 0 && get(get(x, 'influenceAfter'), 'cells') === 0 && get(get(x, 'influenceAfter'), 'outputs') === 0).length;
  const stay = s.filter((x) => get(x, 'same') === false && get(x, 'outputs') >= 1).length, refused = nv.filter((x) => get(x, 'rejected') === true).length;
  const chain = list(get(q, 'erased')).length === ERASED && all(list(get(q, 'erased')), (x) => x) && all(list(get(q, 'provedAtEnd')), (x) => x) && list(get(q, 'provedAtEnd')).length === ERASED && get(q, 'tombstones') === ERASED;
  const pass = p.length === ERASED && gone === ERASED && s.length === CONTROL && stay === CONTROL && nv.length === NAIVE && refused === NAIVE && chain;
  return { pass, result: `${gone} of ${p.length} erased customers influence nothing by re-derivation; ${stay} of ${s.length} customers not erased still influence; ${refused} of ${nv.length} naive erasures refused` };
};

export const CLAIMS = [
  { id: 'C1', part: 'c1', name: 'Revert restores the exact prior behaviour', test: c1,
    bar: `in each of ${TRIALS} trials the agent learns X and two more things; reverting to just before X gives back the identical state and the identical answer on all ${HELD} held queries. Control: after X, at least ${MOVES} of the ${HELD} answers differ, in every trial` },
  { id: 'A1', part: 'a1', name: 'Attribution pinpoints what an item changed', test: a1,
    bar: `for each of ${PLANTED} planted items, attribution names exactly the memory rows and adapter cells it moved, with the amount each moved, and taking it out alone moves only those. Control: ${UNRELATED} unrelated items touch no planted row and show only their own; ${NEVER} items never ingested and 2 held in escrow name nothing; one released from escrow is named` },
  { id: 'E1', part: 'e1', name: 'An erased customer influences nothing', test: e1, waits: 'sealed and pushed; the run waits for Simon\'s seal',
    bar: `for each of ${ERASED} customers erased (two with items waiting in escrow): no trace of the name is left anywhere, the tombstone verifies, and the learned state is exactly the state re-derived with that customer left out, so no row, cell or output depends on them. Control: ${CONTROL} customers not erased still influence outputs; ${NAIVE} naive erasures are refused by the same proof` },
];

export function verdicts(run) {
  return CLAIMS.map((c) => {
    const part = get(run, c.part);
    if (part === null || typeof part !== 'object') return { id: c.id, name: c.name, bar: c.bar, pass: null, result: c.waits ?? 'the run has not been made' };
    let r;
    try { r = c.test(part); } catch { r = { pass: false, result: 'the record cannot be read' }; }
    return { id: c.id, name: c.name, bar: c.bar, pass: r.pass === true, result: r.result };
  });
}

export function receipts(run) {
  const out = [], c = get(run, 'c1'), a = get(run, 'a1'), e = get(run, 'e1');
  if (c !== null && typeof c === 'object') {
    const t = list(get(c, 'trials')), moved = t.map((x) => get(x, 'differAfterX')).filter((d) => Number.isInteger(d)), back = t.filter((x) => get(x, 'restored') === HELD).length;
    out.push({ was: `${moved.length > 0 ? Math.min(...moved) : 0}+ of ${HELD}`, now: `${back} of ${t.length}`, label: `held answers changed by learning X, then trials where the revert gave every one back` });
  }
  if (a !== null && typeof a === 'object') {
    const p = list(get(a, 'planted'));
    out.push({ was: `${p.length} planted`, now: `${p.filter((x) => get(x, 'rowsMatch') === true && get(x, 'cellsMatch') === true).length} pinpointed`, label: 'planted items, then those whose rows and adapter cells attribution named exactly' });
  }
  if (e !== null && typeof e === 'object') {
    const p = list(get(e, 'people'));
    out.push({ was: `${p.reduce((n, x) => n + (get(x, 'outputsBefore') > 0 ? get(x, 'outputsBefore') : 0), 0)} outputs`, now: `${p.reduce((n, x) => n + (get(get(x, 'influenceAfter'), 'outputs') > 0 ? get(get(x, 'influenceAfter'), 'outputs') : 0), 0)} outputs`, label: 'probe outputs the erased customers influenced, before and after the erasure' });
  }
  return out;
}

export default { TRIALS, HELD, MOVES, PLANTED, UNRELATED, NEVER, ERASED, CONTROL, NAIVE, CLAIMS, verdicts, receipts };
