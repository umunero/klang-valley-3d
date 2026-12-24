// Land use, parks, forest and water as polygons, plus rivers drawn as lines and named places.

import { AREA } from '../../shared/kinds.js';
import { WORLD } from '../../shared/geo.js';
import { wayNodes, wayTags } from './osm.mjs';
import { bounds, centroid, clean, inRing, joinRings, ringArea, toRing } from './shapes.mjs';

const RULES = {
  natural: {
    water: 'water', wood: 'forest', scrub: 'scrub', heath: 'scrub', grassland: 'grass', wetland: 'wetland', mud: 'wetland',
    sand: 'sand', beach: 'sand', bare_rock: 'rock', shrubbery: 'scrub',
  },
  landuse: {
    residential: 'homes', commercial: 'shops', retail: 'shops', industrial: 'factory', orchard: 'palms', forest: 'forest',
    farmland: 'farm', farmyard: 'farm', plant_nursery: 'farm', meadow: 'grass', grass: 'grass', greenfield: 'grass',
    recreation_ground: 'park', cemetery: 'cemetery', construction: 'bare', brownfield: 'bare', religious: 'civic',
    basin: 'water', reservoir: 'water', aquaculture: 'water', military: 'civic', railway: 'gravel', quarry: 'rock',
  },
  leisure: {
    park: 'park', garden: 'park', nature_reserve: 'forest', golf_course: 'golf', pitch: 'pitch', track: 'track', stadium: 'civic',
    playground: 'play', swimming_pool: 'pool', sports_centre: 'civic', recreation_ground: 'park',
  },
  amenity: {
    school: 'civic', university: 'civic', college: 'civic', hospital: 'civic', kindergarten: 'civic', place_of_worship: 'civic',
    grave_yard: 'cemetery', parking: 'parking', parking_space: 'parking', fuel: 'paved', marketplace: 'paved', fire_station: 'paved',
    police: 'paved', fountain: 'pool', bus_station: 'paved', clinic: 'civic', community_centre: 'civic',
  },
  aeroway: { aerodrome: 'airfield', apron: 'apron', runway: 'runway', taxiway: 'apron', helipad: 'apron' },
  man_made: { pier: 'paved', works: 'factory', wastewater_plant: 'factory', water_works: 'factory' },
  place: { square: 'square' },
};
const HARD_COURT = /tennis|basketball|badminton|futsal|sepak|netball|volleyball/;

function areaKind(t) {
  if (t.building && t.building !== 'no') return null;
  if (t.highway) return t.area === 'yes' || t.highway === 'pedestrian' ? 'plaza' : null;
  if (t.waterway === 'riverbank' || t.waterway === 'dock') return 'water';
  for (const key of ['natural', 'leisure', 'amenity', 'aeroway', 'landuse', 'man_made', 'place']) {
    const kind = RULES[key][t[key]];
    if (!kind) continue;
    if (kind === 'pitch' && HARD_COURT.test(t.sport ?? '')) return 'court';
    // Parking below the ground, on a roof or in a building is not seen from above.
    if (kind === 'parking' && (t.location === 'underground' || /underground|rooftop|multi-storey/.test(t.parking ?? '') || parseFloat(t.layer) < 0)) return null;
    return kind;
  }
  return null;
}

// Moves every side of a ring outwards (or inwards for negative values).
function widen(r, by) {
  const n = r.length;
  const s = ringArea(r) > 0 ? by : -by;
  const out = [];
  for (let i = 0; i < n; i += 2) {
    const dx = r[(i + 2) % n] - r[(i - 2 + n) % n], dz = r[(i + 3) % n] - r[(i - 1 + n) % n];
    const l = Math.hypot(dx, dz) || 1;
    out.push(r[i] + (dz / l) * s, r[i + 1] - (dx / l) * s);
  }
  return out;
}

const RIVER = { river: 16, canal: 10, tidal_channel: 12, stream: 3, drain: 2.6, ditch: 1.6 };

