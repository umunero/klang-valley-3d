// Turns OSM buildings into footprints with a height and a style.
// Only about 6% of Klang Valley buildings have a recorded height or floor count.
// The rest are estimated from the building type, its size and its surroundings.

import { STYLE } from '../../shared/kinds.js';
import { wayNodes, wayTags } from './osm.mjs';
import { Buckets, bounds, centroid, clean, inRing, joinRings, ringArea, toRing } from './shapes.mjs';

export { STYLE };

export const hash = (a, b, c = 0) => {
  let h = Math.imul(Math.round(a), 374761393) ^ Math.imul(Math.round(b), 668265263) ^ Math.imul(c, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

const TYPE = {
  house: 'house', detached: 'house', semidetached_house: 'house', terrace: 'house', bungalow: 'house',
  residential: 'house', hut: 'house', farm: 'house', cabin: 'house', shed: 'house', garage: 'house', garages: 'house',
  retail: 'shop', commercial: 'shop', supermarket: 'shop', kiosk: 'shop', shop: 'shop',
  apartments: 'flat', dormitory: 'flat', hotel: 'flat',
  office: 'office',
  industrial: 'factory', warehouse: 'factory', storage_tank: 'factory', hangar: 'factory', service: 'factory', manufacture: 'factory', greenhouse: 'factory',
  school: 'civic', university: 'civic', college: 'civic', hospital: 'civic', kindergarten: 'civic', public: 'civic',
  government: 'civic', civic: 'civic', train_station: 'civic', transportation: 'civic', stadium: 'civic', sports_centre: 'civic', fire_station: 'civic',
  mosque: 'worship', temple: 'worship', church: 'worship', musalla: 'worship', shrine: 'worship', religious: 'worship', chapel: 'worship',
  roof: 'canopy', carport: 'canopy', canopy: 'canopy',
  parking: 'parking',
};
const FLOOR = { house: 3.1, shop: 3.9, flat: 3.1, office: 4, factory: 4.2, civic: 3.7, worship: 5, canopy: 4.5, parking: 3, condo: 3.2, mall: 5.4 };

// Shopping centres, by what the map says or by their name.
const MALL = /\b(mall|megamall|pavilion|suria klcc|mid valley|the gardens|lalaport|sunway pyramid|1 ?utama|lot 10|fahrenheit|times square|sungei wang|low yat|avenue k|nu sentral|ioi city|the curve|paradigm|aeon|lotus'?s?|giant|tesco|mydin|ikea|starhill|the starling|ampang point|berjaya)\b/i;

const number = (v) => {
  const n = parseFloat(String(v ?? '').replace(',', '.'));
  return n > 0 && n < 900 ? n : 0;
};

function guessFloors(kind, tags, area, cx, cz) {
  const r = hash(cx * 10, cz * 10); // differs per building
  const block = hash(Math.floor(cx / 130), Math.floor(cz / 130), 7); // same for a whole row of shops or flats
  const city = Math.hypot(cx, cz) < 3200 || Math.hypot(cx + 700, cz - 2000) < 2600;
  switch (kind) {
    case 'house':
      if (tags.building === 'residential' && area > 700) return block < 0.5 ? 5 : 12 + Math.floor(block * 14);
      if (area < 45) return 1;
      return tags.building === 'bungalow' || area < 85 ? (r < 0.6 ? 1 : 2) : r < 0.86 ? 2 : 3;
    case 'shop':
      if (area > 4500) return 4;
      if (area > 1200) return city ? 5 + Math.floor(r * 10) : 2 + Math.floor(r * 3);
      return 2 + Math.floor(block * 2.6);
    case 'flat':
      if (tags.building === 'hotel') return city ? 12 + Math.floor(r * 16) : 5 + Math.floor(r * 7);
      if (area > 3500) return 6 + Math.floor(block * 8);
      if (city) return 14 + Math.floor(r * 18);
      return block < 0.52 ? 5 : block < 0.72 ? 9 + Math.floor(r * 5) : 17 + Math.floor(r * 14);
    case 'office':
      return city ? 12 + Math.floor(r * 18) : 4 + Math.floor(r * 9);
    case 'factory':
      return area < 60 ? 1 : area > 3000 ? 3 : 2;
    case 'civic':
      if (tags.building === 'hospital') return area > 1500 ? 7 : 4;
      if (tags.building === 'kindergarten') return 1;
      return area < 200 ? 1 : 3 + Math.floor(r * 2);
    case 'mall':
      return 4;
    case 'parking':
      return 5;
    default:
      return 1;
  }
}

// "building=yes" says nothing, so go by size and by what the neighbours are. Of what comes out as a shop here, the city takes back what stands on the ground of a
// school, hospital or place of worship, or has the name of one in it: shared/grounds.js.
function kindOfUnknown(area, cx, cz, around) {
  const near = around.at(cx, cz);
  const votes = { house: 0, shop: 0, factory: 0, flat: 0 };
  for (const v of near) if (Math.hypot(v[0] - cx, v[1] - cz) < 140) votes[v[2]]++;
  if (area < 330) return votes.shop > votes.house && votes.shop > 1 ? 'shop' : votes.factory > votes.house + 1 ? 'factory' : 'house';
  if (votes.factory > votes.house && votes.factory > votes.shop) return 'factory';
  if (area > 420 && area < 2600 && votes.flat > 1 && votes.flat >= votes.shop) return 'flat';
  return area > 5200 ? 'civic' : 'shop';
}

export function collectBuildings(region) {
  const raw = [];
  const add = (rings, tags) => {
    const outer = clean(rings[0]);
    if (outer.length < 6) return;
    const area = Math.abs(ringArea(outer));
    if (area < 7) return;
    const holes = rings.slice(1).map((r) => clean(r)).filter((r) => r.length >= 6 && Math.abs(ringArea(r)) > 6);
    const [cx, cz] = centroid(outer);
    raw.push({ rings: [outer, ...holes], tags, area, cx, cz, box: bounds(outer) });
  };
  const wanted = (t) =>
    ((t.building && t.building !== 'no') || (t['building:part'] && t['building:part'] !== 'no')) &&
    t.location !== 'underground' && !(parseInt(t.layer, 10) < 0) && t.building !== 'construction';

  for (let w = 0; w < region.wayId.length; w++) {
    const tags = wayTags(region, w);
    if (!wanted(tags)) continue;
    const nodes = wayNodes(region, w);
    if (nodes.length >= 4) add([toRing(region, nodes)], tags);
  }
  for (const rel of region.rels) {
    if (rel.tags.type !== 'multipolygon' || !wanted(rel.tags)) continue;
    const lines = (role) => rel.members.filter((m) => m.way && m.i >= 0 && (m.role || 'outer') === role).map((m) => wayNodes(region, m.i));
    const outers = joinRings(lines('outer'), region, 60).map((r) => toRing(region, r));
    const inners = joinRings(lines('inner'), region, 60).map((r) => toRing(region, r));
    for (const o of outers) add([o, ...inners.filter((r) => inRing(o, r[0], r[1]))], rel.tags);
  }

  // Detailed towers are mapped as several parts. Use the parts instead of the plain outline.
  const parts = raw.filter((b) => !b.tags.building && b.tags['building:part']);
  const whole = raw.filter((b) => b.tags.building);
  const grid = new Buckets(120);
  for (const b of whole) if (b.area > 80) grid.add(b, ...b.box);
  for (const p of parts) {
    let parent = null;
    for (const b of grid.at(p.cx, p.cz)) {
      if (inRing(b.rings[0], p.cx, p.cz) && (!parent || b.area < parent.area)) parent = b;
    }
    p.parent = parent;
    if (parent && !number(p.tags.min_height) && !number(p.tags['building:min_level'])) parent.covered = (parent.covered ?? 0) + p.area;
  }
  const list = [...whole.filter((b) => !(b.covered > b.area * 0.4)), ...parts];

  const around = new Buckets(280);
  for (const b of whole) {
    const k = TYPE[b.tags.building];
    if (k === 'house' || k === 'shop' || k === 'factory' || k === 'flat') around.add([b.cx, b.cz, k], b.cx - 140, b.cz - 140, b.cx + 140, b.cz + 140);
  }

  let known = 0;
  for (const b of list) {
    const t = b.tags;
    const type = t.building ?? b.parent?.tags.building;
    let kind = TYPE[type] ?? TYPE[t.building];
    if (t.amenity === 'place_of_worship') kind = 'worship';
    else if (t.amenity === 'parking') kind = 'parking';
    else if (/^(hospital|school|university|college)$/.test(t.amenity ?? '')) kind = 'civic';
    else if (t.tourism === 'hotel') kind = 'flat';
    if (t['building:part'] === 'roof') kind = 'canopy';
    const levels = number(t['building:levels']);
    let h = number(t.height);
    const measured = h > 0 || levels > 0;
    if (measured) known++;
    kind ??= b.area > 60 && (h > 45 || levels > 14) ? 'office' : kindOfUnknown(b.area, b.cx, b.cz, around);
    if (kind === 'house' && (h > 14 || levels > 4)) kind = 'flat';
    if (kind === 'shop' && (h > 40 || levels > 10)) kind = 'office';
    if (/shop|civic|office|house/.test(kind) && b.area > 1800 && h < 60 && levels < 14 && (t.shop === 'mall' || t.building === 'mall' || (MALL.test(t.name ?? '') && t.building !== 'residential'))) kind = 'mall';
    if (kind === 'flat' && (t.building === 'hotel' || t.tourism === 'hotel') && (h > 28 || levels > 8)) kind = 'condo';
    const floor = FLOOR[kind];
    if (!h) h = (levels || (b.parent ? 0 : guessFloors(kind, t, b.area, b.cx, b.cz)) || 3) * floor + (kind === 'factory' ? 1.5 : 0.4);
    let min = number(t.min_height) || number(t['building:min_level']) * floor;
    if (min >= h) min = 0;
    if (kind === 'canopy') min = Math.max(min, h - 0.7);
    // Pitched roofs only make sense on small, simple buildings.
    const pitched = kind === 'house' && b.area > 30 && b.area < 420 && b.rings.length === 1 && b.rings[0].length <= 16;
    Object.assign(b, { kind: STYLE[kind], h, min, pitched, name: t.name ?? '', measured });
  }
  return { list, known };
}
