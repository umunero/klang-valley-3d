// Hospitals, schools, mosques, temples and churches are no rows of shops, and police stations, libraries and public halls are none either. OpenStreetMap often knows
// their buildings only as "a building", and then the map tool (scripts/lib/buildings.mjs) guesses from the size and from the houses around: nearly 4,000 of them became
// shop houses with made-up shops. What they really are, the map tells in another way: by the public ground that they stand on, and by the names in them. So it is
// put right here, straight after a tile was unpacked, and the map files stay as they are. How it was checked, and what stays a shop on purpose:
// docs/handover/wrong-shops.md

import { AREA, PLACES, STYLE } from './kinds.js';

const [HOSPITAL, SCHOOL, WORSHIP, NAMED, FOOD] = ['hospital', 'school', 'worship', 'building', 'food'].map((kind) => PLACES.indexOf(kind));
const SOLD = [FOOD, ...['mall', 'hotel', 'shop'].map((kind) => PLACES.indexOf(kind))]; // where something is sold
const LESSONS = /kumon|tuition|tuisyen/i; // the map calls them schools, but they are businesses in shop houses

// Many clinics, prayer rooms and private schools are in real shop houses, and these stay as they are. So without a public ground around it a building has to stand
// alone, nothing may be sold in it, and it is low, or its name leaves no doubt, or it has more corners than a block of shops. On public ground only a small house
// stays a shop, when something is sold in it or when it belongs to a row next to that ground.
const ROW = 360; // square metres: up to this size a house that touches another one is a shop house in a row
const LOW = 10; // metres: two floors. Blocks of shops that stand alone have three and more
const CORNERS = 7;
const CLEAR = /\b(masjid|kuil|tokong|gurdwara|temple|pagoda|hospital)\b/i;
// A building of which the map has only the name: what the name begins with, or ends with, tells what it is. No short forms: "SK Home & Flooring" is a shop.
const PUBLIC = /^(sekolah|tadika|taman kanak-kanak|hospital|klinik kesihatan|balai|pondok polis|ibu pejabat polis|dewan|pusat komuniti|perpustakaan|mahkamah|jabatan|kementerian|pejabat pos|pos malaysia|kuarters|pencawang)\b/i;
const PRAYER = /^(masjid|surau|kuil|tokong|gereja|gurdwara)\b|\b(temple|church|pagoda)$/i;
// On the ground of a mosque, temple or church one building is the place of worship. If the map does not tell which one, it is the largest, but not on a large ground.
const COURT = 50000; // square metres
const HALL = 900; // square metres: a building with a prayer room on the ground of a school or hospital. Larger ones are something else, with a prayer room in them

function within(r, x, z) {
  let odd = false;
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
    if (r[i + 1] > z !== r[j + 1] > z && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) odd = !odd;
  }
  return odd;
}

// An outline with its size, its middle and the box around it, for quick answers.
function shape(rings, more) {
  const [r] = rings, [ox, oz] = r;
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, sum = 0, x = 0, z = 0;
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
    x0 = Math.min(x0, r[i]); x1 = Math.max(x1, r[i]);
    z0 = Math.min(z0, r[i + 1]); z1 = Math.max(z1, r[i + 1]);
    const cross = (r[j] - ox) * (r[i + 1] - oz) - (r[i] - ox) * (r[j + 1] - oz);
    sum += cross;
    x += (r[j] + r[i] - 2 * ox) * cross;
    z += (r[j + 1] + r[i + 1] - 2 * oz) * cross;
  }
  return { rings, x0, x1, z0, z1, size: Math.abs(sum) / 2, x: ox + (sum ? x / sum / 3 : 0), z: oz + (sum ? z / sum / 3 : 0), ...more };
}
const holds = (s, x, z) => x >= s.x0 && x <= s.x1 && z >= s.z0 && z <= s.z1 && within(s.rings[0], x, z) && !s.rings.some((r, i) => i && within(r, x, z));

