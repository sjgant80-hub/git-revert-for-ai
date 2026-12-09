// run.mjs — make one sealed run and write data/run-<part>.json.
//   node scripts/run.mjs c1|a1   only when the seal holds and the commit that holds it is on GitHub
//   node scripts/run.mjs e1      also only with data/e1-grant.json: Simon's own words, for this exact seal
//   node scripts/run.mjs <part> --check   CI: make it again and compare with the committed file, byte for byte
// The seeds are fixed in src/run.mjs (SEEDS), a sealed file, before any run: nobody picks them after seeing a result.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { SEEDS, runA1, runC1, runE1 } from '../src/run.mjs';
import { broken, sealHash } from './seal.mjs';

const PARTS = { c1: () => runC1(SEEDS.c1, 30), a1: () => runA1(SEEDS.a1, 30), e1: () => runE1(SEEDS.e1) };
const part = process.argv[2], check = process.argv.includes('--check'), OUT = `data/run-${part}.json`;
const stop = (why) => { console.error(`not run: ${why}`); process.exit(1); };
if (!PARTS[part]) stop('usage: node scripts/run.mjs c1|a1|e1 [--check]');
const changed = broken();
if (changed === null) stop('there is no seal yet');
if (changed.length) stop(`changed after the seal: ${changed.join(', ')}`);
const seal = sealHash();
if (part === 'e1' && !check) {
  // ⚑ E1 is sealed and pushed, and waits for Simon: his own words, written for this seal, or nothing runs
  const grant = existsSync('data/e1-grant.json') ? JSON.parse(readFileSync('data/e1-grant.json', 'utf8')) : null;
  if (!grant || typeof grant.words !== 'string' || grant.words.trim().length === 0 || grant.seal !== seal) stop('E1 waits for Simon\'s seal: data/e1-grant.json must hold his own words and this seal\'s hash');
}
let sealCommit = null;
if (check) { sealCommit = JSON.parse(readFileSync(OUT, 'utf8')).sealCommit; } else {
  const git = (...a) => execFileSync('git', a, { encoding: 'utf8' }).trim();
  sealCommit = git('log', '-1', '--format=%H', '--', 'SEAL.json');
  if (!sealCommit) stop('the seal is not committed');
  git('fetch', '--quiet', 'origin');
  try { git('merge-base', '--is-ancestor', sealCommit, 'origin/main'); } catch { stop(`the seal commit ${sealCommit.slice(0, 7)} is not on GitHub yet: push it first`); }
}
const run = { ...(await PARTS[part]()), seal, sealCommit };
const text = JSON.stringify(run, null, 1) + '\n';
if (check) {
  const same = existsSync(OUT) && readFileSync(OUT, 'utf8') === text;
  console.log(same ? `${part}'s run made again: byte for byte the committed ${OUT}` : `${part}'s run made again DIFFERS from ${OUT}`);
  process.exit(same ? 0 : 1);
}
writeFileSync(OUT, text);
console.log(`${OUT} written · seal ${seal.slice(0, 12)} · sealed at commit ${sealCommit.slice(0, 7)}`);
