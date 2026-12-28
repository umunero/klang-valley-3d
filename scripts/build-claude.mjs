// Builds the version for claude.ai into dist-claude/. The page there gives all visitors only texts and
// pictures, so the map files become plain JSON. They are larger, but get compressed on the way.
// Publish everything in the folder, index.html as the page.

import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { build } from 'vite';
import { asText, tilesOf } from '../shared/pack.js';

process.env.TEXT = '1';
process.env.STAMP = '';
const OUT = new URL('../dist-claude/', import.meta.url), DATA = new URL('../public/data/', import.meta.url);
await build({ logLevel: 'warn', build: { outDir: 'dist-claude', emptyOutDir: true } });

// Such a page cannot be put on the home screen as an app of its own, and it is private: no picture for links to it.
for (const name of ['manifest.webmanifest', 'icon-512.png', 'icon-mask.png', 'share.jpg']) rmSync(new URL(name, OUT));
const page = new URL('index.html', OUT);
writeFileSync(page, readFileSync(page, 'utf8').replace(/ *<link rel="manifest".*\n/, ''));

const out = new URL('data/', OUT);
let count = 0, size = 0;
const save = (name, text) => {
  writeFileSync(new URL(`${name}.json`, out), text);
  count++;
  size += text.length;
};
rmSync(new URL('t/', out), { recursive: true });
mkdirSync(new URL('t/', out));
for (const name of readdirSync(new URL('t/', DATA))) {
  save(`t/${name}`, asText(tilesOf(readFileSync(new URL(`t/${name}`, DATA))).map(({ tx, tz, bytes }) => ({ tx, tz, json: gunzipSync(bytes).toString() }))));
}
for (const name of readdirSync(DATA).filter((n) => n.endsWith('.bin'))) {
  const bytes = gunzipSync(readFileSync(new URL(name, DATA)));
  save(name, name === 'ground.bin' ? JSON.stringify([...new Int16Array(bytes.buffer, bytes.byteOffset, bytes.length / 2)]) : bytes.toString());
  rmSync(new URL(name, out));
}
console.log(`dist-claude: ${count} map files, ${(size / 1e6).toFixed(1)} MB`);
