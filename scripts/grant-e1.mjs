// grant-e1.mjs — FOR SIMON ONLY. E1 (erasure) is sealed and pushed and waits for his seal. This writes data/e1-grant.json:
// his own words, for this exact seal's hash. Kar does not run it and does not write the words for him; scripts/run.mjs e1
// refuses to run without the file, and refuses a file written for another seal.
//   node scripts/grant-e1.mjs "<your own words>"
import { writeFileSync } from 'node:fs';
import { broken, sealHash } from './seal.mjs';

const words = process.argv.slice(2).join(' ').trim();
if (!words) { console.error('usage: node scripts/grant-e1.mjs "<your own words>"'); process.exit(1); }
const changed = broken();
if (changed === null || changed.length) { console.error('the seal does not hold, so there is nothing to grant'); process.exit(1); }
writeFileSync('data/e1-grant.json', JSON.stringify({ words, seal: sealHash(), at: new Date().toISOString() }, null, 1) + '\n');
console.log('data/e1-grant.json written for seal ' + sealHash().slice(0, 12) + '. Now: node scripts/run.mjs e1, then commit data/run-e1.json and add "e1" to data/published.json parts.');
