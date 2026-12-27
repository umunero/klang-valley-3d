// Looks over all stations for faults that a few pictures do not show, and prints only what is new: see scripts/stations/README.md.
//
//   npm run check:stations                    all checks at all stations
//   npm run check:stations -- KG18A           only this station, or these
//   npm run check:stations -- stairs walking  only these checks, also together with stations
//   … --list       every new finding on its own line, to compare two states of the game
//   … --all        also what is known and harmless     --jobs=4   so many processes     --game=<folder>   another copy of the game
//
// Ends with 1 if there is something new, with 2 if a check could not run.

import { fork } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CHECKS } from './stations/checks.js';
import { knownOf } from './stations/known.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const words = process.argv.slice(2), options = Object.fromEntries(words.filter((w) => w.startsWith('--')).map((w) => w.slice(2).split('=')));
const plain = words.filter((w) => !w.startsWith('--')), asked = plain.filter((w) => CHECKS[w]), codes = plain.filter((w) => !CHECKS[w]);
const names = asked.length ? Object.keys(CHECKS).filter((n) => asked.includes(n)) : Object.keys(CHECKS);
const root = path.resolve(options.game ?? path.join(HERE, '..')), started = performance.now();
const stop = (text) => { console.error(text); process.exit(2); };
const wrong = Object.keys(options).filter((o) => !['all', 'list', 'jobs', 'game'].includes(o));
if (wrong.length) stop(`There is no --${wrong[0]}. There are --all, --list, --jobs=4 and --game=<folder>.`);

// The processes get one station after the other, until none is left.
const jobs = Math.max(1, +(options.jobs ?? Math.min(8, os.availableParallelism())));
const results = [], times = {};
let queue = null, list = null;
await Promise.all(Array.from({ length: codes.length ? Math.min(jobs, codes.length) : jobs }, () => new Promise((done) => {
  const child = fork(path.join(HERE, 'stations/worker.js'), [root, ...names], { execArgv: ['--max-old-space-size=2000'] });
  let busy = false;
  const next = () => {
    const s = queue.shift();
    busy = !!s;
    if (s) child.send({ id: s.id }); else child.disconnect();
  };
  child.on('message', (message) => {
    if (message.ready) {
      list ??= message.ready;
      const unknown = codes.filter((c) => !list.some((s) => s.codes.includes(c)));
      if (unknown.length) stop(`There is no check and no station "${unknown.join('", "')}". The checks: ${Object.keys(CHECKS).join(', ')}.`);
      queue ??= list.filter((s) => !codes.length || s.codes.some((c) => codes.includes(c)));
    } else {
      results.push(message);
      for (const [k, ms] of Object.entries(message.times)) times[k] = (times[k] ?? 0) + ms;
    }
    next();
  });
  child.on('exit', (code) => {
    if (code || busy) stop(`A check stopped before it was done (${code}).`);
    done();
  });
})));

results.sort((a, b) => a.id - b.id);
const errors = results.flatMap((r) => r.errors), known = knownOf(JSON.parse(fs.readFileSync(path.join(HERE, 'stations/known.json'), 'utf8')));
const found = results.flatMap((r) => r.found).map((f) => ({ ...f, why: known.why(f) }));
const where = (f) => `${f.code} ${f.name} [${f.at.join(', ')}] ${f.size} ${CHECKS[f.check].unit}`;

let news = 0, harmless = 0;
for (const name of names) {
  const mine = found.filter((f) => f.check === name), fresh = mine.filter((f) => !f.why);
  news += fresh.length;
  harmless += mine.length - fresh.length;
  console.log(`\n${CHECKS[name].title} (${name}): ${fresh.length ? `${fresh.length} new` : 'nothing new'}${mine.length > fresh.length ? `, ${mine.length - fresh.length} known` : ''}`);
  if ('list' in options) {
    for (const f of fresh) console.log(`  ${f.what}: ${where(f)}`);
    continue;
  }
  // The same thing at many stations stands together, the largest first.
  const groups = Map.groupBy('all' in options ? mine : fresh, (f) => `${f.why ? 'known: ' : ''}${f.what}`);
  for (const [what, all] of groups) {
    console.log(`  ${what}${all[0].why ? ` (${all[0].why})` : ''}`);
    all.sort((a, b) => b.size - a.size);
    for (const f of all.slice(0, codes.length ? 100 : 6)) console.log(`    ${where(f)}`);
    if (all.length > (codes.length ? 100 : 6)) console.log(`    … and ${all.length - 6} more, at ${[...new Set(all.map((f) => f.code))].join(' ')}`);
  }
}
if (!codes.length) for (const entry of known.unused(names)) console.log(`\nNot found any more, take it out of known.json: ${entry.check} ${entry.what ?? ''} ${[entry.station ?? []].flat().join(' ')}`);
if (errors.length) console.log(`\n${errors.join('\n')}`);
const seconds = (ms) => `${(ms / 1000).toFixed(0)} s`;
console.log(`\n${results.length} station${results.length === 1 ? '' : 's'}, ${news} new, ${harmless} known, ${seconds(performance.now() - started)} with ${jobs} processes`);
console.log(`Time of all processes together: ${Object.entries(times).map(([k, ms]) => `${k} ${seconds(ms)}`).join(', ')}`);
process.exitCode = errors.length ? 2 : news ? 1 : 0;
