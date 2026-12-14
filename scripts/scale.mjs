// scale.mjs — how the ledger grows with the number of learning steps, measured on the made-up world, and how long a revert and an
// attribution take. Writes data/scale.json. The sizes are exact and re-derivable (each repository is made from a seed); the
// times are a single run on a shared machine and are labelled indicative on the page. It runs no erasure and is not a claim.
//   node scripts/scale.mjs
import { writeFileSync } from 'node:fs';
import { attribute } from '../src/attribution.mjs';
import { revertBefore, latest } from '../src/learned-checkpoint.mjs';
import { build } from '../src/run.mjs';
import { canon } from '../vendor/organs/genome-spec.mjs';
import { check, makeWorld } from '../src/synth.mjs';

const rows = [];
for (const customers of [8, 17, 34, 68]) {
  const world = makeWorld(31, customers), facts = {};
  const built = await build(world.episodes, { check: check(facts) });
  const mid = world.episodes[Math.floor(world.episodes.length / 2)].id;
  const t0 = performance.now(), back = await revertBefore(built.repo, mid), t1 = performance.now();
  attribute(built.repo, mid);
  const t2 = performance.now();
  rows.push({
    episodes: world.episodes.length, snapshots: Object.keys(built.repo.blobs).length, bytes: canon(built.repo).length,
    revertMs: Math.round(t1 - t0), attributeMs: Math.round(t2 - t1), revertedTo: latest(back.repo).version.slice(0, 12),
  });
  console.log(rows[rows.length - 1]);
}
writeFileSync('data/scale.json', JSON.stringify({ v: 'git-revert-for-ai-scale/1', note: 'sizes are exact for the seeded made-up world; times are one run on a shared machine, indicative only', seed: 31, rows }, null, 1) + '\n');
