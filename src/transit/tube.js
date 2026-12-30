// The round tube of a tunnel, for those who draw it (track.js) and those who draw what it begins at (stations.js). v: metres to the right of the middle of the track,
// y: metres over its rails.

export const DECK = -0.35; // top of the concrete, below the top of the rails
export const BED = 1.7; // from the middle of a track to the edge of its bed in a tube, whose round wall begins there. A wider bed comes out through it and is seen from other tunnels
export const TOP = 1.95 + 2.805; // the highest place of its wall, and its middle is 1.95 m over the rails
export const SHELL = 2.95; // somewhat more than half as wide as the tube: what closes it all reaches so far to both sides
const FOOT = -0.95, STEPS = 10; // the angle at which the wall begins on the right, and from there over the top to the left in so many steps

// Where its wall is at an angle. nb: how far to the right another track lies beside this one, 0 for none. Where the two are nearer than their tubes are wide, each has a
// wall of its own just before the middle.
export function tubeWall(angle, nb = 0) {
  return [beforeTwin(Math.cos(angle) * 2.75, nb, 0.1), Math.max(DECK - 0.05, 1.95 + Math.sin(angle) * (TOP - 1.95))];
}
export const beforeTwin = (v, nb, room) => (nb > 0 ? Math.min(v, nb / 2 - room) : nb < 0 ? Math.max(v, nb / 2 + room) : v);

// Its corners as it is drawn, from its foot on the right over its top to its foot on the left.
export const ringOf = (nb) => Array.from({ length: STEPS + 1 }, (_, q) => tubeWall(FOOT + (q / STEPS) * (Math.PI - 2 * FOOT), nb));

// The place where a tube begins at the end of a square room: what is left of the wall there round the opening, from v0 to v1 and from y0 to y1, as pieces with four corners.
// The opening is a little smaller than the tube, or a gap would show where the track lies some centimetres beside its place in the room.
const SMALLER = 0.955, HALF = ringOf(0).slice(0, STEPS / 2 + 1).map(([v, y]) => [v * SMALLER, 1.95 + (y - 1.95) * SMALLER]); // from its foot on the right to its top
const WIDEST = HALF.reduce((k, [v], q) => (v > HALF[k][0] ? q : k), 0), LOW = HALF.slice(0, WIDEST + 1), HIGH = HALF.slice(WIDEST).reverse();
const along = (list, v) => {
  const i = Math.max(1, list.findIndex((p) => p[0] >= v - 1e-9)), [a, b] = [list[i - 1], list[i]];
  return a[1] + ((b[1] - a[1]) * (v - a[0])) / (b[0] - a[0]);
};
export function wallRound(v0, v1, y0, y1) {
  const out = [], edges = [v0, ...HALF.flatMap(([v]) => [-v, v]).filter((v) => v > v0 + 1e-6 && v < v1 - 1e-6), v1].sort((a, b) => a - b);
  for (let k = 1; k < edges.length; k++) {
    const [a, b] = [edges[k - 1], edges[k]], [p, q] = [Math.abs(a), Math.abs(b)], far = Math.max(p, q);
    if (b - a < 1e-6) continue;
    const piece = (la, lb, ha, hb) => out.push([[a, la], [b, lb], [b, hb], [a, ha]]);
    if (far > HALF[WIDEST][0] + 1e-6) piece(y0, y0, y1, y1);
    else {
      if (far > HALF[0][0] + 1e-6) piece(y0, y0, along(LOW, p), along(LOW, q));
      piece(along(HIGH, p), along(HIGH, q), y1, y1);
    }
  }
  return out;
}
