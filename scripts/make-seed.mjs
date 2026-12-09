// make-seed.mjs — write seed.json: the genome's birth card for this build. Its good case is a run that meets every bar,
// its bad case is the same run with one trial that did not restore, and a thing that is not a run is out of its lane.
//   node scripts/make-seed.mjs
import { writeFileSync } from 'node:fs';
import { sampleRun } from '../test/helpers.mjs';

const good = sampleRun(), bad = sampleRun();
bad.c1.trials[7].restored = 39;
writeFileSync('seed.json', JSON.stringify({
  genome: '1', name: 'git-revert-for-ai', kind: 'repo',
  purpose: 'Version control, instant rollback and provable erasure for an agent that keeps learning: revert to before it learned something, name what an item changed, erase a customer and prove they influence nothing. Claims sealed before each run; failures stay in red.',
  lane: { id: 'git-revert-for-ai-claims', accepts: 'a recorded run: the c1, a1 and e1 records that src/run.mjs makes', refuses: 'anything that is not a run' },
  interface: { in: JSON.stringify(good), out: 'verified when every claim passes on the run; unverified when any fails; refused when what is given is not a run' },
  judge: { what: 'a run is verified only when every pre-registered claim passes on it', run: 'node genome/judge.mjs', cases: { good, bad } },
  boundary: { run: 'node genome/lane.mjs', inLane: good, outOfLane: { topping: 'cheese' }, escalate: 'kar' },
  health: { run: 'node genome/health.mjs' }, tombstone: { apply: 'node genome/tombstone.mjs apply', restore: 'node genome/tombstone.mjs restore' },
  provenance: { repo: 'sjgant80-hub/git-revert-for-ai', by: 'Kar, for Simon Gant', born: '2026-12-09', grownFrom: 'sjgant80-hub/house-standard' },
}) + '\n');
console.log('seed.json written');
