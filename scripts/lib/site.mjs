// Fits the pieces of the city together: ground levelled beside tracks and lakes, station exits
// that land on free ground, buildings cleared out of the way, and columns that miss the roads.

import { AREA } from '../../shared/kinds.js';
import { CUT, EXIT, FLOOR, exitShape, stationLayout, toWorld } from '../../shared/station.js';
import { DRIVE } from './roads.mjs';
import { STYLE } from './buildings.mjs';
import { Buckets, bounds, centroid, clipRing, inRing, inRings, ringArea, toSegment } from './shapes.mjs';

const TUNNEL_ROOF = 5.4; // rails this far down are fully under the ground
const ease = (t) => t * t * (3 - 2 * t);
const isStation = ({ tags, kind, area }) =>
  /station|transportation/.test(tags.building ?? '') || tags.railway === 'station' || kind === STYLE.canopy || area < 90;

// ---------- ground ----------

export function shapeTerrain(terrain, tracks, areas) {
  const { cols, rows, step, x0, z0, h } = terrain;
  const near = new Float32Array(cols * rows).fill(Infinity);
  const goal = new Float32Array(cols * rows);
  for (const t of tracks) {
    // Next to a tunnel mouth the track runs in a trench, so the ground stays as it is.
    const n = t.x.length;
    const mouth = new Float32Array(n).fill(Infinity);
    for (let i = 0, d = Infinity; i < n; i++) mouth[i] = d = t.off[i] < -5 || t.cut[i] ? 0 : d + (i ? t.s[i] - t.s[i - 1] : 0);
    for (let i = n - 1, d = Infinity; i >= 0; i--) {
      d = t.off[i] < -5 || t.cut[i] ? 0 : d + (i < n - 1 ? t.s[i + 1] - t.s[i] : 0);
      mouth[i] = Math.min(mouth[i], d);
    }
    for (let i = 0; i < n; i++) {
      if (t.off[i] > 3 || t.off[i] < -5) continue;
      const rel = t.y[i] - terrain.at(t.x[i], t.z[i]);
      if (!t.cut[i] && (rel > 5 || (mouth[i] < 260 && rel < 0))) continue;
      const level = t.cut[i] ? t.y[i] + CUT : t.y[i] - 0.45; // the street around a half-sunken station
      const u = (t.x[i] - x0) / step, v = (t.z[i] - z0) / step;
      for (let b = Math.max(0, Math.ceil(v - 2.4)); b <= Math.min(rows - 1, v + 2.4); b++) {
        for (let a = Math.max(0, Math.ceil(u - 2.4)); a <= Math.min(cols - 1, u + 2.4); a++) {
          const d = Math.hypot(a - u, b - v) * step;
          if (d < near[b * cols + a]) {
            near[b * cols + a] = d;
            goal[b * cols + a] = level;
          }
        }
      }
    }
  }
  for (let k = 0; k < h.length; k++) {
    if (near[k] > 150) continue;
    const w = near[k] < 90 ? 1 : 1 - ease((near[k] - 90) / 60);
    h[k] = Math.round(h[k] + (goal[k] * 10 - h[k]) * w);
  }
  for (const a of areas) {
    if (a.kind !== AREA.water || a.area < 8000 || a.sea) continue;
    const [ax, az, bx, bz] = bounds(a.rings[0]);
    const inside = [];
    for (let j = Math.max(0, Math.ceil((az - z0) / step)); j <= Math.min(rows - 1, (bz - z0) / step); j++) {
      for (let i = Math.max(0, Math.ceil((ax - x0) / step)); i <= Math.min(cols - 1, (bx - x0) / step); i++) {
        if (inRings(a.rings, x0 + i * step, z0 + j * step)) inside.push(j * cols + i);
      }
    }
    if (!inside.length) continue;
    const low = (list) => list.map((k) => h[k]).sort((p, q) => p - q)[list.length >> 2];
    if (!isRiver(a)) {
      const level = low(inside);
      for (const k of inside) h[k] = level;
      continue;
    }
    // A lake is level, but a river runs downhill: only its wide parts are smoothed, each at its own height.
    const levels = inside.map((k) => {
      const c = k % cols, r = Math.floor(k / cols);
      const close = inside.filter((q) => Math.hypot((q % cols) - c, Math.floor(q / cols) - r) * step < 200);
      return close.length < 6 ? h[k] : Math.max(h[k] - 30, low(close));
    });
    inside.forEach((k, i) => (h[k] = levels[i]));
  }
}

function isRiver({ tags, area, rings }) {
  if (/river|canal|stream|ditch|drain|moat/.test(tags.water ?? '') || tags.waterway) return true;
  let rim = 0;
  for (const r of rings) for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) rim += Math.hypot(r[i] - r[j], r[i + 1] - r[j + 1]);
  return (2 * area) / rim < 40 && rim > 2400; // long and narrow
}

