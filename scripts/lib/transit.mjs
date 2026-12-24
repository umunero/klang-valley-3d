// Builds the LRT, MRT, monorail and KLIA Transit lines: smooth track paths with heights, and stations.

import { wayNodes, wayTags } from './osm.mjs';
import { DECK, carLevel } from './roads.mjs';
import { CUT } from '../../shared/station.js';
import { Buckets, crossing, toSegment } from './shapes.mjs';

// dirs are OpenStreetMap route ids, one per direction. every/vmax are in seconds and m/s.
export const LINES = [
  { id: 'KJ', no: 5, name: 'LRT Kelana Jaya Line', type: 'LRT', color: '#e0115f', dirs: [8000438, 1895592], cars: 4, carLen: 16.8, width: 2.65, platform: 72, vmax: 22, every: 100 },
  { id: 'AG', no: 3, name: 'LRT Ampang Line', type: 'LRT', color: '#fe8e10', dirs: [4466552, 8000297], cars: 6, carLen: 19.5, width: 2.65, platform: 122, vmax: 20, every: 160 },
  { id: 'SP', no: 4, name: 'LRT Sri Petaling Line', type: 'LRT', color: '#8e2434', dirs: [3374384, 8000387], cars: 6, carLen: 19.5, width: 2.65, platform: 122, vmax: 20, every: 160 },
  { id: 'SA', no: 11, name: 'LRT Shah Alam Line', type: 'LRT', color: '#5bb4ea', dirs: [15406023, 8394085], cars: 3, carLen: 22, width: 2.65, platform: 72, vmax: 22, every: 140 },
  { id: 'KG', no: 9, name: 'MRT Kajang Line', type: 'MRT', color: '#0b8a43', dirs: [8000325, 5690837], cars: 4, carLen: 22.6, width: 3.1, platform: 96, vmax: 26, every: 120 },
  { id: 'PY', no: 12, name: 'MRT Putrajaya Line', type: 'MRT', color: '#f7c600', dirs: [11313578, 11313577], cars: 4, carLen: 22.6, width: 3.1, platform: 96, vmax: 26, every: 120 },
  { id: 'KT', no: 7, name: 'KLIA Transit', type: 'ERL', color: '#139593', dirs: [8119876, 2082100], cars: 4, carLen: 17.6, width: 2.84, platform: 78, vmax: 44, every: 240 },
  { id: 'MR', no: 8, name: 'KL Monorail', type: 'Monorail', color: '#7dba00', dirs: [2546881, 8149037], cars: 4, carLen: 11.35, width: 3.08, platform: 48, vmax: 16.5, every: 360 },
];

const KT_CODES = ['KT1', 'KT2', 'KT3', 'KT4', 'KT5', 'KT6'];
const CODES = { 'Glenmarie 2': 'SA7', 'UiTM Shah Alam': 'SA14' }; // official numbers where the map has none or another one
const STEP = 10;
const RISE = [0, 8.5, 11.5, 15, 20]; // track height above ground by bridge layer
const TUNNEL = [0, -12, -17, -21, -28]; // and below ground for tunnels
const MAX_SLOPE = 0.05;
const SHORT_TUNNEL = 400; // shorter ones are just tracks passing under a building or road
const SHORT_GAP = 120; // a shorter open gap inside a long tunnel is a mapping detail, not daylight
const OVER_ROAD = 5.8; // room for traffic under elevated track
const UNDER_ROAD = 5.6; // room for trains under an elevated road
const OVER_RAIL = 6.4; // room for trains under another track
const ROOM = 1; // between two trains that pass each other
const BEAM_HEIGHT = 7.5; // the monorail stays this high above every street
const STATION_HEIGHT = 11.6; // raised stations need space for a ticket hall below the platforms

// Where the map alone gets the level of a station wrong. Checked against the real stations:
// half-sunken ones have open platforms in a cutting and their ticket hall at street level.
const SUNKEN = new Set(['Jalan Ipoh', 'Sri Rampai', 'Hang Tuah', 'Sri Petaling']);
const LOW_RISE = new Set(['Bandar Tun Razak']);
// Stations with different names that the official map joins with a walkway or a short walk.
const WALK_BETWEEN = [
  ['KL Sentral', 'Muzium Negara'],
  ['Plaza Rakyat', 'Merdeka'],
  ['Dang Wangi', 'Bukit Nanas'],
  ['Sultan Ismail', 'Medan Tuanku'],
  ['Putrajaya Sentral', 'Putrajaya & Cyberjaya'],
];
const BELOW_BUILDING = -7; // the airport trains at KL Sentral run on the lowest floor of the building

