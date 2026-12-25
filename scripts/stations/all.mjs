// Looks over all 175 stations for faults that a few pictures do not show: node scripts/stations/all.mjs [check ...]
// The checks: flicker, simple, loose, trains, signs, walking, houses, stairs. Without a name all of them run, about 70 seconds in three processes.
// LINES=30 prints more of each list, GAME=<folder> looks at another copy of the game. What is harmless stands in the README beside this file.

import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), GAME = path.resolve(process.env.GAME ?? path.join(HERE, '../..')), LINES = +(process.env.LINES ?? 14), PARTS = 3;

async function run(file, env = {}) {
  const parts = await Promise.all(Array.from({ length: PARTS }, (_, k) => new Promise((done, no) => {
    const child = spawn(process.execPath, [path.join(HERE, file), GAME, k, PARTS], { env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'inherit'] });
    let text = '';
    child.stdout.setEncoding('utf8').on('data', (d) => { text += d; });
    child.on('error', no);
    child.on('close', () => done(text));
  })));
  return parts.join('\n').split('\n').filter((l) => l.startsWith('{')).map((l) => JSON.parse(l));
}

// Puts what was found into groups. The largest group first, `size` says how large one thing is.
function groups(rows, list, key, size = () => 1) {
  const all = new Map();
  for (const r of rows) {
    for (const f of r[list] ?? []) {
      const k = key(f, r);
      if (k === null) continue;
      const g = all.get(k) ?? { key: k, size: 0, codes: new Set(), worst: f, code: r.code };
      if (size(f) > size(g.worst)) Object.assign(g, { worst: f, code: r.code });
      g.size += size(f);
      g.codes.add(r.code);
      all.set(k, g);
    }
  }
  return [...all.values()];
}

const some = (codes) => `${codes.size} stations: ${[...codes].slice(0, 9).join(' ')}${codes.size > 9 ? ' ...' : ''}`;

const flicker = async (env) => groups(await run('flicker.mjs', env), 'flicker', (f) => f.id, (f) => f.area)
  .filter((g) => g.size > 0.3).sort((a, b) => b.size - a.size).map((g) => `${g.key}, ${g.size.toFixed(1)} m2, ${some(g.codes)}, largest at ${g.code} [${g.worst.at}]`);

const CHECKS = {
  flicker: ['Faces in one plane that flicker', () => flicker()],
  simple: ['Faces in one plane that flicker in the simple city', () => flicker({ PLAIN: '1' })],
  loose: ['Parts that touch nothing', async () => groups(await run('floating.mjs'), 'loose', (f) => {
    if ((f.c === 'a8a297' && f.size[1] > 8) || (f.n > 40 && f.y < 1)) return null; // the houses over stairs into the ground, and halls that do not touch the platforms
    return f.n > 40 ? `large, ${f.c}` : `${f.size.map((n) => n.toFixed(1)).join(' x ')} m, ${f.c}`;
  }).sort((a, b) => b.codes.size - a.codes.size).map((g) => `${g.key}, ${g.size} pieces, ${some(g.codes)}, one at ${g.code} [${g.worst.u}, ${g.worst.y}, ${g.worst.v}]`)],
  trains: ['Parts that a train goes through', async () => (await run('clearance.mjs')).filter((r) => r.hits?.length).map((r) => `${r.code} ${r.name}: ${r.hits.map((h) => `${h.look} ${h.deep} m deep at [${h.at}]`).join(', ')}`)],
  signs: ['Signs with something in front of them', async () => groups(await run('covered.mjs'), 'covered', (f) => (f.hid < 0.5 ? null : `${f.size.join(' x ')} m behind ${f.by}`))
    .sort((a, b) => b.codes.size - a.codes.size).map((g) => `${g.key}, ${g.size} signs, ${some(g.codes)}, one at ${g.code} [${g.worst.at}]`)],
  walking: ['Things that people walk through', async () => groups(await run('ghost.mjs'), 'ghosts', (f) => f.who, (f) => f.n)
    .sort((a, b) => b.codes.size - a.codes.size).map((g) => `${g.key}, ${some(g.codes)}, most at ${g.code} [${g.worst.at}]`)],
  houses: ['Parts of stations inside a building of the map', async () => (await run('houses.mjs')).filter((r) => r.hits?.length).map((r) => `${r.code} ${r.name}: ${r.hits.map((h) => `${h.deep} m deep, u ${h.u}, y ${h.y}, v ${h.v}`).join('; ')}`)],
  stairs: ['Something across the head of the stairs to the street', async () => (await run('sides-at-stairs.mjs')).filter((r) => r.hits.length).map((r) => `${r.code} ${r.name}: ${r.hits.join(', ')}`)],
};

const wanted = process.argv.slice(2), unknown = wanted.filter((w) => !CHECKS[w]);
if (unknown.length) {
  console.error(`There is no check "${unknown.join('", "')}". The checks: ${Object.keys(CHECKS).join(', ')}.`);
  process.exit(1);
}
for (const name of wanted.length ? wanted : Object.keys(CHECKS)) {
  const [title, look] = CHECKS[name], from = performance.now(), found = await look();
  console.log(`\n${title} (${name}, ${((performance.now() - from) / 1000).toFixed(0)} s): ${found.length || 'nothing'}`);
  for (const line of found.slice(0, LINES)) console.log(`  ${line}`);
  if (found.length > LINES) console.log(`  ... and ${found.length - LINES} more`);
}