// Flattens the ground around famous buildings, see shared/landmarks.js.
export function levelGround(terrain, landmarks) {
  const { cols, rows, step, x0, z0, h } = terrain;
  for (const l of landmarks) {
    if (!l.level) continue;
    const pads = l.level.map((p) => ({ rise: 0, soft: 50, ...p, c: Math.cos(p.turn ?? 0), s: Math.sin(p.turn ?? 0) }));
    const reach = Math.max(...pads.map((p) => Math.hypot(...p.box) + p.soft));
    for (let j = Math.max(0, Math.ceil((l.z - reach - z0) / step)); j <= Math.min(rows - 1, (l.z + reach - z0) / step); j++) {
      for (let i = Math.max(0, Math.ceil((l.x - reach - x0) / step)); i <= Math.min(cols - 1, (l.x + reach - x0) / step); i++) {
        const dx = x0 + i * step - l.x, dz = z0 + j * step - l.z;
        let most = 0, sum = 0, goal = 0;
        for (const p of pads) {
          const u = dx * p.c + dz * p.s, v = -dx * p.s + dz * p.c;
          const [u0, v0, u1, v1] = p.box;
          const du = Math.max(u0 - u, 0, u - u1), dv = Math.max(v0 - v, 0, v - v1);
          const w = 1 - ease(Math.min(1, Math.hypot(du, dv) / p.soft));
          const near = Math.max(u0, Math.min(u1, u));
          goal += w * w * (p.y + p.rise * (near - (p.rise < 0 ? u1 : u0)));
          sum += w * w;
          most = Math.max(most, w);
        }
        const k = j * cols + i;
        if (sum) h[k] = Math.round(h[k] + ((goal / sum) * 10 - h[k]) * most);
      }
    }
  }
}

// ---------- what is where ----------

export class Site {
  constructor({ region, terrain, transit, roads, buildings, areas }) {
    Object.assign(this, { terrain, transit });
    // Only the surroundings of the tracks need a detailed road lookup.
    const cells = new Set();
    const cell = (x, z) => Math.floor(x / 150) * 100003 + Math.floor(z / 150);
    for (const t of transit.tracks) {
      for (let i = 0; i < t.x.length; i += 8) {
        for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) cells.add(cell(t.x[i] + a * 150, t.z[i] + b * 150));
      }
    }
    this.roads = new Buckets(40);
    for (const list of roads.tiles.values()) {
      for (const e of list) {
        if (e.under) continue;
        for (let i = 1; i < e.pts.length; i++) {
          const [ax, az, ah] = e.pts[i - 1], [bx, bz, bh] = e.pts[i];
          if (!cells.has(cell(ax, az)) && !(e.level || ah + bh > 1)) continue;
          const pad = e.width / 2 + 3;
          this.roads.add([ax, az, bx, bz, e.width / 2, ah, bh, e.cls, e.aisle], Math.min(ax, bx) - pad, Math.min(az, bz) - pad, Math.max(ax, bx) + pad, Math.max(az, bz) + pad);
        }
      }
    }
    this.buildings = new Buckets(80);
    for (const b of buildings) this.buildings.add(b, ...b.box);
    this.water = new Buckets(200);
    for (const a of areas) if (a.kind === AREA.water && !a.sea) this.water.add(a, ...bounds(a.rings[0]));
    this.rails = new Buckets(40);
    for (const t of transit.tracks) {
      for (let i = 1; i < t.x.length; i++) {
        const rel = (t.y[i] + t.y[i - 1]) / 2 - terrain.at(t.x[i], t.z[i]);
        if (rel < -TUNNEL_ROOF) continue;
        const s = [t.x[i - 1], t.z[i - 1], t.x[i], t.z[i], (t.y[i] + t.y[i - 1]) / 2, rel];
        this.rails.add(s, Math.min(s[0], s[2]) - 4, Math.min(s[1], s[3]) - 4, Math.max(s[0], s[2]) + 4, Math.max(s[1], s[3]) + 4);
      }
    }
    this.entrances = region.nodes
      .filter((n) => n.tags.railway === 'subway_entrance')
      .map((n) => ({ x: region.x[n.i], z: region.z[n.i], tags: n.tags }));
  }

  // The mapped station buildings make way for the ones the game builds.
  clearStations() {
    for (const st of this.transit.stations) {
      if (st.kind === 'under') continue;
      const L = stationLayout(st);
      const r = L.long + 70;
      for (const b of this.buildings.in(st.x - r, st.z - r, st.x + r, st.z + r)) {
        const dx = b.cx - st.x, dz = b.cz - st.z;
        const u = dx * st.tx + dz * st.tz, v = -dx * st.tz + dz * st.tx;
        const near = Math.abs(u) < L.long + 25 && v > L.v0 - 55 && v < L.v1 + 55;
        if (near && isStation(b) && b.area < 9000) b.gone = true;
      }
    }
  }

  // Is there a road for cars within `pad` metres, at a height between lo and hi above the ground?
  onRoad(x, z, pad, lo = -1, hi = 3.4) {
    for (const s of this.roads.at(x, z)) {
      if (s[7] > DRIVE || s[8]) continue;
      const [d, t] = toSegment(x, z, s[0], s[1], s[2], s[3]);
      const h = s[5] + (s[6] - s[5]) * t;
      if (d < s[4] + pad && h >= lo && h <= hi) return true;
    }
    return false;
  }

  // Distance to the edge of the nearest road or path on the ground, up to 30 m.
  toRoad(x, z) {
    let best = 30;
    for (const s of this.roads.in(x - 30, z - 30, x + 30, z + 30)) {
      if (s[5] > 1 || s[7] === 9) continue;
      best = Math.min(best, Math.max(0, toSegment(x, z, s[0], s[1], s[2], s[3])[0] - s[4]) + (s[7] === 0 ? 20 : 0));
    }
    return best;
  }

  // Tallest building at a point, in metres above the ground. 0 when it is free.
  builtUp(x, z) {
    let h = 0;
    for (const b of this.buildings.at(x, z)) if (!b.gone && inRing(b.rings[0], x, z)) h = Math.max(h, b.h);
    return h;
  }

  // Is another station here, or one of its ways to the street?
  inStation(x, z, pad, own) {
    this.boxes ??= this.transit.stations.map((st) => ({ st, L: st.kind === 'under' ? null : stationLayout(st) }));
    return this.boxes.some(({ st, L }) => {
      if (st === own) return false;
      const dx = x - st.x, dz = z - st.z;
      if (Math.abs(dx) > 400 || Math.abs(dz) > 400) return false;
      if (!L) {
        return (st.exits ?? []).some((e) => {
          const ex = x - e.x, ez = z - e.z, c = Math.cos(e.a), q = Math.sin(e.a);
          return Math.abs(ex * c + ez * q) < KIOSK.l / 2 + 2 + pad && Math.abs(ez * c - ex * q) < KIOSK.w / 2 + pad;
        });
      }
      const u = dx * st.tx + dz * st.tz, v = -dx * st.tz + dz * st.tx;
      if (Math.abs(u) < L.long + pad && v > L.v0 - pad && v < L.v1 + pad) return true;
      return (st.exits ?? []).some((e) => {
        const { start, corner, top, foot } = exitShape(L, e, st.y + L.hall.y - this.terrain.at(st.x, st.z));
        return [[start, corner], [corner, top], [top, foot]].some(([p, q]) => toSegment(u, v, p[0], p[1], q[0], q[1])[0] < EXIT / 2 + pad);
      });
    });
  }

  onRails(x, z, pad = 3.2) {
    return this.rails.at(x, z).some((s) => s[5] < 6 && toSegment(x, z, s[0], s[1], s[2], s[3])[0] < pad);
  }

  inWater(x, z) {
    return this.water.at(x, z).some((a) => inRings(a.rings, x, z));
  }

  free(x, z, pad = 0.8) {
    return !this.onRoad(x, z, pad) && !this.builtUp(x, z) && !this.onRails(x, z) && !this.inWater(x, z);
  }
}