const isTunnel = (tags) => Boolean(tags.tunnel) && tags.tunnel !== 'no';

function offset(tags) {
  const layer = parseInt(tags.layer, 10) || 0;
  if (isTunnel(tags)) return TUNNEL[Math.min(4, Math.max(1, -layer || 1))];
  if ((tags.bridge && tags.bridge !== 'no') || layer > 0) return RISE[Math.min(4, Math.max(1, layer || 1))];
  return 0.4;
}

function stationName(raw) {
  const name = raw
    .replace(/\s*\((LRT|MRT|MRL|MR|Monorail|Monorel|KG|PY|KJ|AG|SP|AG SP|ERL)\)/gi, '')
    .replace(/ (Departure|Arrival)$/, '')
    .replace(/^ERL /, '')
    .replace(/^Putrajaya\/Cyberjaya$/, 'Putrajaya & Cyberjaya');
  return name.trim();
}

// Puts the ways of one direction in travel order, as [{ way, nodes }].
function chain(region, rel) {
  const ways = rel.members
    .filter((m) => m.way && m.i >= 0 && !/platform/.test(m.role))
    .map((m) => ({ way: m.i, nodes: wayNodes(region, m.i) }));
  const stops = rel.members.filter((m) => !m.way && m.i >= 0).map((m) => m.i);
  const degree = new Map();
  const bump = (n) => degree.set(n, (degree.get(n) ?? 0) + 1);
  for (const w of ways) {
    bump(w.nodes[0]);
    bump(w.nodes[w.nodes.length - 1]);
  }
  const far = (a, c) => Math.hypot(region.x[a] - region.x[c], region.z[a] - region.z[c]);
  const tips = [...degree].filter(([, d]) => d === 1).map(([n]) => n);
  let tip = tips.sort((a, c) => far(a, stops[0]) - far(c, stops[0]))[0];
  const left = [...ways];
  const out = [];
  while (left.length) {
    const i = left.findIndex((w) => w.nodes[0] === tip || w.nodes[w.nodes.length - 1] === tip);
    if (i < 0) throw new Error(`${rel.tags.name}: track pieces do not join up`);
    const [w] = left.splice(i, 1);
    const nodes = w.nodes[0] === tip ? w.nodes : [...w.nodes].reverse();
    out.push({ way: w.way, nodes });
    tip = nodes[nodes.length - 1];
  }
  return { ways: out, stops };
}