export function collectAreas(region) {
  const areas = [];
  const add = (kind, rings, tags) => {
    const outer = clean(rings[0], 0.4);
    if (outer.length < 6) return;
    const area = Math.abs(ringArea(outer));
    if (area < (kind === 'pool' ? 12 : 40)) return;
    const holes = rings.slice(1).map((r) => clean(r, 0.4)).filter((r) => r.length >= 6);
    areas.push({ kind: AREA[kind], rings: [outer, ...holes], area, name: tags.name ?? '', tags });
  };
  const rivers = [];
  const coast = [];
  for (let w = 0; w < region.wayId.length; w++) {
    const tags = wayTags(region, w);
    if (tags.natural === 'coastline') coast.push(wayNodes(region, w));
    if (tags.waterway && RIVER[tags.waterway] && !(tags.tunnel && tags.tunnel !== 'no')) {
      const nodes = wayNodes(region, w);
      const width = Math.min(120, parseFloat(tags.width) || RIVER[tags.waterway]);
      if (nodes.length > 1) rivers.push({ width, name: tags.name ?? '', pts: nodes.map((n) => [region.x[n], region.z[n]]) });
      continue;
    }
    const kind = areaKind(tags);
    if (!kind) continue;
    const nodes = wayNodes(region, w);
    if (nodes.length < 4 || nodes[0] !== nodes[nodes.length - 1]) continue;
    const ring = toRing(region, nodes);
    // A running track is mapped as the loop you run, not as the field inside it.
    if (kind === 'track' && tags.area !== 'yes') add(kind, [widen(ring, 3), widen(ring, -3)], tags);
    else add(kind, [ring], tags);
  }
  for (const rel of region.rels) {
    if (rel.tags.type !== 'multipolygon') continue;
    const kind = areaKind(rel.tags);
    if (!kind) continue;
    const lines = (inner) =>
      rel.members.filter((m) => m.way && m.i >= 0 && (m.role === 'inner') === inner).map((m) => wayNodes(region, m.i));
    // The two banks of a river are cut off side by side at the edge of the map.
    const gap = kind === 'water' ? 900 : 4000;
    const inners = joinRings(lines(true), region, gap).map((r) => toRing(region, r));
    for (const o of joinRings(lines(false), region, gap).map((r) => toRing(region, r))) {
      add(kind, [o, ...inners.filter((r) => inRing(o, r[0], r[1]))], rel.tags);
    }
  }
  const sea = seaRings(coast.map((nodes) => nodes.map((n) => [region.x[n], region.z[n]])));
  if (sea.length) areas.push({ kind: AREA.water, rings: sea, area: 1e12, name: '', tags: {}, sea: true });
  return { areas, rivers };
}

// The map only has the shoreline, with the sea on its right-hand side. This closes it into shapes.
function seaRings(lines) {
  const box = [WORLD.x0 - 1500, WORLD.z0 - 1500, WORLD.x1 + 1500, WORLD.z1 + 1500];
  const W = box[2] - box[0], H = box[3] - box[1];
  const inside = ([x, z]) => x > box[0] && x < box[2] && z > box[1] && z < box[3];
  // Join pieces end to end.
  const open = lines.filter((l) => l.length > 1).map((l) => [...l]);
  const key = ([x, z]) => `${x.toFixed(1)},${z.toFixed(1)}`;
  for (let i = 0; i < open.length; i++) {
    for (;;) {
      const k = open.findIndex((l, j) => j !== i && key(l[0]) === key(open[i][open[i].length - 1]));
      if (k < 0 || key(open[i][0]) === key(open[i][open[i].length - 1])) break;
      open[i].push(...open[k].slice(1));
      open.splice(k, 1);
      if (k < i) i--;
    }
  }
  const islands = [];
  const pieces = [];
  const edgePoint = (a, c) => {
    // Where a line from a (one side of the box edge) to c (the other side) meets the edge.
    let best = null;
    for (const [axis, v] of [[0, box[0]], [0, box[2]], [1, box[1]], [1, box[3]]]) {
      const t = (v - a[axis]) / (c[axis] - a[axis]);
      if (!(t >= 0 && t <= 1)) continue;
      const p = [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t];
      if (p[0] < box[0] - 0.1 || p[0] > box[2] + 0.1 || p[1] < box[1] - 0.1 || p[1] > box[3] + 0.1) continue;
      if (!best || t < best[0]) best = [t, p];
    }
    return best?.[1] ?? a;
  };
  for (const l of open) {
    const closed = key(l[0]) === key(l[l.length - 1]);
    if (closed && l.every(inside)) {
      islands.push(l.slice(0, -1).flat());
      continue;
    }
    let cur = inside(l[0]) ? [l[0]] : null;
    for (let i = 1; i < l.length; i++) {
      const a = inside(l[i - 1]), c = inside(l[i]);
      if (!a && c) cur = [edgePoint(l[i - 1], l[i]), l[i]];
      else if (a && c) cur.push(l[i]);
      else if (a && !c) {
        cur.push(edgePoint(l[i - 1], l[i]));
        pieces.push(cur);
        cur = null;
      }
    }
    if (cur?.length > 1) pieces.push(cur);
  }
  // Distance along the box edge, clockwise on a north-up map.
  const along = ([x, z]) => {
    const dx = x - box[0], dz = z - box[1];
    const d = [dz, W - dx, H - dz, dx];
    const side = d.indexOf(Math.min(...d));
    return [dx, W + dz, W + H + (W - dx), 2 * W + H + (H - dz)][side];
  };
  const total = 2 * (W + H);
  const corners = [[0, [box[0], box[1]]], [W, [box[2], box[1]]], [W + H, [box[2], box[3]]], [2 * W + H, [box[0], box[3]]]];
  const rings = [];
  const left = new Set(pieces);
  while (left.size) {
    const first = left.values().next().value;
    const ring = [];
    let piece = first;
    do {
      left.delete(piece);
      ring.push(...piece);
      const from = along(piece[piece.length - 1]);
      let next = null, gap = Infinity;
      for (const q of [...left, first]) {
        const d = (along(q[0]) - from + total) % total;
        if (d < gap) {
          gap = d;
          next = q;
        }
      }
      for (const [, p] of corners.map(([t, p]) => [(t - from + total) % total, p]).filter(([d]) => d < gap).sort((a, b) => a[0] - b[0])) ring.push(p);
      piece = next;
    } while (piece !== first);
    rings.push(ring.flat());
  }
  return [...rings, ...islands];
}