// ---------- station exits ----------

const label = (tags, i) => {
  const own = tags?.ref ?? (/^[A-H]\d?$/.test(tags?.name ?? '') ? tags.name : null);
  return own ?? String.fromCharCode(65 + i);
};

export function placeExits(site, st) {
  const near = site.entrances
    .map((e) => ({ ...e, d: Math.hypot(e.x - st.x, e.z - st.z) }))
    .filter((e) => e.d < 330)
    .sort((a, b) => a.d - b.d);
  return st.kind === 'under' ? kiosks(site, st, near) : st.sunken ? lobby(site, st) : bridges(site, st, near);
}

// Half-sunken stations: the ticket hall is at street level, so a short path on both sides is enough.
function lobby(site, st) {
  const L = stationLayout(st);
  const found = [];
  for (const side of [1, -1]) {
    let best = null;
    for (let out = 1.5; out <= 24; out += 1.5) {
      const [x, z] = toWorld(st, 0, (side > 0 ? L.v1 : L.v0) + side * (out + EXIT / 2 + 1.5));
      if (site.builtUp(x, z) || site.onRoad(x, z, 0.5)) {
        if (site.onRoad(x, z, 0.5)) break;
        continue;
      }
      const cost = out + site.toRoad(x, z) * 0.7;
      if (!best || cost < best.cost) best = { u: 0, side, out, dir: 0, cost };
    }
    if (best) found.push(best);
  }
  if (!found.length) found.push({ u: 0, side: 1, out: 1.5, dir: 0, forced: true });
  return found.map(({ cost, ...e }, i) => ({ ...e, name: label(null, i) }));
}

