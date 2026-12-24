// Several map tiles share a file, because a phone loads one larger file sooner than many small ones.
// Where the city is dense a file covers 2 x 2 tiles, in the country up to 8 x 8. Its name tells which:
// "4_-1_3" holds the tiles from -4 to -1 and from 12 to 15. All names are listed in ground.json.
// A file starts with "KVT2" and the number of its tiles, then for each tile its place and length, then
// come the tiles themselves, each of them gzipped JSON.
// The same file as plain text (for claude.ai) is a JSON list with one tile in each line: [-4,12,{...}]
// Used by the data scripts (Node), the tests and the game.

const SIDES = [8, 4, 2]; // tiles along each side of a file
const ENOUGH = 300e3; // bytes in a file, unless 2 x 2 tiles are more already
const NAME = 0x3254564b; // "KVT2"
const HEAD = 8, ENTRY = 8;

const nameOf = (side, tx, tz) => `${side}_${Math.floor(tx / side)}_${Math.floor(tz / side)}`;

// The file a tile is in, or null when there is no such file. files: Set of all names.
export function fileOf(tx, tz, files) {
  for (const side of SIDES) if (files.has(nameOf(side, tx, tz))) return nameOf(side, tx, tz);
  return null;
}

// Shares out tiles to files. tiles: [{ tx, tz, bytes }]. Returns a Map: name -> tiles of this file.
export function shareOut(tiles) {
  const files = new Map();
  let rest = tiles;
  for (const side of SIDES) {
    const groups = new Map();
    for (const t of rest) {
      const name = nameOf(side, t.tx, t.tz);
      if (!groups.has(name)) groups.set(name, []);
      groups.get(name).push(t);
    }
    rest = [];
    for (const [name, group] of groups) {
      if (side === SIDES.at(-1) || group.reduce((n, t) => n + t.bytes.length, 0) <= ENOUGH) files.set(name, group);
      else rest.push(...group);
    }
  }
  return files;
}

export function joinTiles(tiles) {
  const list = [...tiles].sort((a, b) => a.tz - b.tz || a.tx - b.tx);
  let at = HEAD + list.length * ENTRY;
  const out = new Uint8Array(list.reduce((n, t) => n + t.bytes.length, at));
  const head = new DataView(out.buffer);
  head.setUint32(0, NAME, true);
  head.setUint32(4, list.length, true);
  list.forEach(({ tx, tz, bytes }, i) => {
    head.setInt16(HEAD + i * ENTRY, tx, true);
    head.setInt16(HEAD + i * ENTRY + 2, tz, true);
    head.setUint32(HEAD + i * ENTRY + 4, bytes.length, true);
    out.set(bytes, at);
    at += bytes.length;
  });
  return out;
}

// tiles: [{ tx, tz, json }], json as text.
export const asText = (tiles) => `[\n${tiles.map(({ tx, tz, json }) => `[${tx},${tz},${json}]`).join(',\n')}\n]\n`;

const LINE = 10, OPEN = 91, COMMA = 44; // the characters in a text file

function lines(bytes) {
  const out = [];
  for (let at = 2; bytes[at] === OPEN; ) {
    const end = bytes.indexOf(LINE, at), a = bytes.indexOf(COMMA, at), b = bytes.indexOf(COMMA, a + 1);
    const number = (from, to) => Number(String.fromCharCode(...bytes.subarray(from, to)));
    out.push({ tx: number(at + 1, a), tz: number(a + 1, b), from: b + 1, to: end - (bytes[end - 1] === COMMA ? 2 : 1) });
    at = end + 1;
  }
  return out;
}

// Every tile of a file: [{ tx, tz, from, to }], the last two are the place of its bytes in the file.
function contents(bytes) {
  if (bytes[0] === OPEN && bytes[1] === LINE) return lines(bytes);
  const head = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.length < HEAD || head.getUint32(0, true) !== NAME) throw new Error('not a map file');
  const count = head.getUint32(4, true), out = [];
  let from = HEAD + count * ENTRY;
  for (let i = 0; i < count; i++) {
    const at = HEAD + i * ENTRY, to = from + head.getUint32(at + 4, true);
    out.push({ tx: head.getInt16(at, true), tz: head.getInt16(at + 2, true), from, to });
    from = to;
  }
  return out;
}

// One tile of a file as it is there (gzipped or text), or null. bytes: Uint8Array of the whole file.
export function takeTile(bytes, tx, tz) {
  const found = contents(bytes).find((t) => t.tx === tx && t.tz === tz);
  return found ? bytes.slice(found.from, found.to) : null;
}

// All tiles of a file, as they are there.
export const tilesOf = (bytes) => contents(bytes).map(({ tx, tz, from, to }) => ({ tx, tz, bytes: bytes.slice(from, to) }));
