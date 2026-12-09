// erasure.mjs — provable erasure across memory AND adapters. Given an entity (a churned customer, a bad-data source) it
// removes every trace from a learned repository and emits a proof: a hash-attested tombstone, and a re-derivation
// showing the entity now influences zero memory rows, zero adapter cells and zero outputs.
//
// How: the whole history is rebuilt without the entity. Every ledger entry, snapshot and escrowed episode of the entity
// is left out; every other episode is learned again through the same gate, so the new ledger is whole and its snapshots
// are the only ones there are. Nothing is edited in place, so nothing can be left behind in a place that was not looked
// at: a naive eraser that deletes the entity's rows and leaves its adapter cells fails the re-derivation below.
//
//   traces(repo, entity)        → { ok, ledger, blobs, escrow, tombstones, total }: how many times the entity's name is
//                                 still written anywhere in the repository (a longer name that contains it counts)
//   influence(state, source, entity, probes, behave)
//                               → { ok, episodes, rows, cells, outputs, same }: the state against the one re-derived
//                                 from the source episodes with the entity left out (the agent that never saw it)
//   erase(repo, entity, deps)   → { ok, repo, tombstone }: fails closed, the repository untouched, unless the result
//                                 verifies, holds no trace, and re-derives
//   verifyErasure(repo, entity, source, probes, behave) → { ok, checks }: anyone can run it, from the entity's name and
//                                 their own copy of what was learned; the tombstone holds only a hash of the name
// Pure and total (async only for hashing): nothing here throws.
import { canon, plain } from '../vendor/organs/genome-spec.mjs';
import { head } from '../vendor/organs/roll.mjs';
import { carry, checkpoint, derive, discard, latest, startRepo, stateHash, verifyRepo, who } from './learned-checkpoint.mjs';
import { diff } from './attribution.mjs';

export const TOMB = 'erasure-tombstone/1';
const isObj = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
const no = (why, more) => ({ ok: false, why, ...more });
const named = (x) => typeof x === 'string' && x.length > 0;
const count = (text, needle) => text.split(needle).length - 1;
const safe = (f) => async (...a) => { try { return await f(...a); } catch { return no('this is not data erasure can read'); } };
const call = (f, ...a) => { try { return typeof f === 'function' ? f(...a) : undefined; } catch { return undefined; } };

export function traces(r, entity) {
  try {
    if (!named(entity) || !isObj(r)) return no('a repository and the name of an entity are needed');
    const at = (part) => count(canon(part ?? null) ?? '', entity);
    const out = { ledger: at(r.ledger), blobs: at(r.blobs), escrow: at(r.escrow), tombstones: at(r.tombstones) };
    return { ok: true, ...out, total: out.ledger + out.blobs + out.escrow + out.tombstones };
  } catch { return no('this is not data erasure can read'); }
}

export function influence(stateIn, sourceIn, entity, probes, behave) {
  const s = plain(stateIn), src = plain(sourceIn), qs = plain(probes);
  if (!named(entity) || !isObj(s) || !isObj(s.eps) || !Array.isArray(src) || !Array.isArray(qs)) return no('a state, the source episodes, the entity and the probes are needed');
  const ghost = derive(src.filter((e) => isObj(e) && e.entity !== entity));
  if (!ghost.ok) return no('the source episodes do not derive: ' + ghost.why);
  const d = diff(s, ghost.state);
  const outputs = qs.filter((q) => canon(call(behave, s, q) ?? null) !== canon(call(behave, ghost.state, q) ?? null)).length;
  const episodes = Object.values(s.eps).filter((e) => isObj(e) && e.entity === entity).length;
  return { ok: true, episodes, rows: d.rows.length, cells: d.cells.length, outputs, same: canon(s) === canon(ghost.state) && outputs === 0 };
}

/** erase(repo, entity, deps) — deps is checkpoint's: { check(row), controls }, the gate every kept episode passes again. */
export const erase = safe(async (repo, entity, deps) => {
  if (!named(entity)) return no('name the entity to erase');
  const was = await verifyRepo(repo);
  if (!was.ok) return no('the repository does not verify, so nothing was erased: ' + was.why);
  const w = await who(entity), old = latest(repo), gone = discard(repo, entity);
  let next = { ...(await startRepo(repo.seal)).repo, escrow: gone.repo.escrow, tombstones: repo.tombstones }, dropped = 0;
  for (const e of repo.ledger.slice(1)) {
    if (e.who === w) { dropped += 1; continue; }
    const got = e.verdict === 'adopted' ? await checkpoint(next, repo.blobs[e.version].eps[e.episode], { check: deps?.check, controls: deps?.controls }) : await carry(next, e);
    if (!got.ok || (e.verdict === 'adopted' && got.adopted !== true)) return no('a kept episode did not pass the gate again, so nothing was erased');
    next = got.repo;
  }
  const now = latest(next), left = traces(next, entity);
  const body = {
    v: TOMB, entity: w, prev: repo.tombstones.length === 0 ? repo.seal : repo.tombstones[repo.tombstones.length - 1].hash,
    before: { head: head(repo.ledger), state: old.version, episodes: Object.keys(old.state.eps).length },
    after: { head: head(next.ledger), state: now.version, episodes: Object.keys(now.state.eps).length },
    removed: {
      episodes: Object.values(old.state.eps).filter((e) => e.entity === entity).length, entries: dropped, escrow: gone.discarded,
      snapshots: Object.keys(repo.blobs).length - Object.keys(next.blobs).length,
    },
  };
  const tombstone = { ...body, hash: await stateHash(body) };
  next = { ...next, tombstones: [...repo.tombstones, tombstone] };
  const after = await verifyRepo(next);
  if (left.total !== 0 || !after.ok) return no('a trace of the entity is still there, so nothing was erased', { traces: left.total });
  return { ok: true, repo: next, tombstone };
});

/** verifyErasure(repo, entity, source, probes, behave) → { ok, checks, influence }. source = the episodes the agent
 *  was meant to have learned from (the data owner's own record), so the proof does not rest on the repository's word. */
export const verifyErasure = safe(async (repo, entity, source, probes, behave) => {
  const w = await who(entity), at = latest(repo);
  if (!at.ok || !named(entity)) return no('a repository and the name of an entity are needed');
  const chain = [];
  let prev = repo.seal;
  for (const t of repo.tombstones) {
    const o = isObj(t) ? t : {}, { hash, ...body } = o;
    chain.push(o.v === TOMB && o.prev === prev && hash === (await stateHash(body)));
    prev = hash;
  }
  const inf = influence(at.state, source, entity, probes, behave);
  const checks = {
    repository: (await verifyRepo(repo)).ok === true,
    tombstone: chain.length > 0 && chain.every((x) => x === true) && repo.tombstones.some((t) => t.entity === w),
    traces: traces(repo, entity).total === 0,
    rederived: inf.ok === true && inf.same === true,
    influence: inf.ok === true && inf.episodes === 0 && inf.rows === 0 && inf.cells === 0 && inf.outputs === 0,
  };
  return { ok: Object.values(checks).every((x) => x === true), checks, influence: inf };
});

export default { TOMB, traces, influence, erase, verifyErasure };