function bridges(site, st, near, tries = 4) {
  const { terrain } = site;
  const L = stationLayout(st);
  const floor = st.y + L.hall.y;
  const found = [];
  for (const side of [1, -1]) {
    let best = null;
    for (const u of L.doors) {
      for (let out = 1.5; out <= 54; out += 1.5) {
        const v = (side > 0 ? L.v1 : L.v0) + side * out;
        let blocked = false;
        for (const du of [-1.5, 0, 1.5]) {
          const [x, z] = toWorld(st, u + du, v);
          const ground = terrain.at(x, z);
          if (site.builtUp(x, z) + ground > floor - 0.6 || site.inStation(x, z, 0.5, st)) blocked = true;
          if (site.onRoad(x, z, 1, floor - ground - 5, floor - ground + 5)) blocked = true;
        }
        if (blocked) break;
        for (const dir of [1, -1, 0]) {
          const exit = { u, side, out, dir };
          let drop = floor - terrain.at(...toWorld(st, u, v));
          let shape;
          for (let i = 0; i < 3; i++) {
            if (drop < 2) break;
            shape = exitShape(L, exit, drop);
            drop = floor - terrain.at(...toWorld(st, ...shape.foot));
          }
          if (drop < 2) continue;
          const [au, av] = shape.step;
          let clear = true;
          for (let d = 1; d <= shape.run + 2.6 && clear; d += 1.6) {
            for (const w of [-1.7, 0, 1.7]) {
              const [x, z] = toWorld(st, shape.top[0] + au * d - av * w, shape.top[1] + av * d + au * w);
              const tall = drop * (1 - d / shape.run); // height of the stairs here
              if (site.inStation(x, z, 0.6, st) || site.builtUp(x, z) || site.inWater(x, z) || site.onRails(x, z) || site.onRoad(x, z, 0.7, -1, Math.min(tall + 2.6, 3.4)) || site.onRoad(x, z, 1, tall - 5, tall + 3.4)) {
                clear = false;
                break;
              }
            }
          }
          if (!clear) continue;
          const [fx, fz] = toWorld(st, shape.foot[0] + au * 1.6, shape.foot[1] + av * 1.6);
          let e = null, ed = 150;
          for (const q of near) {
            const d = Math.hypot(q.x - fx, q.z - fz);
            if (d < ed) [e, ed] = [q, d];
          }
          const cost = out + Math.abs(u) * 0.05 + site.toRoad(fx, fz) * 0.7 + ed * 0.12;
          if (!best || cost < best.cost) best = { ...exit, cost, tags: ed < 45 ? e.tags : null };
        }
      }
    }
    if (best) found.push(best);
  }
  if (!found.length && tries) {
    // Boxed in. Take away the smallest building in the way and look again.
    const walls = [1, -1].map((side) => {
      const set = new Set();
      for (const u of L.doors) {
        const [x, z] = toWorld(st, u, (side > 0 ? L.v1 : L.v0) + side * 1.5);
        for (const b of site.buildings.at(x, z)) if (!b.gone && inRing(b.rings[0], x, z)) set.add(b);
      }
      return [...set].sort((a, b) => a.area - b.area)[0];
    });
    const [first] = walls.filter(Boolean).sort((a, b) => a.area - b.area);
    if (first) {
      first.gone = true;
      return bridges(site, st, near, tries - 1);
    }
  }
  if (!found.length) found.push({ u: 0, side: 1, out: 1.5, dir: 1, forced: true });
  const used = new Set();
  return found.map((e, i) => {
    let name = label(e.tags, i);
    while (used.has(name)) name = String.fromCharCode(name.charCodeAt(0) + 1);
    used.add(name);
    return { u: e.u, side: e.side, out: e.out, dir: e.dir, name, forced: e.forced };
  });
}

// Underground stations get street entrances like the real ones: a canopy over stairs going down.
export const KIOSK = { w: 4.4, l: 9 };
function kiosks(site, st, near) {
  const out = [];
  const wanted = near.length ? near : [0, 1, 2, 3].map((k) => ({ x: st.x + Math.cos(k * 1.57) * 45, z: st.z + Math.sin(k * 1.57) * 45 }));
  for (const e of wanted) {
    if (out.length === 4) break;
    if (out.some((k) => Math.hypot(k.x - e.x, k.z - e.z) < 45)) continue;
    let best = null;
    for (let r = 0; r <= 34; r += 2.5) {
      for (let k = 0; k < Math.max(1, Math.round(r * 1.6)); k++) {
        const t = (k / Math.max(1, Math.round(r * 1.6))) * 2 * Math.PI;
        const x = e.x + Math.cos(t) * r, z = e.z + Math.sin(t) * r;
        const road = [...site.roads.in(x - 30, z - 30, x + 30, z + 30)]
          .filter((s) => s[5] < 1 && s[7] > 0 && s[7] !== 9)
          .map((s) => [toSegment(x, z, s[0], s[1], s[2], s[3]), s])
          .sort((a, b) => a[0][0] - b[0][0])[0];
        // Face the nearest road, or stand along it.
        const base = road ? Math.atan2(road[1][3] - road[1][1], road[1][2] - road[1][0]) : 0;
        for (const turn of [0, 1, 2, 3]) {
          const a = base + (turn * Math.PI) / 2;
          const cx = Math.cos(a), cz = Math.sin(a);
          let ok = true;
          for (let l = -KIOSK.l / 2 - 2; l <= KIOSK.l / 2 && ok; l += 1.5) {
            for (const w of [-KIOSK.w / 2, 0, KIOSK.w / 2]) if (!site.free(x + cx * l - cz * w, z + cz * l + cx * w, 0.5) || site.inStation(x + cx * l - cz * w, z + cz * l + cx * w, 0.5, st)) ok = false;
          }
          if (!ok) continue;
          // The open end is at -l. It should look at the road.
          const cost = r + site.toRoad(x - cx * (KIOSK.l / 2 + 2), z - cz * (KIOSK.l / 2 + 2)) * 0.6;
          if (!best || cost < best.cost) best = { x, z, a, cost };
        }
      }
      if (best && best.cost < r) break;
    }
    if (best) out.push({ x: best.x, z: best.z, a: best.a, tags: e.tags });
  }
  const used = new Set();
  return out.map((e, i) => {
    let name = label(e.tags, i);
    while (used.has(name)) name = String.fromCharCode(name.charCodeAt(0) + 1);
    used.add(name);
    return { x: e.x, z: e.z, a: e.a, name };
  });
}

