// The checks of `npm run check:stations`. Each looks at one station that is built, and gives what it finds:
// { what: the kind of thing, size: how large or how bad, at: [u, y, v] in metres along the station, up from the rails and across it }.
// What a `what` and a `size` mean stands with each check.

import { flicker, trianglesOf } from './faces.js';

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const hex = (mesh, n) => {
  const c = mesh.geometry.attributes.aPaint;
  return c ? [0, 1, 2].map((q) => c.array[n * c.itemSize + q].toString(16).padStart(2, '0')).join('') : 'board';
};

// What the station draws, without the things that are there many times. Moving doors (aAt) and glass only if asked for.
const meshes = (s, { doors = false, glass = true } = {}) => ['outer', 'inner'].flatMap((part) => (s[part]?.objects ?? [])
  .filter((m) => !m.isInstancedMesh && m.geometry?.index && (doors || !m.geometry.attributes.aAt) && (glass || !m.material?.transparent)));
// A corner of such a mesh, in metres of the station.
function corner(s, mesh) {
  const p = mesh.geometry.attributes.position, { st } = s;
  return (n) => {
    const x = p.getX(n) + mesh.position.x - s.x, z = p.getZ(n) + mesh.position.z - s.z;
    return [x * st.tx + z * st.tz, p.getY(n) + mesh.position.y - st.y, z * st.tx - x * st.tz];
  };
}
const eachTriangle = (s, options, f) => {
  for (const mesh of meshes(s, options)) {
    const { index } = mesh.geometry, at = corner(s, mesh);
    for (let k = 0; k < index.count; k += 3) {
      const ids = [index.getX(k), index.getX(k + 1), index.getX(k + 2)];
      f(ids.map(at), ids, mesh, k);
    }
  }
};

// ---------- flicker, simple ----------

const LEAST_FLICKER = 0.3; // square metres of one pair of colours. tests/flicker.test.js takes 1.

function faces({ s }) {
  return flicker(trianglesOf(s), s.st.kind === 'under', LEAST_FLICKER).map(({ what, size, at, n }) => {
    const way = Math.abs(n[1]) > 0.9 ? 'level' : Math.abs(n[0]) > 0.9 ? 'facing along' : Math.abs(n[2]) > 0.9 ? 'facing across' : 'slanting';
    return { what: `${what}, ${way}`, size, at };
  });
}

// ---------- loose ----------

const NEAR = 0.12; // metres between two parts that count as one

