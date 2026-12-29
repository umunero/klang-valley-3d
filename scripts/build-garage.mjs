// Puts the garage (dev/garage.html), a page to look over the real cars and to say which are right, into one file that opens in any browser without a server:
//
//   npm run build:garage                  writes check-results/garage.html
//   npm run build:garage -- some/file.html

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

const root = fileURLToPath(new URL('..', import.meta.url)), to = path.resolve(root, process.argv[2] ?? 'check-results/garage.html');
const made = await build({
  root, configFile: false, logLevel: 'warn', worker: { format: 'iife' },
  define: { __STAMP__: '""', __TEXT__: 'false', __PLACES__: '{}', __OFFLINE__: 'false' },
  build: { write: false, copyPublicDir: false, target: 'chrome90', lib: { entry: 'dev/garage.js', formats: ['iife'], name: 'Garage' } },
});
const files = [made].flat().flatMap((m) => m.output), code = files.find((f) => f.type === 'chunk').code;
if (files.length > 1) console.warn(`Left out: ${files.slice(1).map((f) => f.fileName).join(', ')}`);
const licence = readFileSync(path.join(root, 'node_modules/three/LICENSE'), 'utf8').trim();
let page = readFileSync(path.join(root, 'dev/garage.html'), 'utf8');
const swap = (what, by) => { if (!what.test(page)) throw new Error(`dev/garage.html has no ${what}`); page = page.replace(what, by); };
swap(/^<!--.*-->\n/, '');
swap(/url\('\.\.\/(node_modules[^']+\.woff2)'\)/, (_, font) => `url('data:font/woff2;base64,${readFileSync(path.join(root, font)).toString('base64')}')`);
swap(/ *<script type="module"[^\n]*\n/, () => `    <!-- With three.js:\n${licence}\n    -->\n    <script>${code.replaceAll('</script', '<\\/script')}</script>\n`);
mkdirSync(path.dirname(to), { recursive: true });
writeFileSync(to, page);
console.log(`${path.relative(root, to)}: ${Math.round(page.length / 1024)} KB`);
