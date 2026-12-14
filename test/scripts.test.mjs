import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, cpSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const run = (cwd, ...args) => spawnSync(process.execPath, args, { encoding: 'utf8', cwd });
const sha = (f) => createHash('sha256').update(readFileSync(f)).digest('hex');

test('E1 does not run without his own words for this exact seal', () => {
  // a copy with no grant and no recorded E1 run: the run script refuses before it does anything
  const dir = mkdtempSync(join(tmpdir(), 'grr-'));
  try {
    for (const f of ['scripts', 'src', 'vendor/organs', 'SEAL.json', 'CLAIMS.md']) cpSync(f, join(dir, f), { recursive: true });
    cpSync('data/accepted.json', join(dir, 'data/accepted.json'));
    const r = run(dir, 'scripts/run.mjs', 'e1');
    assert.equal(r.status, 1);
    assert.match(r.stderr, /not run: E1 waits for Simon's seal/);
    assert.equal(existsSync(join(dir, 'data/run-e1.json')), false);
    // a grant written for another seal is no grant
    cpSync('data/e1-grant.json', join(dir, 'data/e1-grant.json'));
    const g = JSON.parse(readFileSync(join(dir, 'data/e1-grant.json'), 'utf8'));
    cpSync(join(dir, 'data/e1-grant.json'), join(dir, 'data/e1-grant.bak'));
    g.seal = 'f'.repeat(64);
    await_write(join(dir, 'data/e1-grant.json'), JSON.stringify(g));
    assert.match(run(dir, 'scripts/run.mjs', 'e1').stderr, /E1 waits for Simon's seal/);
    g.seal = JSON.parse(readFileSync('data/e1-grant.json', 'utf8')).seal; g.words = '   ';
    await_write(join(dir, 'data/e1-grant.json'), JSON.stringify(g));
    assert.match(run(dir, 'scripts/run.mjs', 'e1').stderr, /E1 waits for Simon's seal/, 'empty words are no grant');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

import { writeFileSync } from 'node:fs';
const await_write = (f, s) => writeFileSync(f, s);

test('the grant on file is his words for this exact seal, and the recorded E1 run carries that seal', () => {
  const grant = JSON.parse(readFileSync('data/e1-grant.json', 'utf8')), seal = sha('SEAL.json');
  assert.equal(grant.seal, seal);
  assert.equal(typeof grant.words, 'string');
  assert.ok(grant.words.trim().length > 0);
  assert.match(grant.provenance, /relayed verbatim by the master session/, 'where the words came from is written down');
  const e1 = JSON.parse(readFileSync('data/run-e1.json', 'utf8'));
  assert.equal(e1.seal, seal);
  assert.equal(e1.seed, 1209300);
});

test('a run that is not one of the three is refused, and the seal check holds', () => {
  const r = run('.', 'scripts/run.mjs', 'x9');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /usage: node scripts\/run.mjs c1\|a1\|e1/);
  assert.equal(run('.', 'scripts/seal.mjs', '--check').status, 0);
});
