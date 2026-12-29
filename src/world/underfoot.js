// What the shoes stand on where a street, a station or a landmark has drawn it: the ground that it lays itself (paving, kerb stones, a low step) and the steps of
// its stairs. Their files only draw that, and here it is found in what they have drawn. So the shoes stand on what one sees, and no file has to tell it or can
// forget it. See raised and steps in solids.js.

const LEVEL = 0.96; // how much a piece looks up, 1 is level
const HIGH = 0.36; // metres over the land, on average: what is higher is no ground but a bench
const AREA = 0.4, WIDE = 0.2; // square metres and metres: nobody stands on what is smaller, such as a lamp in the ground, or narrower, such as the rim of a low wall
const STONE = 0.1, FLAT = 0.2; // but a kerb stone can be so narrow, and it is not higher than this over the land
const SLOPE = 0.985; // a floor that looks up less than this has steps, 10 degrees
const BELOW = 0.16, ABOVE = 0.4, PAST = 0.3; // metres: so far from such a floor, and past its ends, its steps are drawn
const CELL = 2; // metres, to find the slope at a place

// The slopes among the floors by place: which[cell] gives the corners a, b and c of each and its height, x * u + z * v + w.
function slopes(floors) {
  const which = new Map();
  for (let i = 0; i < floors.length; i += 9) {
    let [ax, az, ay, bx, bz, by, cx, cz, cy] = floors.slice(i, i + 9);
    let up = (bx - ax) * (cz - az) - (bz - az) * (cx - ax);
    const u = ((by - ay) * (cz - az) - (bz - az) * (cy - ay)) / up, v = ((bx - ax) * (cy - ay) - (by - ay) * (cx - ax)) / up;
    const level = 1 / Math.hypot(1, u, v);
    if (!(level < SLOPE && level > 0.5)) continue;
    if (up < 0) [bx, bz, cx, cz] = [cx, cz, bx, bz];
    const t = { a: [ax, az, bx, bz, cx, cz], u, v, w: ay - ax * u - az * v };
    for (let p = Math.floor((Math.min(ax, bx, cx) - PAST) / CELL); p * CELL < Math.max(ax, bx, cx) + PAST; p++) {
      for (let q = Math.floor((Math.min(az, bz, cz) - PAST) / CELL); q * CELL < Math.max(az, bz, cz) + PAST; q++) {
        const key = p * 1e5 + q;
        if (!which.has(key)) which.set(key, []);
        which.get(key).push(t);
      }
    }
  }
  return which;
}

// Is a level piece at a place a step of one of these slopes?
function isStep(which, x, y, z) {
  const list = which.get(Math.floor(x / CELL) * 1e5 + Math.floor(z / CELL));
  if (!list) return false;
  for (const { a, u, v, w } of list) {
    const over = y - (x * u + z * v + w);
    if (over < -BELOW || over > ABOVE) continue;
    let near = true;
    for (let k = 0; k < 6 && near; k += 2) {
      const n = (k + 2) % 6, dx = a[n] - a[k], dz = a[n + 1] - a[k + 1];
      near = dx * (z - a[k + 1]) - dz * (x - a[k]) > -PAST * Math.hypot(dx, dz);
    }
    if (near) return true;
  }
  return false;
}

// shape: a Build. x, y, z: where its places count from. land(x, z): how high the land is, if it lays ground there. floors: what people walk on there, triangles as
// in Solids.add(). Gives { raised, steps }, two more such lists. In pieces, see core/chores.js.
export function* underfoot({ pos, idx }, x, y, z, { land = null, floors = [], high = HIGH }) {
  const raised = [], steps = [], patches = [], owner = new Map(), which = slopes(floors); // owner: corner -> the patch it belongs to
  if (!land && !which.size) return { raised, steps };
  const home = (p) => { while (p.into) p = p.into; return p; };
  const put = (list, i) => { for (let k = i; k < i + 3; k++) list.push(x + pos[idx[k] * 3], z + pos[idx[k] * 3 + 2], y + pos[idx[k] * 3 + 1]); };
  for (let i = 0; i < idx.length; i += 3) {
    if (i % 30000 === 29997) yield;
    const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3;
    const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
    const twice = uz * vx - ux * vz; // twice its area, seen from above
    if (twice < 1e-4 || twice < LEVEL * Math.hypot(uy * vz - uz * vy, twice, ux * vy - uy * vx)) continue;
    const px = x + (pos[a] + pos[b] + pos[c]) / 3, py = y + (pos[a + 1] + pos[b + 1] + pos[c + 1]) / 3, pz = z + (pos[a + 2] + pos[b + 2] + pos[c + 2]) / 3;
    if (which.size && isStep(which, px, py, pz)) {
      put(steps, i);
      continue;
    }
    if (!land) continue;
    const over = py - land(px, pz);
    if (over < -1 || over > high + 1) continue;
    // What hangs together at its corners is one patch: big paving is laid in small pieces.
    let mine = null;
    for (const p of [a, b, c]) {
      const key = `${Math.round(pos[p] * 50)} ${Math.round(pos[p + 1] * 50)} ${Math.round(pos[p + 2] * 50)}`, other = owner.get(key) && home(owner.get(key));
      if (!mine) mine = other ?? { area: 0, sum: 0, x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity, list: [], into: null };
      else if (other && other !== mine) {
        const [from, to] = other.list.length > mine.list.length ? [mine, other] : [other, mine];
        for (const k of from.list) to.list.push(k);
        Object.assign(to, { area: to.area + from.area, sum: to.sum + from.sum, x0: Math.min(to.x0, from.x0), x1: Math.max(to.x1, from.x1), z0: Math.min(to.z0, from.z0), z1: Math.max(to.z1, from.z1) });
        from.into = to;
        mine = to;
      }
      owner.set(key, mine);
      mine.x0 = Math.min(mine.x0, pos[p]);
      mine.x1 = Math.max(mine.x1, pos[p]);
      mine.z0 = Math.min(mine.z0, pos[p + 2]);
      mine.z1 = Math.max(mine.z1, pos[p + 2]);
    }
    if (!mine.list.length) patches.push(mine);
    mine.list.push(i);
    mine.area += twice / 2;
    mine.sum += (over * twice) / 2;
  }
  yield;
  for (const { into, area, sum, x0, x1, z0, z1, list } of patches) {
    const wide = sum <= FLAT * area ? STONE : WIDE;
    if (!into && area >= AREA && area >= wide * Math.hypot(x1 - x0, z1 - z0) && sum <= high * area) for (const i of list) put(raised, i);
  }
  return { raised, steps };
}
