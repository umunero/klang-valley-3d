import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { defineConfig } from 'vite';
import { offline } from './scripts/lib/offline.mjs';

// A mark for the state of the map files. It becomes part of their addresses, so browsers can keep
// them for long and still get the new ones after a change. STAMP= leaves it out.
function stamp() {
  if (process.env.STAMP !== undefined) return process.env.STAMP;
  const folder = new URL('./public/data/', import.meta.url), hash = createHash('sha1');
  const names = readdirSync(folder, { recursive: true }).map((name) => name.replaceAll('\\', '/')).filter((name) => /\.\w+$/.test(name));
  for (const name of names.sort()) hash.update(name).update(readFileSync(new URL(name, folder)));
  return hash.digest('hex').slice(0, 8);
}

const STAMP = stamp();
// The lesson and the map without internet: only in the finished site with its map files, and not on claude.ai.
const keeps = (command) => command === 'build' && !process.env.TEXT && !process.env.CHECK;

export default defineConfig(({ command, mode }) => ({
  base: './', // works in any folder, so also on GitHub Pages
  // __TEXT__: the map files are plain text, see scripts/build-claude.mjs.
  define: { __STAMP__: JSON.stringify(STAMP), __TEXT__: JSON.stringify(!!process.env.TEXT), __OFFLINE__: JSON.stringify(keeps(command)) },
  plugins: keeps(command) ? [offline(STAMP)] : [],
  // CHECK=1 leaves out the map files, for a quick test of the code only.
  // The targets: old phones that still work get code they understand. What they lack besides, src/core/old.js adds.
  build: { target: ['chrome80', 'edge80', 'firefox78', 'safari12.1', 'ios12.2'], chunkSizeWarningLimit: 1200, copyPublicDir: !process.env.CHECK },
  worker: { format: 'iife' }, // background helpers of the kind every browser knows
  // Built files and map files are not watched for changes: when all of them are written anew, the watcher
  // of Vite 8.4 never comes to rest. `npm run dev:still` is for tests: pages do not reload by themselves.
  server: { watch: { ignored: ['**/dist-claude/**', '**/data/**'] }, ...(mode === 'still' && { hmr: false }) },
}));