// Parts that touch nothing. what: colour and size of the part, size: how many pieces it has.
function loose({ s, game }) {
  const { st } = s, parent = [], box = [], paint = [];
  const find = (a) => { while (parent[a] !== a) a = parent[a] = parent[parent[a]]; return a; };
  for (const mesh of meshes(s)) {
    const { position: p, aGone } = mesh.geometry.attributes, { index } = mesh.geometry, ids = new Map(), at = new Int32Array(p.count).fill(-1), place = corner(s, mesh);
    const node = (n) => {
      if (at[n] >= 0) return at[n];
      const c = place(n), k = c.map((v) => Math.round(v * 500)).join();
      let id = ids.get(k);
      if (id === undefined) {
        id = parent.length; ids.set(k, id); parent.push(id);
        box.push([...c, ...c]);
        paint.push(mesh.geometry.attributes.aPaint ? hex(mesh, n) : aGone ? 'board' : 'face');
      }
      return (at[n] = id);
    };
    for (let k = 0; k < index.count; k += 3) {
      const a = find(node(index.getX(k)));
      for (const q of [1, 2]) { const b = find(node(index.getX(k + q))); if (a !== b) parent[b] = find(a); }
    }
  }
  const grow = (into, from) => { for (const q of [0, 1, 2]) { into[q] = Math.min(into[q], from[q]); into[q + 3] = Math.max(into[q + 3], from[q + 3]); } };
  const parts = new Map();
  for (let n = 0; n < parent.length; n++) {
    const r = find(n), b = parts.get(r);
    if (!b) parts.set(r, { b: [...box[n]], c: paint[n], n: 1 }); else { b.n++; grow(b.b, box[n]); }
  }
  // Parts whose boxes are near each other hold each other.
  const list = [...parts.values()].sort((p, q) => p.b[0] - q.b[0]), own = list.map((_, n) => n), top = (a) => { while (own[a] !== a) a = own[a] = own[own[a]]; return a; };
  for (let a = 0; a < list.length; a++) for (let b = a + 1; b < list.length && list[b].b[0] <= list[a].b[3] + NEAR; b++) {
    const p = list[a].b, q = list[b].b;
    if (q[1] <= p[4] + NEAR && q[4] >= p[1] - NEAR && q[2] <= p[5] + NEAR && q[5] >= p[2] - NEAR) { const x = top(a), y = top(b); if (x !== y) own[y] = x; }
  }
  const groups = new Map();
  list.forEach((p, n) => {
    const r = top(n), g = groups.get(r);
    if (!g) groups.set(r, { b: [...p.b], parts: 1, points: p.n, c: { [p.c]: p.n } }); else { g.parts++; g.points += p.n; g.c[p.c] = (g.c[p.c] ?? 0) + p.n; grow(g.b, p.b); }
  });
  const found = [];
  for (const g of [...groups.values()].sort((p, q) => q.points - p.points).slice(1)) { // the largest is the station itself
    const u = (g.b[0] + g.b[3]) / 2, v = (g.b[2] + g.b[5]) / 2, x = s.x + st.tx * u - st.tz * v, z = s.z + st.tz * u + st.tx * v;
    // What stands on the ground, or goes into it, is held. Under a station below the ground parts can also lie far under it.
    const ground = game.terrain.at(x, z) - st.y;
    if (g.b[1] < ground + 0.6 && (st.kind !== 'under' || g.b[4] > ground - 0.6)) continue;
    const colour = Object.entries(g.c).sort((p, q) => q[1] - p[1])[0][0], size = [0, 1, 2].map((k) => (g.b[k + 3] - g.b[k]).toFixed(1)).join(' x ');
    found.push({ what: g.parts > 40 ? `large, ${colour}` : `${colour}, ${size} m`, size: g.parts, at: [u, g.b[1], v] });
  }
  return found;
}

// ---------- trains ----------

const GIVE = 0.03; // metres that a part may reach into the outline of a train

// Parts that a passing train goes through. what: their colour, size: metres into the train.
function trains({ s, game }) {
  const { st, L } = s, code = Object.values(st.codes)[0], family = game.familyOf(code.slice(0, 2)), H = game.LOOKS[family]?.high ?? 3.6, W = st.width / 2;
  const ring = game.outline(W, H).filter(([x]) => x > 0), top = Math.max(...ring.map((q) => q[1])), reach = Math.min(L.long, ((st.lanes[0].length - 1) / 2) * 6);
  const half = (y) => {
    for (let k = 1; k < ring.length; k++) { const [x0, y0] = ring[k - 1], [x1, y1] = ring[k]; if (y >= y0 && y <= y1) return x0 + ((x1 - x0) * (y - y0)) / (y1 - y0 || 1); }
    return 0;
  };
  // Where two levels lie one over the other, each track has its own height.
  const over = st.lanes.map((_, i) => (s.edges.find((e) => e.track === i)?.y ?? st.y) - st.y);
  const found = new Map();
  eachTriangle(s, {}, (t, ids, mesh) => {
    if (Math.max(t[0][1], t[1][1], t[2][1]) < 0.42 + Math.min(...over) || Math.min(t[0][1], t[1][1], t[2][1]) > top + Math.max(...over)) return;
    const vl = Math.min(t[0][2], t[1][2], t[2][2]), vh = Math.max(t[0][2], t[1][2], t[2][2]);
    if (!st.lanes.some((l) => vh > Math.min(...l) - W && vl < Math.max(...l) + W)) return;
    const long = Math.max(Math.hypot(...sub(t[0], t[1])), Math.hypot(...sub(t[1], t[2])), Math.hypot(...sub(t[0], t[2]))), n = Math.min(60, Math.max(2, Math.ceil(long / 0.3)));
    for (let a = 0; a <= n; a++) for (let b = 0; a + b <= n; b++) {
      const q = [0, 1, 2].map((m) => t[0][m] + ((t[1][m] - t[0][m]) * a) / n + ((t[2][m] - t[0][m]) * b) / n);
      if (Math.abs(q[0]) > reach) continue;
      let deep = -1;
      st.lanes.forEach((l, i) => {
        const y = q[1] - over[i];
        if (y >= 0.42 && y <= top - GIVE) deep = Math.max(deep, half(y) - Math.abs(q[2] - L.at(l, q[0])));
      });
      if (deep < GIVE) continue;
      const look = mesh.geometry.attributes.aPaint ? hex(mesh, ids[0]) : mesh.geometry.attributes.aGone ? 'board' : 'face';
      const g = found.get(look) ?? { what: look, size: 0, at: q };
      if (deep > g.size) Object.assign(g, { size: deep, at: q });
      found.set(look, g);
    }
  });
  return [...found.values()];
}