// ---------- footbridges in the way ----------

// Footbridges on the map often run right through a station or its stairs. Those parts are taken out.
export function clearPaths(site, roads) {
  const { terrain } = site;
  const zones = site.transit.stations.filter((st) => st.kind !== 'under').map((st) => {
    const L = stationLayout(st), hall = st.y + L.hall.y;
    const lines = st.exits.map((e) => {
      let shape = exitShape(L, e, hall - terrain.at(...toWorld(st, e.u, e.side > 0 ? L.v1 : L.v0)));
      for (let i = 0; i < 3; i++) shape = exitShape(L, e, Math.max(0.5, hall - terrain.at(...toWorld(st, ...shape.foot))));
      const { start, corner, top, foot, step } = shape;
      const y = terrain.at(...toWorld(st, ...foot));
      return [[...start, hall], [...corner, hall], [...top, hall], [...foot, y], [foot[0] + step[0] * 2.5, foot[1] + step[1] * 2.5, y]];
    });
    return { st, L, hall, lines, r: L.long + 75 };
  });

  // Does a path of this half width, with its deck at y, get in the way of people here?
  const inTheWay = ({ st, L, hall, lines }, x, z, half, y) => {
    const dx = x - st.x, dz = z - st.z;
    const u = dx * st.tx + dz * st.tz, v = -dx * st.tz + dz * st.tx;
    if (Math.abs(u) < L.long + 2 && v > L.v0 - 0.6 - half && v < L.v1 + 0.6 + half) {
      const low = Math.abs(u) < L.hall.u + 2 ? Math.min(hall, st.y) - 0.6 : st.y - 1.5;
      if (y + 1.2 > low && y - 0.5 < Math.max(hall, st.y) + 6.5) return true;
    }
    return lines.some((line) => line.some((b, i) => {
      if (!i) return false;
      const a = line[i - 1];
      const [d, t] = toSegment(u, v, a[0], a[1], b[0], b[1]);
      const floor = a[2] + (b[2] - a[2]) * t;
      return d < EXIT / 2 + 0.3 + half && y - 0.5 < floor + 2.4 && y + 1.2 > floor - 0.3;
    }));
  };

  let cut = 0;
  for (const [key, list] of roads.tiles) {
    const next = [];
    for (const e of list) {
      const near = e.cls > DRIVE && e.pts.some((p) => p[2] > 0.05)
        ? zones.filter(({ st, r }) => e.pts.some((p, i) => i && toSegment(st.x, st.z, e.pts[i - 1][0], e.pts[i - 1][1], p[0], p[1])[0] < r)) : [];
      if (!near.length) {
        next.push(e);
        continue;
      }
      // Along the path in steps of a metre. Corners of the path are kept.
      const steps = [];
      e.pts.forEach((b, i) => {
        if (i) {
          const a = e.pts[i - 1], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]));
          for (let k = 1; k < n; k++) steps.push({ p: a.map((q, j) => q + ((b[j] - q) * k) / n) });
        }
        steps.push({ p: b, corner: true });
      });
      for (const q of steps) q.free = !near.some((zone) => inTheWay(zone, q.p[0], q.p[1], e.width / 2, terrain.at(q.p[0], q.p[1]) + q.p[2]));
      if (steps.every((q) => q.free)) {
        next.push(e);
        continue;
      }
      cut++;
      for (let i = 0; i < steps.length; i++) {
        if (!steps[i].free) continue;
        let j = i;
        while (j + 1 < steps.length && steps[j + 1].free) j++;
        // A scrap that is left hanging in the air is no use.
        if (j - i >= 4) next.push({ ...e, pts: steps.slice(i, j + 1).filter((q, k, all) => q.corner || k === 0 || k === all.length - 1).map((q) => q.p), ta: 0, tb: 0 });
        i = j;
      }
    }
    roads.tiles.set(key, next);
  }
  return cut;
}

// ---------- buildings in the way ----------

