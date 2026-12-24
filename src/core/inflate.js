// Unpacks gzip files, for browsers that cannot do it themselves (iPhones before iOS 16.4).
// The format is described in RFC 1951 and RFC 1952.

const LENGTH = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
const LENGTH_BITS = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
const BACK = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
const BACK_BITS = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
const ORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];

// A table to look up codes: the next bits of the file give symbol * 16 + number of bits it takes.
function table(lengths) {
  const count = new Uint16Array(16), next = new Uint16Array(17);
  let most = 1;
  for (const l of lengths) {
    count[l]++;
    if (l > most) most = l;
  }
  count[0] = 0;
  for (let l = 1; l < 16; l++) next[l + 1] = (next[l] + count[l]) << 1;
  const size = 1 << most, map = new Uint16Array(size);
  for (let symbol = 0; symbol < lengths.length; symbol++) {
    const l = lengths[symbol];
    if (!l) continue;
    let code = next[l]++, turned = 0; // in the file the first bit is the lowest
    for (let i = 0; i < l; i++) {
      turned = (turned << 1) | (code & 1);
      code >>= 1;
    }
    for (let i = turned; i < size; i += 1 << l) map[i] = (symbol << 4) | l;
  }
  return { map, most, mask: size - 1 };
}

let fixed;
const usual = () => (fixed ??= [
  table(Uint8Array.from({ length: 288 }, (_, i) => (i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8))),
  table(new Uint8Array(30).fill(5)),
]);

// from: Uint8Array with a gzip file. Returns the contents.
export function gunzip(from) {
  if (from[0] !== 31 || from[1] !== 139 || from[2] !== 8) throw new Error('Not a gzip file');
  const flags = from[3], end = from.length;
  let p = 10;
  if (flags & 4) p += 2 + from[p] + from[p + 1] * 256;
  if (flags & 8) while (from[p++]);
  if (flags & 16) while (from[p++]);
  if (flags & 2) p += 2;

  const size = from[end - 4] + from[end - 3] * 256 + from[end - 2] * 65536 + from[end - 1] * 16777216;
  const out = new Uint8Array(size);
  let o = 0, bits = 0, have = 0;
  const take = (n) => {
    while (have < n) {
      bits |= from[p++] << have;
      have += 8;
    }
    const v = bits & ((1 << n) - 1);
    bits >>>= n;
    have -= n;
    return v;
  };
  const symbol = ({ map, most, mask }) => {
    while (have < most) {
      bits |= from[p++] << have;
      have += 8;
    }
    const v = map[bits & mask], l = v & 15;
    if (!l) throw new Error('Damaged file');
    bits >>>= l;
    have -= l;
    return v >> 4;
  };

  for (let last = 0; !last; ) {
    if (p > end) throw new Error('Damaged file');
    last = take(1);
    const kind = take(2);
    if (kind === 0) { // not packed
      p -= have >> 3; // whole bytes that were read too early
      bits = have = 0;
      const n = from[p] + from[p + 1] * 256;
      out.set(from.subarray(p + 4, p + 4 + n), o);
      p += 4 + n;
      o += n;
      continue;
    }
    if (kind === 3) throw new Error('Damaged file');
    let letters, backs;
    if (kind === 1) [letters, backs] = usual();
    else {
      const a = take(5) + 257, b = take(5) + 1, c = take(4) + 4;
      const small = new Uint8Array(19);
      for (let i = 0; i < c; i++) small[ORDER[i]] = take(3);
      const code = table(small), lengths = new Uint8Array(a + b);
      for (let i = 0; i < a + b; ) {
        const s = symbol(code);
        if (s < 16) {
          lengths[i++] = s;
          continue;
        }
        const again = s === 16 ? 3 + take(2) : s === 17 ? 3 + take(3) : 11 + take(7);
        lengths.fill(s === 16 ? lengths[i - 1] : 0, i, i + again);
        i += again;
      }
      letters = table(lengths.subarray(0, a));
      backs = table(lengths.subarray(a));
    }
    for (;;) {
      const s = symbol(letters);
      if (o > size) throw new Error('Damaged file');
      if (s < 256) out[o++] = s;
      else if (s === 256) break;
      else {
        const n = LENGTH[s - 257] + take(LENGTH_BITS[s - 257]);
        const b = symbol(backs), back = BACK[b] + take(BACK_BITS[b]);
        if (back > o) throw new Error('Damaged file');
        for (const stop = o + n; o < stop; o++) out[o] = out[o - back];
      }
    }
  }
  return out;
}