// ---------- signs ----------

const FRONT = 0.6; // metres before a sign in which nothing should be

// Signs, boards and adverts with something right in front of them. what: their size and what hides them, size: the part that is hidden (0 to 1).
// At a station below ground the houses over its stairs stand in one group, its rooms in another. Whoever walks sees only one of the two, so what
// stands in the other hides nothing.
function signs({ s }) {
  const tris = [], boards = [];
  eachTriangle(s, { glass: false }, (t, ids, mesh, k) => {
    tris.push({ p: t, e1: sub(t[1], t[0]), e2: sub(t[2], t[0]), look: hex(mesh, ids[0]), group: mesh.parent, lo: [0, 1, 2].map((m) => Math.min(t[0][m], t[1][m], t[2][m])), hi: [0, 1, 2].map((m) => Math.max(t[0][m], t[1][m], t[2][m])) });
    const { aPaint, uv } = mesh.geometry.attributes, { index } = mesh.geometry;
    if (aPaint || !uv || k % 6 || k + 3 >= index.count) return;
    const du = Math.abs(uv.getX(ids[1]) - uv.getX(ids[0])) + Math.abs(uv.getX(ids[2]) - uv.getX(ids[1])), dv = Math.abs(uv.getY(ids[2]) - uv.getY(ids[1])) + Math.abs(uv.getY(ids[1]) - uv.getY(ids[0]));
    if (du < 0.004 || dv < 0.004) return; // the dark back or side of a board
    const q = [...t, corner(s, mesh)(index.getX(k + 5))], n = cross(sub(t[1], t[0]), sub(t[2], t[0])), l = Math.hypot(...n);
    if (l >= 0.02) boards.push({ q, group: mesh.parent, n: n.map((m) => m / l), w: Math.hypot(...sub(t[1], t[0])), h: Math.hypot(...sub(t[2], t[1])) });
  });
  const found = [];
  for (const g of boards) {
    const corners = [...g.q, ...g.q.map((p) => p.map((v, m) => v + g.n[m] * FRONT))];
    const lo = [0, 1, 2].map((m) => Math.min(...corners.map((p) => p[m])) - 0.01), hi = [0, 1, 2].map((m) => Math.max(...corners.map((p) => p[m])) + 0.01);
    const close = tris.filter((t) => t.group === g.group && [0, 1, 2].every((m) => t.hi[m] >= lo[m] && t.lo[m] <= hi[m]));
    let hid = 0, all = 0;
    const by = {};
    for (let a = 0; a < 12; a++) for (let b = 0; b < 5; b++) { // 60 spots of the sign look straight ahead
      const x = (a + 0.5) / 12, y = (b + 0.5) / 5, o = [0, 1, 2].map((m) => (g.q[0][m] * (1 - x) + g.q[1][m] * x) * (1 - y) + (g.q[3][m] * (1 - x) + g.q[2][m] * x) * y + g.n[m] * 0.004);
      all++;
      let best = FRONT, who = null;
      for (const t of close) {
        const h = cross(g.n, t.e2), d = dot(t.e1, h);
        if (Math.abs(d) < 1e-9) continue;
        const f = 1 / d, r = sub(o, t.p[0]), u = f * dot(r, h);
        if (u < 0 || u > 1) continue;
        const c = cross(r, t.e1), v = f * dot(g.n, c);
        if (v < 0 || u + v > 1) continue;
        const e = f * dot(t.e2, c);
        if (e > 0 && e < best) [best, who] = [e, t.look];
      }
      if (who) { hid++; by[who] = (by[who] ?? 0) + 1; }
    }
    if (hid / all < 0.5) continue;
    const at = [0, 1, 2].map((k) => g.q.reduce((r, p) => r + p[k], 0) / 4);
    found.push({ what: `${g.w.toFixed(1)} x ${g.h.toFixed(1)} m behind ${Object.entries(by).sort((a, b) => b[1] - a[1])[0][0]}`, size: hid / all, at });
  }
  return found;
}