// Takes a rectangle out of a building, leaving up to four pieces. The rectangle is given in the
// coordinates of a frame { x, z, tx, tz }.
function cutOut(b, f, u0, v0, u1, v1) {
  const local = (r) => {
    const out = [];
    for (let i = 0; i < r.length; i += 2) {
      const dx = r[i] - f.x, dz = r[i + 1] - f.z;
      out.push(dx * f.tx + dz * f.tz, -dx * f.tz + dz * f.tx);
    }
    return out;
  };
  const world = (r) => {
    const out = [];
    for (let i = 0; i < r.length; i += 2) out.push(...toWorld(f, r[i], r[i + 1]));
    return out;
  };
  const rings = b.rings.map(local);
  const far = 1e5;
  const hit = clipRing(rings[0], u0, v0, u1, v1);
  if (!hit) return null;
  const taken = Math.abs(ringArea(hit));
  const pieces = [[-far, -far, u0, far], [u1, -far, far, far], [u0, -far, u1, v0], [u0, v1, u1, far]]
    .map((box) => rings.map((r) => clipRing(r, ...box)).filter(Boolean))
    .filter((r) => r.length && Math.abs(ringArea(r[0])) > 25)
    .map((r) => r.map(world));
  return { taken, pieces };
}

export function clearBuildings(site, buildings, roads, terrain) {
  const { transit } = site;
  const stats = { removed: 0, cut: 0, raised: 0, lowered: 0 };
  const added = [];
  const remove = (b) => {
    if (!b.gone) stats.removed++;
    b.gone = true;
  };
  const cut = (b, frame, u0, v0, u1, v1) => {
    if (b.gone) return;
    const r = cutOut(b, frame, u0, v0, u1, v1);
    if (!r || r.taken < 1) return;
    const small = b.area < 350 || (isStation(b) && b.area < 9000);
    if (small || r.taken > b.area * 0.55 || !r.pieces.length) {
      remove(b);
      return;
    }
    b.gone = true;
    stats.cut++;
    r.pieces.forEach((rings, i) => {
      const [cx, cz] = centroid(rings[0]);
      const piece = { ...b, gone: false, rings, cx, cz, box: bounds(rings[0]), area: Math.abs(ringArea(rings[0])), pitched: false, name: i ? '' : b.name };
      added.push(piece);
      site.buildings.add(piece, ...piece.box);
    });
  };
  const reach = (f, u0, v0, u1, v1) => {
    const c = [toWorld(f, u0, v0), toWorld(f, u1, v0), toWorld(f, u0, v1), toWorld(f, u1, v1)];
    const xs = c.map((p) => p[0]), zs = c.map((p) => p[1]);
    return [...site.buildings.in(Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs))].filter((b) => !b.gone);
  };
  // Buildings that are lower than `low` can stay.
  const clearRect = (f, u0, v0, u1, v1, low = -Infinity) => {
    for (const b of reach(f, u0, v0, u1, v1)) if (b.h > low) cut(b, f, u0, v0, u1, v1);
  };

  for (const st of transit.stations) {
    if (st.kind === 'under') continue;
    const L = stationLayout(st);
    clearRect(st, -L.long - 3, L.v0 - 1.5, L.long + 3, L.v1 + 1.5, st.kind === 'high' ? st.y + L.hall.y - terrain.at(st.x, st.z) - 1 : undefined);
    for (const e of st.exits) {
      const s = exitShape(L, e, st.y + L.hall.y - terrain.at(st.x, st.z));
      const w = EXIT / 2 + 0.4;
      const lo = Math.min(s.start[1], s.corner[1]), hi = Math.max(s.start[1], s.corner[1]);
      clearRect(st, e.u - w, lo, e.u + w, hi, st.y + L.hall.y - terrain.at(st.x, st.z) - 1);
      if (e.forced) clearRect(st, Math.min(s.top[0], s.foot[0]) - 2, Math.min(s.top[1], s.foot[1]) - 2, Math.max(s.top[0], s.foot[0]) + 2, Math.max(s.top[1], s.foot[1]) + 2);
    }
  }

  // Tracks: anything taller than the rails gets out of the way.
  for (const t of transit.tracks) {
    for (const [from, to] of t.own) {
      for (let i = from + 1; i <= to; i++) {
        const ground = terrain.at(t.x[i], t.z[i]);
        const rel = t.y[i] - ground;
        if (rel < -TUNNEL_ROOF) continue;
        const l = Math.hypot(t.x[i] - t.x[i - 1], t.z[i] - t.z[i - 1]) || 1;
        const f = { x: (t.x[i] + t.x[i - 1]) / 2, z: (t.z[i] + t.z[i - 1]) / 2, tx: (t.x[i] - t.x[i - 1]) / l, tz: (t.z[i] - t.z[i - 1]) / l };
        clearRect(f, -l / 2 - 1, -3.4, l / 2 + 1, 3.4, rel - 1.6);
      }
    }
  }

  // Roads: a passage through big buildings, and small ones make way.
  const met = new Map();
  for (const list of roads.tiles.values()) {
    for (const e of list) {
      if (e.cls >= DRIVE) continue;
      for (let i = 1; i < e.pts.length; i++) {
        const [ax, az, ah] = e.pts[i - 1], [bx, bz, bh] = e.pts[i];
        const l = Math.hypot(bx - ax, bz - az);
        const n = Math.max(1, Math.round(l / 6));
        for (let k = 0; k < n; k++) {
          const t = (k + 0.5) / n;
          const x = ax + (bx - ax) * t, z = az + (bz - az) * t, h = ah + (bh - ah) * t;
          for (const b of site.buildings.at(x, z)) {
            if (b.gone || b.min > h + 4.4 || b.h < h || !inRing(b.rings[0], x, z)) continue;
            const m = met.get(b) ?? met.set(b, { n: 0, lo: Infinity, hi: 0 }).get(b);
            m.n++;
            m.lo = Math.min(m.lo, h);
            m.hi = Math.max(m.hi, h);
          }
        }
      }
    }
  }
  for (const [b, m] of met) {
    if (b.area < 250 || (m.n > 1 && b.h < 8 && b.area < 1500)) remove(b);
    else if (m.n < 2) continue;
    else if (m.hi > 4 && b.h > m.hi - 1.5) {
      // A flyover runs over it.
      if (m.lo < 4.5) remove(b);
      else {
        b.h = Math.max(3.2, m.lo - 2.2);
        stats.lowered++;
      }
    } else {
      b.min = Math.max(b.min, 5.4);
      b.h = Math.max(b.h, b.min + 4);
      stats.raised++;
    }
  }
  return { list: [...buildings.filter((b) => !b.gone), ...added.filter((b) => !b.gone)], stats };
}