export function buildTransit(region, terrain) {
  const rels = new Map(region.rels.map((r) => [r.id, r]));
  const tagsOf = new Map(region.nodes.map((n) => [n.i, n.tags]));

  // One shared graph of track points, so lines that share rails share exact geometry.
  const px = [], pz = [], want = [], links = [];
  const byNode = new Map();
  const sampled = new Map();
  const point = (x, z) => {
    px.push(x);
    pz.push(z);
    want.push([]);
    links.push([]);
    return px.length - 1;
  };
  const nodePoint = (n) => {
    if (!byNode.has(n)) byNode.set(n, point(region.x[n], region.z[n]));
    return byNode.get(n);
  };
  const link = (a, c, off) => {
    links[a].push(c);
    links[c].push(a);
    want[a].push(off);
    want[c].push(off);
  };

  // Some tracks need their height from the track around them: covered stretches too short to be
  // real tunnels, and short open gaps in the mapping of a long tunnel.
  const covered = new Map();
  function findCovered(ways) {
    const runs = [];
    for (const w of ways) {
      const tunnel = isTunnel(wayTags(region, w.way));
      let len = 0;
      for (let i = 1; i < w.nodes.length; i++) {
        len += Math.hypot(region.x[w.nodes[i]] - region.x[w.nodes[i - 1]], region.z[w.nodes[i]] - region.z[w.nodes[i - 1]]);
      }
      const last = runs[runs.length - 1];
      if (last?.tunnel === tunnel) {
        last.ways.push(w.way);
        last.len += len;
      } else runs.push({ tunnel, len, ways: [w.way] });
    }
    const tunnelAt = (i) => runs[i]?.tunnel;
    for (let i = 1; i < runs.length - 1; i++) {
      const r = runs[i];
      if (r.tunnel || r.len > SHORT_GAP || Math.max(runs[i - 1].len, runs[i + 1].len) < 1500) continue;
      const off = (offset(wayTags(region, runs[i - 1].ways.at(-1))) + offset(wayTags(region, runs[i + 1].ways[0]))) / 2;
      for (const w of r.ways) covered.set(w, off);
      r.tunnel = true;
      r.len = 1e6;
    }
    runs.forEach((r, i) => {
      if (!r.tunnel || r.len > SHORT_TUNNEL || tunnelAt(i - 1) || tunnelAt(i + 1)) return;
      const near = [runs[i - 1]?.ways.at(-1), runs[i + 1]?.ways[0]].filter((w) => w !== undefined).map((w) => offset(wayTags(region, w)));
      const off = near.reduce((p, c) => p + c, 0) / (near.length || 1);
      for (const w of r.ways) covered.set(w, off);
    });
  }

  function sample(way, nodes) {
    const seen = sampled.get(way);
    if (seen) return seen.first === nodes[0] ? seen.ids : [...seen.ids].reverse();
    const off = covered.get(way) ?? offset(wayTags(region, way));
    let total = 0;
    const at = [0];
    for (let i = 1; i < nodes.length; i++) {
      total += Math.hypot(region.x[nodes[i]] - region.x[nodes[i - 1]], region.z[nodes[i]] - region.z[nodes[i - 1]]);
      at.push(total);
    }
    const n = Math.max(1, Math.round(total / STEP));
    const ids = [nodePoint(nodes[0])];
    for (let k = 1, i = 1; k < n; k++) {
      const s = (total * k) / n;
      while (at[i] < s) i++;
      const t = (s - at[i - 1]) / (at[i] - at[i - 1] || 1);
      const a = nodes[i - 1], c = nodes[i];
      ids.push(point(region.x[a] + (region.x[c] - region.x[a]) * t, region.z[a] + (region.z[c] - region.z[a]) * t));
    }
    ids.push(nodePoint(nodes[nodes.length - 1]));
    for (let k = 1; k < ids.length; k++) link(ids[k - 1], ids[k], off);
    sampled.set(way, { first: nodes[0], ids });
    return ids;
  }

  // Straight run-off past the last stop so a whole train fits at the end of the line.
  function extend(ids, metres) {
    const n = ids.length;
    const back = ids[Math.max(0, n - 4)];
    const end = ids[n - 1];
    const l = Math.hypot(px[end] - px[back], pz[end] - pz[back]) || 1;
    const dx = (px[end] - px[back]) / l, dz = (pz[end] - pz[back]) / l;
    const off = want[end][0];
    let prev = end;
    for (let s = STEP; s <= metres; s += STEP) {
      const next = point(px[end] + dx * s, pz[end] + dz * s);
      link(prev, next, off);
      ids.push(next);
      prev = next;
    }
  }

  const paths = [];
  const usedWays = new Set();
  for (const [li, line] of LINES.entries()) {
    line.dirs.forEach((id, di) => {
      const { ways, stops } = chain(region, rels.get(id));
      findCovered(ways);
      const ids = [];
      const own = [];
      for (const w of ways) {
        const part = sample(w.way, w.nodes);
        const from = Math.max(0, ids.length - 1);
        ids.push(...(ids.length ? part.slice(1) : part));
        if (!usedWays.has(w.way)) {
          const last = own[own.length - 1];
          if (last && last[1] === from) last[1] = ids.length - 1;
          else own.push([from, ids.length - 1]);
        }
        usedWays.add(w.way);
      }
      const room = line.platform / 2 + 14;
      const fromStart = stopIndex(ids, stops[0]) * STEP;
      const toEnd = (ids.length - 1 - stopIndex(ids, stops[stops.length - 1])) * STEP;
      if (toEnd < room) {
        const before = ids.length - 1;
        extend(ids, room - toEnd);
        if (own.length && own[own.length - 1][1] === before) own[own.length - 1][1] = ids.length - 1;
      }
      if (fromStart < room) {
        const before = ids.length;
        ids.reverse();
        extend(ids, room - fromStart);
        ids.reverse();
        const added = ids.length - before;
        for (const o of own) {
          if (o[0] > 0 || o !== own[0]) o[0] += added;
          o[1] += added;
        }
      }
      paths.push({ line: li, dir: di, ids, stops, own });
    });
  }

  function stopIndex(ids, node) {
    let best = 0;
    let bd = Infinity;
    for (let k = 0; k < ids.length; k++) {
      const d = Math.hypot(px[ids[k]] - region.x[node], pz[ids[k]] - region.z[node]);
      if (d < bd) {
        bd = d;
        best = k;
      }
    }
    return best;
  }

  // Round off the corners of the surveyed line.
  const n = px.length;
  for (let pass = 0; pass < 5; pass++) {
    const ox = Float64Array.from(px), oz = Float64Array.from(pz);
    for (let i = 0; i < n; i++) {
      const l = links[i];
      if (l.length < 2) continue;
      let ax = 0, az = 0;
      for (const k of l) {
        ax += ox[k];
        az += oz[k];
      }
      px[i] = (ox[i] + ax / l.length) / 2;
      pz[i] = (oz[i] + az / l.length) / 2;
    }
  }

  // The map draws some pairs of tracks closer together than two trains need to pass.
  const layerOf = want.map((l) => l.reduce((a, v) => a + v, 0) / l.length);
  const need = new Float64Array(n);
  for (const p of paths) for (const i of p.ids) need[i] = Math.max(need[i], LINES[p.line].width + ROOM);
  // Where tracks join they do come close, so the push fades out towards junctions.
  const calm = new Float64Array(n).fill(12);
  for (let i = 0; i < n; i++) if (links[i].length > 2) calm[i] = 0;
  for (let r = 0; r < 12; r++) for (let i = 0; i < n; i++) for (const k of links[i]) calm[i] = Math.min(calm[i], calm[k] + 1);
  for (let pass = 0; pass < 16; pass++) {
    const grid = new Buckets(40);
    for (let i = 0; i < n; i++) for (const k of links[i]) if (k > i) grid.add([i, k], Math.min(px[i], px[k]), Math.min(pz[i], pz[k]), Math.max(px[i], px[k]), Math.max(pz[i], pz[k]));
    let mx = new Float64Array(n), mz = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      if (links[i].length !== 2 || calm[i] < 2) continue;
      const [a, c] = links[i];
      const l = Math.hypot(px[c] - px[a], pz[c] - pz[a]) || 1;
      const tx = (px[c] - px[a]) / l, tz = (pz[c] - pz[a]) / l;
      let best = need[i], vx = 0, vz = 0;
      for (const [j, k] of grid.in(px[i] - 5, pz[i] - 5, px[i] + 5, pz[i] + 5)) {
        if (j === i || k === i || Math.abs(layerOf[i] - layerOf[j]) > 3) continue;
        const ex = px[k] - px[j], ez = pz[k] - pz[j], e = Math.hypot(ex, ez) || 1;
        if (Math.abs(ex * tx + ez * tz) / e < 0.97) continue;
        const [d, t] = toSegment(px[i], pz[i], px[j], pz[j], px[k], pz[k]);
        if (d < 0.6 || d >= best) continue;
        best = d;
        vx = (px[i] - px[j] - ex * t) / d;
        vz = (pz[i] - pz[j] - ez * t) / d;
      }
      const w = ((need[i] - best) / 2) * Math.min(1, (calm[i] - 1) / 8);
      mx[i] = vx * w;
      mz[i] = vz * w;
    }
    for (let r = 0; r < 3; r++) {
      const ax = new Float64Array(n), az = new Float64Array(n);
      for (let i = 0; i < n; i++) {
        const [a, c] = links[i].length === 2 ? links[i] : [i, i];
        ax[i] = (mx[i] * 2 + mx[a] + mx[c]) / 4;
        az[i] = (mz[i] * 2 + mz[a] + mz[c]) / 4;
      }
      [mx, mz] = [ax, az];
    }
    for (let i = 0; i < n; i++) {
      px[i] += mx[i];
      pz[i] += mz[i];
    }
  }

  // ---------- stations ----------

  const stations = [];
  for (const [li, line] of LINES.entries()) {
    const [a, c] = paths.filter((p) => p.line === li);
    a.stops.forEach((node, k) => {
      const tags = tagsOf.get(node);
      const name = stationName(tags.name);
      const other = c.stops[c.stops.length - 1 - k];
      if (stationName(tagsOf.get(other).name) !== name) throw new Error(`${line.name}: stops do not match at ${name}`);
      const code =
        line.id === 'KT'
          ? KT_CODES[k]
          : CODES[name] ?? (tags.ref ?? '').replace(/SBK/g, 'KG').split(';').find((r) => r.startsWith(line.id)) ?? '';
      const ia = stopIndex(a.ids, node);
      const ic = stopIndex(c.ids, other);
      let st = stations.find((s) => s.name === name && s.points.has(a.ids[ia]));
      if (!st) {
        st = { name, codes: {}, stops: [], points: new Set(), byDir: [new Set(), new Set()], platform: 0 };
        stations.push(st);
      }
      st.codes[line.id] = code;
      st.platform = Math.max(st.platform, line.platform);
      st.stops.push({ l: li, d: 0, i: ia }, { l: li, d: 1, i: ic });
      const reach = Math.ceil((line.platform / 2 + 8) / STEP);
      [[a, ia], [c, ic]].forEach(([p, i], d) => {
        for (let q = Math.max(0, i - reach); q <= Math.min(p.ids.length - 1, i + reach); q++) {
          st.points.add(p.ids[q]);
          st.byDir[d].add(p.ids[q]);
        }
      });
    });
  }

  // ---------- heights ----------

  const h = new Float64Array(n);
  const base = Float64Array.from({ length: n }, (_, i) => terrain.at(px[i], pz[i]));
  const layer = want.map((l) => l.reduce((a, v) => a + v, 0) / l.length); // wanted height above ground
  const cut = new Uint8Array(n); // 1 at half-sunken stations
  for (const p of paths) {
    if (LINES[p.line].id !== 'KT') continue;
    for (const i of p.ids) if (layer[i] < BELOW_BUILDING) layer[i] = BELOW_BUILDING;
  }
  for (const s of stations) {
    s.sunken = SUNKEN.has(s.name) && s.codes.MR === undefined; // the monorail always runs on a beam
    if (!s.sunken && !LOW_RISE.has(s.name)) continue;
    for (const i of s.points) {
      layer[i] = s.sunken ? -4.9 : 0.4;
      cut[i] = s.sunken ? 1 : 0;
    }
  }
  for (let i = 0; i < n; i++) h[i] = base[i] + layer[i];

  // Limits where tracks cross roads, and pairs of tracks that cross each other.
  const low = new Float64Array(n).fill(-Infinity);
  for (const p of paths) if (LINES[p.line].id === 'MR') for (const i of p.ids) low[i] = base[i] + BEAM_HEIGHT;
  const top = new Float64Array(n).fill(Infinity);
  const stacked = [];
  const near = new Buckets(60);
  const boxed = (a, c, f) => f(Math.min(px[a], px[c]), Math.min(pz[a], pz[c]), Math.max(px[a], px[c]), Math.max(pz[a], pz[c]));
  for (let i = 0; i < n; i++) {
    for (const k of links[i]) {
      if (k < i) continue;
      boxed(i, k, (...box) => {
        for (const [a, c] of near.in(...box)) {
          if (a === i || a === k || c === i || c === k || crossing(px[i], pz[i], px[k], pz[k], px[a], pz[a], px[c], pz[c]) < 0) continue;
          if (Math.min(layer[i], layer[a]) < -3 && Math.max(layer[i], layer[a]) > -3) continue;
          stacked.push(layer[i] >= layer[a] ? [i, k, a, c] : [a, c, i, k]);
        }
        near.add([i, k], ...box);
      });
    }
  }
  for (let w = 0; w < region.wayId.length; w++) {
    const level = carLevel(wayTags(region, w));
    if (level < 0) continue;
    const nodes = wayNodes(region, w);
    for (let q = 1; q < nodes.length; q++) {
      const ax = region.x[nodes[q - 1]], az = region.z[nodes[q - 1]], bx = region.x[nodes[q]], bz = region.z[nodes[q]];
      for (const [i, k] of near.in(Math.min(ax, bx), Math.min(az, bz), Math.max(ax, bx), Math.max(az, bz))) {
        if (layer[i] < 2 || crossing(ax, az, bx, bz, px[i], pz[i], px[k], pz[k]) < 0) continue;
        const deck = DECK[level];
        for (const j of [i, k]) {
          if (layer[i] > deck) low[j] = Math.max(low[j], base[j] + deck + OVER_ROAD);
          else top[j] = Math.min(top[j], base[j] + deck - UNDER_ROAD);
        }
      }
    }
  }

  // Platforms are level. Surface stations never sink into the ground, and raised ones leave
  // space for a ticket hall. Where the two directions run one above the other, each has its own level.
  const wide = Float64Array.from(layer); // the same, averaged along the track
  for (let r = 0; r < 60; r++) {
    const from = Float64Array.from(wide);
    for (let i = 0; i < n; i++) wide[i] = links[i].reduce((a, k) => a + from[k], from[i] * links[i].length) / (2 * links[i].length);
  }
  const groups = [];
  for (const s of stations) {
    const mean = (list, f) => list.reduce((a, i) => a + f(i), 0) / list.length;
    const all = [...s.points];
    const lift = mean(all, (i) => layer[i]);
    s.kind = s.sunken || LOW_RISE.has(s.name) ? 'ground' : lift < -6 ? 'under' : Math.max(lift, mean(all, (i) => wide[i])) > 3.4 ? 'high' : 'ground';
    const [a, c] = [0, 1].map((d) => paths.find((p) => p.line === s.stops[0].l && p.dir === d));
    const [ia, ic] = [s.stops[0].i, s.stops[1].i];
    const apart = Math.hypot(px[a.ids[ia]] - px[c.ids[ic]], pz[a.ids[ia]] - pz[c.ids[ic]]);
    const own = (d) => all.filter((i) => s.byDir[d].has(i));
    s.stacked = s.kind === 'under' && apart < 6;
    const lists = s.stacked ? [own(0), own(1)] : [all];
    const ground = mean(all, (i) => base[i]);
    const min = s.kind === 'under' ? -Infinity : ground + (s.sunken ? -CUT : s.kind === 'high' ? STATION_HEIGHT : 0.6);
    lists.forEach((list) => groups.push({ list, min, max: s.sunken ? min : Infinity }));
    if (s.stacked) {
      const [g, k] = groups.slice(-2);
      const deep = mean(g.list, (i) => layer[i]) <= mean(k.list, (i) => layer[i]) ? [g, k] : [k, g];
      deep[0].under = deep[1];
    }
  }
  const groupOf = new Int32Array(n).fill(-1);
  groups.forEach((g, i) => g.list.forEach((k) => (groupOf[k] = i)));
  const shift = (g, by) => {
    let y = Math.min(g.max, Math.max(g.min, g.y + by));
    if (g.under) y = Math.min(y, g.under.y - 7.5);
    if (y === g.y) return;
    g.y = y;
    for (const i of g.list) h[i] = y;
  };
  for (const g of groups) g.y = g.list.reduce((a, i) => a + h[i], 0) / g.list.length;
  for (const g of groups) {
    for (const i of g.list) h[i] = g.y;
    shift(g, 0);
  }

  // Track pieces as flat lists, because the next part goes over them many times.
  const from = [], to = [], rise = [];
  for (let i = 0; i < n; i++) {
    for (const k of links[i]) {
      if (k < i || (groupOf[i] >= 0 && groupOf[i] === groupOf[k])) continue;
      from.push(i);
      to.push(k);
      rise.push(MAX_SLOPE * Math.hypot(px[k] - px[i], pz[k] - pz[i]));
    }
  }
  const move = (i, by) => {
    const g = groupOf[i];
    if (g < 0) h[i] += by;
    else shift(groups[g], by);
  };
  const smooth = (rounds) => {
    const next = new Float64Array(n);
    for (let r = 0; r < rounds; r++) {
      for (let i = 0; i < n; i++) {
        if (groupOf[i] >= 0) {
          next[i] = h[i];
          continue;
        }
        let s = 0;
        for (const k of links[i]) s += h[k];
        next[i] = links[i].length ? (h[i] + s / links[i].length) / 2 : h[i];
      }
      h.set(next);
    }
  };
  const ease = (rounds, rooms) => {
    for (let r = 0; r < rounds; r++) {
      const back = r % 2;
      for (let e = 0; e < from.length; e++) {
        const q = back ? from.length - 1 - e : e;
        const i = from[q], k = to[q];
        const d = h[k] - h[i];
        if (d <= rise[q] && d >= -rise[q]) continue;
        const fix = (d - Math.sign(d) * rise[q]) / 2;
        move(i, fix);
        move(k, -fix);
      }
      if (!rooms) continue;
      for (let i = 0; i < n; i++) {
        if (h[i] > top[i]) move(i, top[i] - h[i]);
        if (h[i] < low[i]) move(i, low[i] - h[i]);
      }
      for (const [a, c, d, e] of stacked) {
        const miss = OVER_RAIL - (h[a] + h[c] - h[d] - h[e]) / 2;
        if (miss <= 0) continue;
        for (const i of [a, c]) move(i, miss / 2);
        for (const i of [d, e]) move(i, -miss / 2);
      }
    }
  };
  smooth(120);
  ease(1500, true);
  smooth(10);
  ease(60, false);

  // ---------- output ----------

  const measure = (p) => {
    p.s = [0];
    for (let k = 1; k < p.x.length; k++) p.s.push(p.s[k - 1] + Math.hypot(p.x[k] - p.x[k - 1], p.z[k] - p.z[k - 1]));
  };
  for (const p of paths) {
    p.x = p.ids.map((i) => px[i]);
    p.z = p.ids.map((i) => pz[i]);
    p.y = p.ids.map((i) => h[i]);
    p.off = p.ids.map((i) => layer[i]);
    p.cut = p.ids.map((i) => cut[i]);
    measure(p);
  }
  // The rails as built. The routes that trains follow (paths) differ from these near the ends of a line.
  const tracks = paths.map((p) => ({ line: p.line, dir: p.dir, x: [...p.x], z: [...p.z], y: [...p.y], s: [...p.s], off: p.off, cut: p.cut, own: p.own }));
  const pathOf = (l, d) => paths.find((p) => p.line === l && p.dir === d);
  const trackOf = (l, d) => tracks.find((p) => p.line === l && p.dir === d);

  for (const st of stations) {
    const [first, second] = st.stops;
    const pa = trackOf(first.l, 0), pc = trackOf(second.l, 1);
    const sa = pa.s[first.i], sc = pc.s[second.i];
    const [ax, az] = pointAt(pa, sa), [cx, cz] = pointAt(pc, sc);
    st.x = (ax + cx) / 2;
    st.z = (az + cz) / 2;
    const [bx, bz] = pointAt(pa, sa - 15), [ex, ez] = pointAt(pa, sa + 15);
    const l = Math.hypot(ex - bx, ez - bz);
    st.tx = (ex - bx) / l;
    st.tz = (ez - bz) / l;
    // Track gap, measured to the right of the first direction of travel.
    st.gap = (cx - ax) * -st.tz + (cz - az) * st.tx;
    if (Math.abs(st.gap) < 0.6) st.gap = 0;
    st.ys = [pa.y[first.i], pc.y[second.i]];
    st.y = st.ys[0];
    st.up = st.y - terrain.at(st.x, st.z);
    st.single = st.gap === 0 && !st.stacked;
    st.island = !st.stacked && Math.abs(st.gap) > 10.4;
    st.width = Math.max(...st.stops.map((v) => LINES[v.l].width));
    // Sideways position of each track along the platforms, every 6 m, in station coordinates.
    const half = st.platform / 2 + 9;
    st.lanes = (st.single ? [pa] : [pa, pc]).map((t) => {
      const out = [];
      for (let u = -half; u <= half + 0.01; u += 6) {
        const x = st.x + st.tx * u, z = st.z + st.tz * u;
        const [, s] = project(t, x, z);
        const [qx, qz] = pointAt(t, s);
        out.push((qx - x) * -st.tz + (qz - z) * st.tx);
      }
      return out;
    });
    delete st.points;
    delete st.byDir;
  }

  // Trains turn back from the platform they arrived at, then cross over to their own track.
  const switches = [];
  for (let l = 0; l < LINES.length; l++) {
    for (const d of [0, 1]) {
      const out = pathOf(l, d);
      const back = trackOf(l, 1 - d);
      const st = stations.find((q) => q.stops.some((v) => v.l === l && v.d === d && v.i === firstStop(l, d)));
      st.end = true;
      const gap = Math.abs(st.gap);
      const from = out.s[firstStop(l, d)] + LINES[l].platform / 2 + 12;
      const run = Math.max(60, Math.min(150, gap * 8));
      const cross = { line: l, x: [], z: [], y: [], off: [] };
      if (gap === 0) continue;
      for (let k = 0; k < out.x.length && out.s[k] <= from + run; k++) {
        const t = Math.max(0, Math.min(1, (out.s[k] - from) / run));
        const w = 1 - t * t * (3 - 2 * t);
        const [, s] = project(back, out.x[k], out.z[k]);
        const [qx, qz, qy] = pointAt(back, s);
        out.x[k] += (qx - out.x[k]) * w;
        out.z[k] += (qz - out.z[k]) * w;
        out.y[k] += (qy - out.y[k]) * w;
        if (out.s[k] >= from - 6) {
          cross.x.push(out.x[k]);
          cross.z.push(out.z[k]);
          cross.y.push(out.y[k]);
          cross.off.push(out.off[k]);
        }
      }
      switches.push(cross);
    }
  }
  for (const p of paths) measure(p);

  function firstStop(l, d) {
    let best = Infinity;
    for (const st of stations) for (const v of st.stops) if (v.l === l && v.d === d) best = Math.min(best, v.i);
    return best;
  }
  for (const st of stations) {
    for (const stop of st.stops) {
      const first = stop.i === firstStop(stop.l, stop.d);
      const last = stop.i === lastStop(stop.l, stop.d);
      // At the end of a line both directions use the track of the arriving train.
      stop.track = st.single ? 0 : first ? 1 - stop.d : stop.d;
      stop.edge = first ? 'first' : last ? 'last' : '';
      const away = (stop.track === 0 ? -1 : 1) * Math.sign(st.gap || 1);
      const v = st.island ? -away : away; // where the platform is, in station coordinates
      stop.side = stop.d === 0 ? v : -v; // 1: on the right of the train, -1: on the left
      stop.s = project(pathOf(stop.l, stop.d), st.x, st.z)[1];
    }
  }
  for (const st of stations) for (const stop of st.stops) delete stop.i;
  function lastStop(l, d) {
    let best = -1;
    for (const st of stations) for (const v of st.stops) if (v.l === l && v.d === d) best = Math.max(best, v.i);
    return best;
  }

  // Stations people walk between to change lines: those with the same name, and the official pairs.
  stations.forEach((s, i) => (s.hub = i));
  const find = (i) => (stations[i].hub === i ? i : find(stations[i].hub));
  const plain = (s) => s.name.replace(/ 2$/, '');
  for (let i = 0; i < stations.length; i++) {
    for (let k = i + 1; k < stations.length; k++) {
      const [a, c] = [stations[i], stations[k]];
      const pair = WALK_BETWEEN.some((p) => p.includes(a.name) && p.includes(c.name) && a.name !== c.name);
      if (!pair && plain(a) !== plain(c)) continue;
      if (Math.hypot(a.x - c.x, a.z - c.z) < 700) stations[find(k)].hub = find(i);
    }
  }
  stations.forEach((s, i) => (s.hub = find(i)));
  return { lines: LINES, paths, tracks, switches, stations };
}

// Nearest point on a path: [distance, distance along the path].
export function project(p, x, z) {
  let best = [Infinity, 0];
  for (let k = 1; k < p.x.length; k++) {
    if (Math.abs(p.x[k] - x) > best[0] + 30 || Math.abs(p.z[k] - z) > best[0] + 30) continue;
    const [d, t] = toSegment(x, z, p.x[k - 1], p.z[k - 1], p.x[k], p.z[k]);
    if (d < best[0]) best = [d, p.s[k - 1] + t * (p.s[k] - p.s[k - 1])];
  }
  return best;
}

// Position [x, z, y] at a distance along a path.
export function pointAt(p, s) {
  let lo = 1, hi = p.s.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (p.s[mid] < s) lo = mid + 1;
    else hi = mid;
  }
  const t = (s - p.s[lo - 1]) / (p.s[lo] - p.s[lo - 1] || 1);
  const mix = (a) => a[lo - 1] + (a[lo] - a[lo - 1]) * t;
  return [mix(p.x), mix(p.z), mix(p.y)];
}