// Does one of its corners lie on the outline of the other one?
function meets({ rings: [a] }, { rings: [b] }) {
  for (let i = 0; i < a.length; i += 2) {
    for (let p = 0, q = b.length - 2; p < b.length; q = p, p += 2) {
      const dx = b[p] - b[q], dz = b[p + 1] - b[q + 1], t = Math.max(0, Math.min(1, ((a[i] - b[q]) * dx + (a[i + 1] - b[q + 1]) * dz) / (dx * dx + dz * dz || 1)));
      if (Math.hypot(a[i] - b[q] - dx * t, a[i + 1] - b[q + 1] - dz * t) < 0.6) return true;
    }
  }
  return false;
}
const touch = (a, b) => a.x0 < b.x1 + 0.6 && a.x1 > b.x0 - 0.6 && a.z0 < b.z1 + 0.6 && a.z1 > b.z0 - 0.6 && (meets(a, b) || meets(b, a));

// tile: as decode() in src/world/tile.js has read it so far, with its buildings, areas, places and names. Changes the `style` of buildings; `sure` says that the
// map itself tells what they are.
export function settle(tile) {
  const { areas, buildings, places, names } = tile, spots = [];
  for (let i = 0; i < places.length; i += 4) spots.push({ kind: places[i], name: names[places[i + 1]] ?? '', x: places[i + 2] / 10, z: places[i + 3] / 10 });
  const grounds = areas.filter((a) => a.kind === AREA.civic).map((a) => shape(a.rings, { shops: [], prayer: false })).sort((a, b) => a.size - b.size);
  const wanted = spots.filter((s) => s.kind === HOSPITAL || s.kind === SCHOOL || s.kind === WORSHIP || (s.kind === NAMED && (PUBLIC.test(s.name) || PRAYER.test(s.name))));
  if (!grounds.length && !wanted.length) return;

  const shops = buildings.filter((b) => b.style === STYLE.shop).map((b) => shape(b.rings, { b }));
  const inRow = (s, ground) => s.size < ROW && shops.some((q) => q !== s && q.size < ROW * 2 && (!ground || q.ground !== ground) && touch(s, q));
  const sells = (s, canteen) => spots.some((p) => (SOLD.includes(p.kind) || LESSONS.test(p.name)) && !(canteen && p.kind === FOOD) && holds(s, p.x, p.z));
  const become = (s, style) => Object.assign(s.b, { style, sure: true });

  // ---------- by the public ground ----------
  const groundOf = (s) => grounds.find((g) => holds(g, s.x, s.z)); // the smallest one, if they lie in each other
  if (grounds.length) {
    for (const b of buildings) {
      if (b.style !== STYLE.civic && b.style !== STYLE.worship) continue;
      const g = groundOf(shape(b.rings));
      if (!g) continue;
      if (b.style === STYLE.worship) g.prayer = true;
      else b.sure = true;
    }
    for (const s of shops) {
      s.ground = groundOf(s);
      s.ground?.shops.push(s);
    }
  }
  for (const g of grounds) {
    const list = g.shops.filter((s) => !inRow(s, g) && !(s.size < ROW && sells(s))); // one house of a row can be mapped as a ground of its own, such as a clinic
    if (!list.length) continue;
    const here = spots.filter((p) => holds(g, p.x, p.z)), shared = here.some((p) => p.kind === SCHOOL || p.kind === HOSPITAL);
    const prayers = here.filter((p) => p.kind === WORSHIP), others = here.filter((p) => p.kind !== WORSHIP && p.kind !== NAMED);
    let own = list.filter((s) => (!shared || s.size < HALL) && prayers.some((p) => holds(s, p.x, p.z)) && !others.some((p) => holds(s, p.x, p.z)));
    if (!own.length && prayers.length && !shared && !g.prayer && g.size < COURT) own = [list.reduce((a, s) => (s.size > a.size ? s : a))];
    for (const s of list) become(s, own.includes(s) ? STYLE.worship : STYLE.civic);
  }

  // ---------- by the name in it ----------
  for (const p of wanted) {
    const named = p.kind === NAMED && PUBLIC.test(p.name), prayer = !named && (p.kind === WORSHIP || p.kind === NAMED);
    const s = shops.find((q) => q.b.style === STYLE.shop && holds(q, p.x, p.z));
    if (!s || inRow(s) || sells(s, named)) continue; // the police may have a canteen
    if (named || s.b.h < LOW || CLEAR.test(p.name) || (prayer && s.b.rings[0].length / 2 > CORNERS)) become(s, prayer ? STYLE.worship : STYLE.civic);
  }
}