// ---------- columns ----------

// Each column is [x, z, height above ground, direction, width of the head, space between two legs].
export function placeColumns(site, roads, terrain) {
  const out = [];
  const spot = (x, z, dx, dz, width, height, reachable) => {
    // Slide along the deck until the column misses every road below it.
    for (const d of [0, 4, -4, 8, -8, 12, -12]) {
      if (Math.abs(d) > reachable) break;
      const px = x + dx * d, pz = z + dz * d;
      if (site.onRoad(px, pz, 1.1, -1, height - 3)) continue;
      out.push([px, pz, height, Math.atan2(dz, dx), width, 0]);
      return;
    }
    for (const legs of [5, 7, 9, 11, 13]) {
      if (site.onRoad(x - dz * legs, z + dx * legs, 1, -1, height - 3) || site.onRoad(x + dz * legs, z - dx * legs, 1, -1, height - 3)) continue;
      out.push([x, z, height, Math.atan2(dz, dx), width, legs]);
      return;
    }
  };
  for (const list of roads.tiles.values()) {
    for (const e of list) {
      let run = 14;
      for (let i = 1; i < e.pts.length; i++) {
        const [ax, az, ah] = e.pts[i - 1], [bx, bz, bh] = e.pts[i];
        const l = Math.hypot(bx - ax, bz - az);
        if (l < 0.1) continue;
        for (run += l; run >= 30; run -= 30) {
          const t = Math.max(0, 1 - (run - 30) / l);
          const h = ah + (bh - ah) * t;
          if (h < 4.4) continue;
          spot(ax + (bx - ax) * t, az + (bz - az) * t, (bx - ax) / l, (bz - az) / l, e.width, h - 1.1, 12);
        }
      }
    }
  }
  for (const t of site.transit.tracks) {
    if (site.transit.lines[t.line].id === 'MR') {
      out.push(...beamColumns(site, t, terrain));
      continue;
    }
    for (const [from, to] of t.own) {
      let run = 10;
      for (let i = from + 1; i <= to; i++) {
        const l = Math.hypot(t.x[i] - t.x[i - 1], t.z[i] - t.z[i - 1]);
        run += l;
        if (run < 31) continue;
        const h = t.y[i] - terrain.at(t.x[i], t.z[i]);
        if (h < 3.4) continue;
        if (site.transit.stations.some((s) => s.kind !== 'under' && Math.hypot(s.x - t.x[i], s.z - t.z[i]) < s.platform / 2 + 2)) continue;
        const nb = t.nb[i];
        if (t.dir === 1 && nb) continue; // the first direction carries both tracks
        const dx = (t.x[i] - t.x[i - 1]) / l, dz = (t.z[i] - t.z[i - 1]) / l;
        run = 0;
        spot(t.x[i] - (dz * nb) / 2, t.z[i] + (dx * nb) / 2, dx, dz, Math.abs(nb) + 4.6, h - 1.9, 12);
      }
    }
  }
  return out;
}

// The monorail follows the streets. Its columns stand between the two halves of a road or beside it,
// then with an arm that reaches over to the beams: the last number is the length of the arm, below 0.
function beamColumns(site, t, terrain) {
  const out = [];
  const near = (i) => site.transit.stations.some((s) => s.kind !== 'under' && Math.hypot(s.x - t.x[i], s.z - t.z[i]) < s.platform / 2 + 2);
  for (const [from, to] of t.own) {
    let run = 10, best = null;
    for (let i = from + 1; i <= to; i++) {
      const l = Math.hypot(t.x[i] - t.x[i - 1], t.z[i] - t.z[i - 1]);
      run += l;
      const nb = t.nb[i];
      const h = t.y[i] - terrain.at(t.x[i], t.z[i]);
      if (run < 24 || h < 3.4 || (t.dir === 1 && nb) || near(i)) continue;
      const dx = (t.x[i] - t.x[i - 1]) / l, dz = (t.z[i] - t.z[i - 1]) / l;
      const x = t.x[i] - (dz * nb) / 2, z = t.z[i] + (dx * nb) / 2;
      for (let off = 0; off <= 12; off += 0.5) {
        const cost = off + Math.abs(run - 30) * 0.12;
        if (best && cost >= best.cost) break;
        const side = [1, -1].find((k) => {
          const px = x - dz * off * k, pz = z + dx * off * k;
          return !site.onRoad(px, pz, 0.7, -1, h - 4) && !site.builtUp(px, pz);
        });
        if (!side) continue;
        const angle = Math.atan2(dz, dx) + (side < 0 ? Math.PI : 0);
        best = { cost, run, at: [x, z, h - 1.5, Math.atan2(Math.sin(angle), Math.cos(angle)), Math.abs(nb) + 1.9, off < 1 ? 0 : -off] };
      }
      if (run < 34 || !best) continue;
      out.push(best.at);
      run -= best.run;
      best = null;
    }
    if (best) out.push(best.at);
  }
  return out;
}

