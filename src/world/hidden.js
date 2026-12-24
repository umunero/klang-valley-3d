// Finds the walls of houses that nobody can ever see: those between two houses, and those that lie exactly on the
// wall of a higher house. That is about a quarter of all walls. Without them there is less to draw, and no two walls
// fight for the same place in the picture. The map also has houses that stand completely inside another one.

const CLOSE = 0.08; // metres. The map knows places to 0.1 m.

// houses: { rings, top, peak, bottom, grounded } of one tile, only those that are drawn. top: of the walls, peak: of the
// roof. Gives a 1 for each hidden house, and for each hidden wall: those of house i begin at from[i], ring after ring.
export function hidden(houses) {
  const n = houses.length, from = new Uint32Array(n + 1);
  houses.forEach(({ rings }, i) => (from[i + 1] = rings.reduce((k, r) => k + r.length / 2, from[i])));
  const list = () => new Float32Array(from[n]), box = () => new Float32Array(n);
  const x = list(), z = list(), ux = list(), uz = list(), len = list(); // where each wall starts, its direction and length
  const west = box().fill(Infinity), east = box().fill(-Infinity), north = box().fill(Infinity), south = box().fill(-Infinity);
  houses.forEach(({ rings }, i) => {
    let w = from[i];
    for (const r of rings) {
      for (let k = 0; k < r.length; k += 2, w++) {
        const next = (k + 2) % r.length, dx = r[next] - r[k], dz = r[next + 1] - r[k + 1], l = Math.hypot(dx, dz);
        x[w] = r[k];
        z[w] = r[k + 1];
        len[w] = l;
        ux[w] = dx / (l || 1);
        uz[w] = dz / (l || 1);
        west[i] = Math.min(west[i], x[w]);
        east[i] = Math.max(east[i], x[w]);
        north[i] = Math.min(north[i], z[w]);
        south[i] = Math.max(south[i], z[w]);
      }
    }
  });
  const house = new Uint8Array(n), wall = new Uint8Array(from[n]);

  // Is this place inside house a, or on its wall?
  const holds = (a, px, pz) => {
    const r = houses[a].rings[0];
    let hit = false;
    for (let i = 0, j = r.length - 2, w = from[a]; i < r.length; j = i, i += 2, w++) {
      if (r[i + 1] > pz !== r[j + 1] > pz && px < ((r[j] - r[i]) * (pz - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) hit = !hit;
      const dx = px - x[w], dz = pz - z[w], along = Math.max(0, Math.min(len[w], dx * ux[w] + dz * uz[w]));
      if (Math.hypot(dx - ux[w] * along, dz - uz[w] * along) < CLOSE) return true;
    }
    return hit;
  };
  // Does house b stand completely inside house a? Then it goes as a whole.
  const swallow = (a, b) => {
    const p = houses[a], q = houses[b];
    if (house[a] || p.top < q.peak || p.rings.length > 1 || (!p.grounded && p.bottom > q.bottom)) return;
    if (west[b] < west[a] - CLOSE || east[b] > east[a] + CLOSE || north[b] < north[a] - CLOSE || south[b] > south[a] + CLOSE) return;
    for (let w = from[b]; w < from[b + 1]; w++) {
      for (let k = 0, parts = Math.ceil(len[w] / 2); k < parts; k++) {
        const along = (len[w] * k) / parts;
        if (!holds(a, x[w] + ux[w] * along, z[w] + uz[w] * along)) return;
      }
    }
    house[b] = 1;
  };

  // Which walls of house b does house a hide?
  const hide = (a, b) => {
    const p = houses[a], q = houses[b];
    if (house[a] || house[b] || (!p.grounded && p.bottom > q.bottom)) return;
    const higher = p.top > q.top || (p.top === q.top && a < b), behind = p.top > q.top - 0.05;
    if (!behind) return;
    const w0 = west[a] - CLOSE, w1 = east[a] + CLOSE, n0 = north[a] - CLOSE, n1 = south[a] + CLOSE;
    for (let v = from[b]; v < from[b + 1]; v++) {
      const xa = x[v], za = z[v], xb = xa + ux[v] * len[v], zb = za + uz[v] * len[v];
      if (wall[v] || xa < w0 || xa > w1 || xb < w0 || xb > w1 || za < n0 || za > n1 || zb < n0 || zb > n1) continue;
      for (let e = from[a]; e < from[a + 1]; e++) {
        // Walls look to one side: the same way as this one, or towards it if a is the house next door.
        const turn = ux[v] * ux[e] + uz[v] * uz[e];
        if (Math.abs(turn) < 0.9 || (turn > 0 && !higher)) continue;
        const da = xa - x[e], db = za - z[e], dc = xb - x[e], dd = zb - z[e];
        if (Math.abs(da * uz[e] - db * ux[e]) > CLOSE || Math.abs(dc * uz[e] - dd * ux[e]) > CLOSE) continue;
        const s = da * ux[e] + db * uz[e], t = dc * ux[e] + dd * uz[e];
        if (Math.min(s, t) < -CLOSE || Math.max(s, t) > len[e] + CLOSE) continue;
        wall[v] = 1;
        break;
      }
    }
  };

  // Only houses that touch each other
  const order = Array.from(west.keys()).sort((a, b) => west[a] - west[b]), pairs = [];
  for (let i = 0; i < n; i++) {
    const a = order[i];
    for (let k = i + 1; k < n && west[order[k]] < east[a] + CLOSE; k++) {
      const b = order[k];
      if (north[b] < south[a] + CLOSE && north[a] < south[b] + CLOSE) pairs.push([a, b], [b, a]);
    }
  }
  for (const [a, b] of pairs) swallow(a, b);
  for (const [a, b] of pairs) hide(a, b);
  return { from, house, wall };
}