// ---------- named places ----------

const PLACE = { city: 0, town: 1, suburb: 2, quarter: 3, neighbourhood: 4, village: 4, hamlet: 4 };

export function collectPlaces(region, areas, buildings) {
  const out = [];
  const add = (name, kind, x, z) => {
    if (name && name.length < 70) out.push({ name, kind, x, z });
  };
  const kindOf = (t) => {
    if (t.shop === 'mall' || t.shop === 'department_store') return 'mall';
    if (t.tourism && /^(attraction|museum|viewpoint|zoo|theme_park|gallery|artwork)$/.test(t.tourism)) return 'sight';
    if (t.historic) return 'sight';
    if (/^(hospital)$/.test(t.amenity)) return 'hospital';
    if (/^(school|university|college)$/.test(t.amenity)) return 'school';
    if (t.amenity === 'place_of_worship') return 'worship';
    if (/^(restaurant|cafe|fast_food|food_court)$/.test(t.amenity)) return 'food';
    if (t.tourism === 'hotel') return 'hotel';
    if (t.leisure === 'park' || t.leisure === 'stadium' || t.leisure === 'golf_course' || t.leisure === 'nature_reserve') return 'park';
    if (/^(supermarket|convenience)$/.test(t.shop)) return 'shop';
    return null;
  };
  for (const { i, tags } of region.nodes) {
    if (!tags.name) continue;
    if (tags.place in PLACE) add(tags.name, `place${PLACE[tags.place]}`, region.x[i], region.z[i]);
    else {
      const kind = kindOf(tags);
      if (kind) add(tags.name, kind, region.x[i], region.z[i]);
    }
  }
  for (const a of areas) {
    if (!a.name || a.sea) continue;
    const [x, z] = centroid(a.rings[0]);
    if (a.tags.place in PLACE) add(a.name, `place${PLACE[a.tags.place]}`, x, z);
    else {
      const kind = kindOf(a.tags) ?? (a.kind === AREA.homes && a.area > 30000 ? 'place4' : null);
      if (kind) add(a.name, kind, x, z);
    }
  }
  for (const b of buildings) {
    if (!b.name) continue;
    const kind = kindOf(b.tags) ?? (b.kind === 1 && b.area > 6000 ? 'mall' : 'building');
    add(b.name, kind, b.cx, b.cz);
  }
  // The same place is often mapped as both a point and a shape.
  const seen = new Map();
  return out.filter((p) => {
    const list = seen.get(p.name) ?? seen.set(p.name, []).get(p.name);
    if (list.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 500)) return false;
    list.push(p);
    return true;
  });
}

export const boxOf = (area) => bounds(area.rings[0]);