// Columns under a raised station, in station coordinates, where they miss the roads.
export function stationColumns(site, st) {
  if (st.kind === 'under') return [];
  const L = stationLayout(st);
  const out = [];
  const top = st.y - terrain0(site, st);
  if (top + Math.min(L.hall.y, 0) < 1.5) return [];
  for (let u = -L.long + 3; u <= L.long - 2; u += (2 * L.long - 6) / Math.round((2 * L.long - 6) / 12)) {
    for (const vs of [[L.v0 + 1.4, L.v1 - 1.4], [(L.v0 + L.v1) / 2]]) {
      const ok = vs.filter((v) => !site.onRoad(...toWorld(st, u, v), 1, -1, 3.4));
      for (const v of ok) out.push([u, v]);
      if (ok.length === vs.length) break;
    }
  }
  return out;
}
const terrain0 = (site, st) => site.terrain.at(st.x, st.z);

// ---------- where one track runs beside another ----------

export function pairTracks(tracks) {
  const grid = new Buckets(30);
  tracks.forEach((t, k) => {
    for (const [from, to] of t.own) {
      for (let i = from + 1; i <= to; i++) {
        grid.add([t.x[i - 1], t.z[i - 1], t.x[i], t.z[i], k, t.y[i]], Math.min(t.x[i - 1], t.x[i]) - 8, Math.min(t.z[i - 1], t.z[i]) - 8, Math.max(t.x[i - 1], t.x[i]) + 8, Math.max(t.z[i - 1], t.z[i]) + 8);
      }
    }
  });
  tracks.forEach((t, k) => {
    t.nb = t.x.map((x, i) => {
      const a = Math.max(1, i);
      const l = Math.hypot(t.x[a] - t.x[a - 1], t.z[a] - t.z[a - 1]) || 1;
      const dx = (t.x[a] - t.x[a - 1]) / l, dz = (t.z[a] - t.z[a - 1]) / l;
      let best = 0;
      for (const s of grid.at(x, t.z[i])) {
        if (s[4] === k || Math.abs(s[5] - t.y[i]) > 0.8) continue;
        const [d, u] = toSegment(x, t.z[i], s[0], s[1], s[2], s[3]);
        if (d < 2.5 || d > 7.4) continue;
        const v = (s[0] + (s[2] - s[0]) * u - x) * -dz + (s[1] + (s[3] - s[1]) * u - t.z[i]) * dx;
        if (Math.abs(v) > d * 0.9 && (!best || Math.abs(v) < Math.abs(best))) best = v;
      }
      return best;
    });
  });
}

// Openings in the ground where a track goes down into a tunnel, as closed rings.
export function trenches(tracks, terrain, stations) {
  const out = [];
  for (const st of stations) {
    if (!st.sunken) continue;
    const L = stationLayout(st);
    const u = L.long + 1.5;
    out.push([[-u, L.v0 - 0.2], [u, L.v0 - 0.2], [u, L.v1 + 0.2], [-u, L.v1 + 0.2]].flatMap(([a, b]) => toWorld(st, a, b)));
  }
  for (const t of tracks) {
    for (const [from, to] of t.own) {
      let run = [];
      const flush = () => {
        if (run.length > 1) {
          const side = (sgn) =>
            run.map((i) => {
              const a = Math.max(1, i);
              const l = Math.hypot(t.x[a] - t.x[a - 1], t.z[a] - t.z[a - 1]) || 1;
              const dx = (t.x[a] - t.x[a - 1]) / l, dz = (t.z[a] - t.z[a - 1]) / l;
              const nb = t.nb[i];
              const w = Math.sign(nb) === sgn ? Math.abs(nb) / 2 + 0.2 : 2.9;
              return [t.x[i] - dz * w * sgn, t.z[i] + dx * w * sgn];
            });
          out.push([...side(1), ...side(-1).reverse()].flat());
        }
        run = [];
      };
      for (let i = from; i <= to; i++) {
        const rel = t.y[i] - terrain.at(t.x[i], t.z[i]);
        if (rel < 0.15 && rel > -TUNNEL_ROOF) run.push(i);
        else flush();
      }
      flush();
    }
  }
  return out;
}

export { FLOOR };