// ---------- walking ----------

const R = 0.32, TALL = 1.75, MARGIN = 0.36, STEP = 0.2, FLOOR = 1.05, CELL = 2, G = 0.5;

// Things that are drawn but that somebody walks through: walks over every floor that can be reached from the platforms.
// what: the colour of the thing, size: the number of places where one walks through it.
function walking({ s, game, world }) {
  const { st, L } = s, solids = world.solids, all = [...solids.extras];
  world.underground = st.kind === 'under';
  const W = (u, v) => [st.x + st.tx * u - st.tz * v, st.z + st.tz * u + st.tx * v], P = (x, z) => [(x - st.x) * st.tx + (z - st.z) * st.tz, (z - st.z) * st.tx - (x - st.x) * st.tz];
  const put = (map, k, v) => { const l = map.get(k); if (l) l.push(v); else map.set(k, [v]); };
  // Walls and floors in small boxes, so that each question is answered from a few pieces.
  const walls = new Map(), floors = new Map();
  const sort = (map, values, size, margin) => {
    for (let k = 0; k < values.length; k += size) {
      const w = values.subarray(k, k + size), xs = [w[0], w[size === 6 ? 2 : 3], w[size === 6 ? 0 : 6]], zs = [w[1], w[size === 6 ? 3 : 4], w[size === 6 ? 1 : 7]];
      for (let a = Math.floor((Math.min(...xs) - margin) / CELL); a <= Math.floor((Math.max(...xs) + margin) / CELL); a++) for (let b = Math.floor((Math.min(...zs) - margin) / CELL); b <= Math.floor((Math.max(...zs) + margin) / CELL); b++) put(map, a * 100003 + b, w);
    }
  };
  for (const e of all) {
    if (Math.abs(e.x - s.x) > e.r + 260 || Math.abs(e.z - s.z) > e.r + 260) continue;
    sort(walls, e.walls, 6, 0.6);
    sort(walls, e.thin, 6, 0.6); // posts and rails: they stop people, too
    sort(floors, e.floors, 9, 0.1);
  }
  const boxes = new Map(), none = new Float64Array(0);
  const join = (l) => { if (!l) return none; const o = new Float64Array(l.reduce((n, w) => n + w.length, 0)); let n = 0; for (const w of l) { o.set(w, n); n += w.length; } return o; };
  const here = (x, z) => {
    const a = Math.floor(x / CELL), b = Math.floor(z / CELL), k = a * 100003 + b;
    let q = boxes.get(k);
    if (!q) boxes.set(k, (q = new Set([{ x: (a + 0.5) * CELL, z: (b + 0.5) * CELL, r: CELL, walls: join(walls.get(k)), thin: none, floors: join(floors.get(k)), over: none, on: true, since: 0 }])));
    solids.extras = q;
  };
  // What is drawn, only pieces that stand upright or lie at a slope. y here is over the sea, as for the walls and floors.
  const drawn = new Map();
  eachTriangle(s, {}, (t, ids, mesh) => {
    if (mesh.visible === false) return;
    for (const c of t) c[1] += st.y;
    const lo = [0, 1, 2].map((m) => Math.min(t[0][m], t[1][m], t[2][m])), hi = [0, 1, 2].map((m) => Math.max(t[0][m], t[1][m], t[2][m]));
    if (hi[1] - lo[1] < 0.03) return;
    const paint = mesh.geometry.attributes.aPaint, q = { t, lo, hi, look: paint ? hex(mesh, ids[0]) : 'board' };
    for (let a = Math.floor((lo[0] - 0.6) / G); a <= Math.floor((hi[0] + 0.6) / G); a++) for (let b = Math.floor((lo[2] - 0.6) / G); b <= Math.floor((hi[2] + 0.6) / G); b++) put(drawn, a * 100003 + b, q);
  });
  // Does a level line from (u, v) by (du, dv) at a height go through something drawn?
  const crosses = (u, y, v, du, dv) => {
    const l = drawn.get(Math.floor(u / G) * 100003 + Math.floor(v / G));
    if (!l) return null;
    let best = 1, who = null;
    for (const q of l) {
      if (q.lo[1] > y || q.hi[1] < y) continue;
      const [A, B, C] = q.t, e1 = sub(B, A), e2 = sub(C, A), h = [-dv * e2[1], dv * e2[0] - du * e2[2], du * e2[1]], d = dot(e1, h);
      if (Math.abs(d) < 1e-10) continue;
      const r = [u - A[0], y - A[1], v - A[2]], f = 1 / d, a = f * dot(r, h);
      if (a < 0 || a > 1) continue;
      const c = cross(r, e1), b = f * (du * c[0] + dv * c[2]);
      if (b < 0 || a + b > 1) continue;
      const w = f * dot(e2, c);
      if (w >= 0 && w <= best) [best, who] = [w, q.look];
    }
    return who;
  };
  // Nobody stands over the edge of a platform.
  const edge = (u, v, y) => {
    if (Math.abs(u) > L.long + 0.5) return v;
    for (const [n, p] of L.platforms.entries()) {
      if (Math.abs(y - (st.stacked ? st.ys[n] : st.y) - FLOOR) > 0.35) continue;
      if (p.edges[0] >= 0) { const gap = v - p.a(u); if (gap <= MARGIN && gap >= -1.6) v = p.a(u) + MARGIN; }
      if (p.edges[1] >= 0) { const gap = p.b(u) - v; if (gap <= MARGIN && gap >= -1.6) v = p.b(u) - MARGIN; }
    }
    return v;
  };
  const seen = new Set(), list = [], through = [];
  const start = (u, v, y) => {
    const [x, z] = W(u, v);
    here(x, z);
    const p = solids.push(x, z, R, y + 0.45, y + TALL), f = solids.floor(p.x, p.z, y, 0.6);
    if (f === -Infinity || Math.abs(f - y) > 0.6) return;
    const [a, b] = P(p.x, p.z);
    list.push([Math.round(a / STEP), Math.round(b / STEP), f, 0, a, b]);
  };
  for (const [n, p] of L.platforms.entries()) for (const u of [-34, -29, 29, 34, 4 - L.long, L.long - 4]) if (!L.stairs.some((q) => u > Math.min(q.u0, q.u1) - 1 && u < Math.max(q.u0, q.u1) + 1)) start(u, (p.a(u) + p.b(u)) / 2, (st.stacked ? st.ys[n] : st.y) + FLOOR);
  for (let n = 0; n < list.length && n < 400000; n++) {
    const [a, b, y, road, pu, pv, hit] = list[n], key = `${a},${b},${Math.round(y / 0.8)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const u = a * STEP, v = b * STEP;
    if (!road && !hit) for (const h of [0.55, 0.95, 1.35]) {
      const g = crosses(pu - 0.1, y + h, pv, 0.2, 0) ?? crosses(pu, y + h, pv - 0.1, 0, 0.2);
      if (g) { through.push([pu, y - st.y + h, pv, g]); break; }
    }
    for (const [da, db] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nu = u + da * STEP, nv = v + db * STEP, [x, z] = W(nu, nv);
      here(x, z);
      const p = solids.push(x, z, R, y + 0.45, y + TALL);
      if (p.hit && Math.hypot(p.x - x, p.z - z) > 0.12) continue;
      const [qu, qv] = P(p.x, p.z), kept = edge(qu, qv, y);
      if (Math.abs(kept - nv) > 0.13) continue;
      const [fx, fz] = W(qu, kept), f = solids.floor(fx, fz, y, 0.55);
      if (f === -Infinity || f < y - 0.7) continue;
      const street = Math.abs(f - game.terrain.at(fx, fz)) < 0.06 && st.kind !== 'under' ? road + 1 : 0; // only a few steps on the street
      if (street > 8) continue;
      list.push([a + da, b + db, f, street, qu, kept, p.hit]);
    }
  }
  solids.extras = new Set(all);
  // Places close to each other are one thing.
  const groups = [];
  for (const q of through.sort((p, q) => p[3].localeCompare(q[3]) || p[0] - q[0] || p[2] - q[2])) {
    let g = groups.find((o) => o.what === q[3] && Math.abs(o.last[0] - q[0]) < 0.9 && Math.abs(o.last[1] - q[1]) < 1.2 && Math.abs(o.last[2] - q[2]) < 0.9);
    if (!g) groups.push((g = { what: q[3], size: 0, at: q.slice(0, 3) }));
    g.size++;
    g.last = q;
  }
  return groups.map(({ what, size, at }) => ({ what, size, at }));
}

// ---------- houses ----------

const inRing = (r, x, z) => {
  let c = false;
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if (r[i + 1] > z !== r[j + 1] > z && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) c = !c;
  return c;
};
const deepIn = (r, x, z) => {
  let d = Infinity;
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
    const ax = r[j], az = r[j + 1], dx = r[i] - ax, dz = r[i + 1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    d = Math.min(d, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return d;
};

// Parts of a station inside a building of the map. what: the style and height of the building, size: metres into it.
function houses({ s, game }) {
  const { st } = s, list = [], FAR = 130;
  if (st.kind === 'under') return [];
  for (let tx = Math.floor((s.x - FAR - 160) / 1000); tx <= Math.floor((s.x + FAR + 160) / 1000); tx++) for (let tz = Math.floor((s.z - FAR - 160) / 1000); tz <= Math.floor((s.z + FAR + 160) / 1000); tz++) {
    const t = game.tile(tx, tz);
    for (const b of t?.buildings ?? []) {
      const put = (r) => Float64Array.from(r, (v, k) => v + (k % 2 ? t.oz : t.ox)), rings = b.rings.map(put), o = rings[0], whole = b.whole ? put(b.whole) : o;
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, low = Infinity, high = -Infinity;
      for (let k = 0; k < o.length; k += 2) { x0 = Math.min(x0, o[k]); x1 = Math.max(x1, o[k]); z0 = Math.min(z0, o[k + 1]); z1 = Math.max(z1, o[k + 1]); }
      for (let k = 0; k < whole.length; k += 2) { const g = game.terrain.at(whole[k], whole[k + 1]); low = Math.min(low, g); high = Math.max(high, g); }
      if (x0 > s.x + FAR || x1 < s.x - FAR || z0 > s.z + FAR || z1 < s.z - FAR) continue;
      const floor = (low + high) / 2; // as in src/world/buildings.js. from, to: where a way on foot goes through it, `through` in shared/stations.js
      list.push({ rings, x0, x1, z0, z1, top: b.to ?? floor + b.h, bottom: b.from ?? (b.min <= 0 ? low - 0.5 : floor + b.min), h: b.h, n: 0, deep: 0, sum: [0, 0, 0] });
    }
  }
  if (!list.length) return [];
  eachTriangle(s, { doors: true }, (t) => {
    const w = t.map(([u, y, v]) => [s.x + st.tx * u - st.tz * v, st.y + y, s.z + st.tz * u + st.tx * v]);
    const lo = [0, 1, 2].map((m) => Math.min(w[0][m], w[1][m], w[2][m])), hi = [0, 1, 2].map((m) => Math.max(w[0][m], w[1][m], w[2][m]));
    const close = list.filter((h) => h.x0 < hi[0] && h.x1 > lo[0] && h.z0 < hi[2] && h.z1 > lo[2] && h.top > lo[1] && h.bottom < hi[1]);
    if (!close.length) return;
    const n = Math.min(80, Math.max(1, Math.ceil(Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 0.7)));
    for (let a = 0; a <= n; a++) for (let b = 0; a + b <= n; b++) {
      const q = [0, 1, 2].map((m) => w[0][m] + ((w[1][m] - w[0][m]) * a) / n + ((w[2][m] - w[0][m]) * b) / n);
      if (q[1] < game.terrain.at(q[0], q[2]) + 0.4) continue;
      for (const h of close) {
        if (q[1] < h.bottom + 0.2 || q[1] > h.top - 0.2 || q[0] < h.x0 || q[0] > h.x1 || q[2] < h.z0 || q[2] > h.z1) continue;
        if (!h.rings.reduce((in_, r) => in_ !== inRing(r, q[0], q[2]), false)) continue;
        const deep = Math.min(...h.rings.map((r) => deepIn(r, q[0], q[2])));
        if (deep < 0.3) continue;
        h.n++; h.deep = Math.max(h.deep, deep);
        const dx = q[0] - s.x, dz = q[2] - s.z;
        [dx * st.tx + dz * st.tz, q[1] - st.y, dz * st.tx - dx * st.tz].forEach((v, k) => { h.sum[k] += v; });
      }
    }
  });
  return list.filter((h) => h.n > 2).map((h) => ({ what: `a building ${Math.round(h.h)} m high`, size: h.deep, at: h.sum.map((v) => v / h.n) }));
}

// ---------- stairs ----------

function hit(o, d, [A, B, C]) {
  const e1 = sub(B, A), e2 = sub(C, A), h = cross(d, e2), det = dot(e1, h);
  if (Math.abs(det) < 1e-9) return false;
  const f = 1 / det, r = sub(o, A), u = f * dot(r, h);
  if (u < 0 || u > 1) return false;
  const q = cross(r, e1), v = f * dot(d, q);
  if (v < 0 || u + v > 1) return false;
  const t = f * dot(e2, q);
  return t > 0.001 && t < 0.999;
}

// Something across the head of the stairs to the street. what: the exit, size: how many of 33 rays it stops.
function stairs({ s, game }) {
  const { st, L, exits } = s, EXIT = game.EXIT;
  if (st.kind === 'under') return [];
  const y = L.hall.y, tris = [], found = [];
  eachTriangle(s, { doors: true }, (t) => tris.push(t));
  for (const e of exits) {
    if (!e.shape || e.drop < 0.4) continue;
    const [a, c] = e.shape.step, [u, v] = e.shape.top; // the head of the stairs and the way they lead
    let rays = 0;
    for (let q = -EXIT / 2 + 0.45; q <= EXIT / 2 - 0.45; q += 0.23) for (const h of [0.2, 0.5, 0.8]) { // from 0.9 m before the head to 0.9 m behind it
      const from = [u - a * 0.9 - c * q, y + h, v - c * 0.9 + a * q], way = [a * 1.8, 0, c * 1.8];
      if (tris.some((t) => hit(from, way, t))) rays++;
    }
    if (rays > 3) found.push({ what: `exit ${e.name}`, size: rays, at: [u, y, v] }); // up to three are a post or a rail at the edge
  }
  return found;
}

// look(context) gets { s: the station, world, stations, game }. plain: in the simple city. unit: of the size.
export const CHECKS = {
  flicker: { title: 'Faces in one plane that flicker', look: faces, unit: 'm²' },
  simple: { title: 'Faces in one plane that flicker in the simple city of weak devices', look: faces, plain: true, unit: 'm²' },
  loose: { title: 'Parts that touch nothing', look: loose, unit: 'pieces' },
  trains: { title: 'Parts that a train goes through', look: trains, unit: 'm deep' },
  signs: { title: 'Signs with something in front of them', look: signs, unit: 'hidden' },
  walking: { title: 'Things that people walk through', look: walking, unit: 'places' },
  houses: { title: 'Parts of stations inside a building of the map', look: houses, unit: 'm deep' },
  stairs: { title: 'Something across the head of the stairs to the street', look: stairs, unit: 'of 33 rays' },
};
