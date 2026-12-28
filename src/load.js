// Loading helpers, used by the game and its background workers.

import { gunzip } from './core/inflate.js';

// The tests read this file without Vite.
export const DATA = `${(import.meta.env ?? { BASE_URL: '/' }).BASE_URL}data/`;

// __STAMP__ is a mark for the state of the map files, see vite.config.js. With __TEXT__ all of them are
// plain JSON: transit.bin.json in place of transit.bin (see scripts/build-claude.mjs).
const url = (path) => {
  const name = __TEXT__ && path.endsWith('.bin') ? `${path}.json` : path;
  return new URL(`${DATA}${name}${__STAMP__ && `?v=${__STAMP__}`}`, self.document?.baseURI ?? self.location.href).href;
};
export const dataUrl = url;

// The data files are gzipped JSON (or gzipped raw numbers when raw is true).
export const inflate = async (res, raw = false) => unpack(new Uint8Array(await res.arrayBuffer()), raw);

export async function unpack(packed, raw = false) {
  let data;
  if (packed[0] !== 31 || packed[1] !== 139) data = packed; // some servers unpack files on the way
  else if (typeof DecompressionStream === 'undefined') data = gunzip(packed);
  else {
    const out = new Response(new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip')));
    return raw ? out.arrayBuffer() : out.json();
  }
  if (raw && !__TEXT__) return data.byteLength === data.buffer.byteLength ? data.buffer : data.slice().buffer;
  const read = JSON.parse(new TextDecoder().decode(data));
  return raw ? Int16Array.from(read).buffer : read;
}

// how: for fetch(), such as { priority: 'low' }.
export async function loadData(path, raw = false, how = undefined) {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url(path), how);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await inflate(res, raw);
    } catch (err) {
      if (attempt === 3) throw new Error(`Could not load ${path}: ${err.message}`);
      await new Promise((r) => setTimeout(r, 600 * attempt));
    }
  }
}

// For what several parts of the page need, but should load only once.
const once = (load) => {
  let result = null;
  return () => (result ??= load().catch((err) => {
    result = null;
    throw err;
  }));
};
export const loadPlaces = once(() => loadData('places.bin')); // names of places
export const loadGround = once(() => loadJson('ground.json')); // size of the ground, names of the map files

export async function loadJson(path) {
  const res = await fetch(url(path));
  if (!res.ok) throw new Error(`Could not load ${path}: HTTP ${res.status}`);
  return res.json();
}
