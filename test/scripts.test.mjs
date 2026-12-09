import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';

const run = (...args) => spawnSync(process.execPath, args, { encoding: 'utf8' });

test('E1 does not run without Simon\'s own words for this seal', () => {
  const r = run('scripts/run.mjs', 'e1');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /not run: (there is no seal yet|E1 waits for Simon's seal)/);
  assert.equal(existsSync('data/e1-grant.json') ? 'a grant is on file' : 'no grant', 'no grant', 'the grant is Simon\'s to write, not this build\'s');
  assert.equal(existsSync('data/run-e1.json'), false, 'E1 has not been run');
});

test('a run that is not one of the three is refused, and the seal check holds', () => {
  const r = run('scripts/run.mjs', 'x9');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /usage: node scripts\/run.mjs c1\|a1\|e1/);
  assert.equal(run('scripts/seal.mjs', '--check').status, 0);
});
