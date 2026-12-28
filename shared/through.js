// Buildings of the map that a way on foot leads through are cut open there. In place of such a building stand its pieces: what is
// beside the way, before and behind it, below its floor and above its roof. They are as high as the whole building and look like it.

const LEAST = 0.05; // square metres: smaller pieces are left out

const area = (r) => {
  let sum = 0;
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) sum += r[j] * r[i + 1] - r[i] * r[j + 1];
  return Math.abs(sum) / 2;
};

// The part of an outline where a x + b z <= c.
function clip(ring, a, b, c) {
  const out = [], away = (i) => a * ring[i] + b * ring[i + 1] - c;
  for (let i = 0; i < ring.length; i += 2) {
    const k = (i + 2) % ring.length, d = away(i), e = away(k);
    if (d <= 0) out.push(ring[i], ring[i + 1]);
    if (d < 0 ? e > 0 : d > 0 && e < 0) out.push(ring[i] + ((ring[k] - ring[i]) * d) / (d - e), ring[i + 1] + ((ring[k + 1] - ring[i + 1]) * d) / (d - e));
  }
  return out;
}

// ways: [x, z, x, z, half, low, high]: from where to where in the world, half as wide as the way is, and the heights between which
// the building is open. The pieces say where they come from: whole, the outline of all of it, and up to which height (to) or from
// which height on (from) they stand, if not from the ground up to the roof.
export function through(tile, ways) {
  for (const [x0, z0, x1, z1, half, low, high] of ways) {
    const l = Math.hypot(x1 - x0, z1 - z0), tx = (x1 - x0) / l, tz = (z1 - z0) / l, x = x0 - tile.ox, z = z0 - tile.oz;
    const along = x * tx + z * tz, across = z * tx - x * tz;
    tile.buildings = tile.buildings.flatMap((b) => {
      const cut = (...cuts) => b.rings.map((r) => cuts.reduce((ring, c) => clip(ring, ...c), r)), part = (...cuts) => cut(...cuts).filter((r) => r.length >= 6 && area(r) > LEAST);
      const left = [-tz, tx, across - half], right = [tz, -tx, -across - half], beside = [[-tz, tx, across + half], [tz, -tx, half - across]];
      const before = [tx, tz, along], behind = [-tx, -tz, -along - l], between = [[-tx, -tz, -along], [tx, tz, along + l]];
      const inner = part(...beside, ...between);
      // Also a sliver that an earlier way has left is cut: it would stand across this one like a wall.
      if (!cut(...beside, ...between).some((r) => r.length >= 6 && area(r) > 1e-4)) return [b];
      const whole = b.whole ?? b.rings[0], piece = (rings, more = {}) => (rings.length ? [{ ...b, ...more, whole, rings: rings.map((r) => Float32Array.from(r)) }] : []);
      return [...piece(part(left)), ...piece(part(right)), ...piece(part(...beside, before)), ...piece(part(...beside, behind)),
        ...(low > (b.from ?? -Infinity) ? piece(inner, { to: Math.min(low, b.to ?? Infinity) }) : []), ...(high < (b.to ?? Infinity) ? piece(inner, { from: Math.max(high, b.from ?? -Infinity) }) : [])];
    });
  }
}
