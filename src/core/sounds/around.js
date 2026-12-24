// What is around you, as far as the ears care: how near the big roads are, how green it is and
// what you are walking on. Looked at twice a second.

const WEIGHT = [1, 0.9, 0.75, 0.55, 0.4, 0.17, 0.07]; // road classes, motorway to service road
const FAR = 220;

export class Around {
  constructor() {
    this.road = 0; // 0 no road near, 1 beside a highway
    this.green = 0; // 0 bare streets, 1 among many trees
    this.near = Infinity; // metres to the nearest road you would hear a car on
    this.side = 1; // which side of you that road is: -1 left, 1 right
    this.tiles = [null, null, null, null];
  }

  look(world, x, y, z, yaw) {
    const { tiles } = this;
    let n = 0;
    for (let k = 0; k < 4; k++) {
      const t = world?.tileAt?.(x + (k & 1 ? 110 : -110), z + (k & 2 ? 110 : -110));
      if (!t) continue;
      let seen = false;
      for (let i = 0; i < n; i++) if (tiles[i] === t) seen = true;
      if (!seen) tiles[n++] = t;
    }
    let sum = 0, best = Infinity, bx = 0, bz = 0, trees = 0;
    for (let k = 0; k < n; k++) {
      const t = tiles[k];
      const g = t.graph;
      if (g) {
        const { edges, pts } = g;
        for (let e = 0; e < edges.length; e += 9) {
          const weight = WEIGHT[edges[e + 2]] ?? 0;
          const first = edges[e + 7], count = edges[e + 8];
          for (let i = 1; i < count; i++) {
            const p = (first + i) * 3;
            const x0 = pts[p - 3] - x, z0 = pts[p - 2] - z, dx = pts[p] - x - x0, dz = pts[p + 1] - z - z0;
            if ((x0 > FAR && x0 + dx > FAR) || (x0 < -FAR && x0 + dx < -FAR) || (z0 > FAR && z0 + dz > FAR) || (z0 < -FAR && z0 + dz < -FAR)) continue;
            const length = Math.hypot(dx, dz);
            const pieces = Math.ceil(length / 40) || 1;
            const up = pts[p + 2] - y;
            for (let j = 0; j < pieces; j++) {
              const u = (j + 0.5) / pieces;
              const d2 = (x0 + dx * u) ** 2 + (z0 + dz * u) ** 2 + up * up;
              sum += (weight * (length / pieces)) / 40 / (1 + d2 / 800);
              if (d2 < best && edges[e + 2] < 6) {
                best = d2;
                bx = x0 + dx * u;
                bz = z0 + dz * u;
              }
            }
          }
        }
      }
      if (t.trees) {
        for (let type = 0; type < t.trees.length; type++) {
          const rows = t.trees[type];
          for (let i = 0; i < rows.length; i += 6) {
            const dx = rows[i] + t.ox - x, dz = rows[i + 2] + t.oz - z;
            if (dx * dx + dz * dz < 3600) trees++;
          }
        }
      }
    }
    for (let k = 0; k < 4; k++) tiles[k] = null; // do not hold on to tiles that are dropped
    this.road = 1 - Math.exp(-0.62 * sum);
    this.green = Math.max(0, Math.min(1, (trees - 12) / 80));
    this.near = Math.sqrt(best);
    this.side = bx * Math.cos(yaw) - bz * Math.sin(yaw) < 0 ? -1 : 1;
  }

  // Is there grass under this point?
  lawn(world, x, z) {
    const t = world?.tileAt?.(x, z);
    if (!t?.lawn) return false;
    return t.lawn[Math.floor((z - t.oz) / 2) * 500 + Math.floor((x - t.ox) / 2)] > 100;
  }
}
