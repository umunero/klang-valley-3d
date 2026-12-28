// Puts sw.js into the finished site: the helper that keeps the lesson and the map for times without internet.
// What it does stands in src/offline/sw.js. Here it gets the list of what to keep.

import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const ROOT = new URL('../../', import.meta.url);
const DATA = ['transit.bin', 'places.bin', 'map.webp'];
const PUBLIC = ['manifest.webmanifest', 'icon-32.png', 'licences.txt', 'roads.txt'];

// What the page itself names, the letters for English and Malay, three map files and the roads of the tab "Traffic". Not the city.
export function lightFiles(html, readCss, stamp) {
  const named = [...new Set(html.match(/assets\/[\w.-]+\.(?:js|css)/g))];
  const letters = named.filter((n) => n.endsWith('.css')).flatMap((n) => readCss(n).match(/signika-latin-wght[\w.-]+\.woff2/g) ?? []);
  if (!named.some((n) => n.endsWith('.js')) || !letters.length) throw new Error('offline: the code or the letters of the page were not found');
  return [...named, ...new Set(letters.map((n) => `assets/${n}`)), ...DATA.map((n) => `data/${n}${stamp && `?v=${stamp}`}`), ...PUBLIC];
}

export function worker(files, mark) {
  return readFileSync(new URL('src/offline/sw.js', ROOT), 'utf8').replace("'__MARK__'", () => JSON.stringify(mark)).replace("['__FILES__']", () => JSON.stringify(files));
}

export const offline = (stamp) => ({
  name: 'offline',
  apply: 'build',
  enforce: 'post',
  generateBundle: {
    order: 'post',
    handler(_, bundle) {
      const text = (name) => String(bundle[name].source), html = text('index.html');
      const files = lightFiles(html, text, stamp), hash = createHash('sha1').update(html).update(files.join());
      for (const name of PUBLIC) hash.update(readFileSync(new URL(`public/${name}`, ROOT)));
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: worker(files, hash.digest('hex').slice(0, 10)) });
    },
  },
});
