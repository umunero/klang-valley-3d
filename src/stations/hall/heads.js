// What lies between the glass walls of an entrance in the street whose stairs and escalators go on down to the hall in one piece, see climb.js: the level floor
// before their heads, low walls of granite around the openings, and over the end of their ceiling a white wall that says where they lead. x runs down the stairs,
// z to the right, y = 0 is the level floor, as in crystal() in ../parts.js. Nothing here needs three.js.

import { KIND } from '../../world/build.js';
import { GRANITE, YELLOW, boardAcross } from '../parts.js';
import { openingsOf } from './climb.js';

const LOW = 0.95, LEDGE = 0.4, THICK = 0.2; // the walls around the openings: how high, how high it is behind them (a little less than the foot of the glass), how thick
const FILL = 0.3; // metres: a gap so narrow between two openings, or beside one, is a wall as a whole
const HIGH = 2.7; // the white wall
const HOLD = 3; // up to here nobody jumps over them. The camera looks past that
const LAP = 0.002; // the pieces of the floor reach over each other, or one could see through the joints

const SILL = 0.3, RISER = 0.13, GOING = 0.35, SUNK = 0.02; // metres, the steps before the door: how deep the upper one is, how high and how deep the next, and so far they reach into the ground

// Of a flat piece, or a line, the part over the ground. Its corners: { x, z, over }, over: how far each is over the ground.
const dry = (ring) => ring.flatMap((p, i) => {
  const q = ring[(i + 1) % ring.length], k = p.over / (p.over - q.over), more = (p.over > 0) !== (q.over > 0) ? [{ x: p.x + (q.x - p.x) * k, z: p.z + (q.z - p.z) * k, over: 0 }] : [];
  return p.over > 0 ? [p, ...more] : more;
});

// The steps of granite from the street up to the level floor of a house: one, and before it a second where the street lies lower than that. x0, w: as in heads().
// They end at the ground: it is drawn a little farther from the camera than it is (uPush in world/materials.js), so what lies just below it would show.
export function stoop({ b, floor, high }, { x0, w }) {
  const half = w - 0.05, out = x0 - SILL, n = Math.ceil(half / 0.3);
  b.use(GRANITE, KIND.tile, { night: 0.35 });
  for (const [front, back, y] of [[out, x0, 0], [out - GOING, out, -RISER]]) {
    const corner = (x, z) => ({ x, z, over: y - high(x, z) });
    const side = ([p, q]) => q && b.face([[p.x, y - p.over - SUNK, p.z], [q.x, y - q.over - SUNK, q.z], [q.x, y, q.z], [p.x, y, p.z]]);
    for (let i = 0; i < n; i++) {
      const [z0, z1] = [i, i + 1].map((k) => ((2 * k) / n - 1) * half), top = dry([corner(front, z1), corner(back, z1), corner(back, z0), corner(front, z0)]);
      if (top.length > 2) b.face(top.map(({ x, z }) => [x, y, z]));
      side(dry([corner(front, z0), corner(front, z1)]));
    }
    side(dry([corner(back, -half), corner(front, -half)]));
    side(dry([corner(front, half), corner(back, half)]));
  }
  for (const [from, to, y] of [[out - 0.7, out, -0.3], [out, x0, 0]]) floor([[from, y, half], [to, 0, half], [to, 0, -half], [from, y, -half]]);
}

// The openings of all ways of an exit, from left to right for whoever goes down: { x0, x1, z0, z1, drop }.
export const openings = (ways) => ways.flatMap(openingsOf).sort((a, b) => a.z0 - b.z0);

// t: also `hold`, a wall that only stops people, and `high`, how high the ground is at a place. x0, x1: the level floor from the door on, and the end of the house. w: half its width inside. down: the board on the white wall.
export function heads(t, open, { x0, x1, w, down, floor = 0x55565a, line = true }) {
  const { b, wall, hold, high = () => -1 } = t, zs = [-w, ...open.flatMap((q) => [q.z0, q.z1]), w];
  for (let i = 1; i < zs.length; i++) {
    const [z0, z1] = [zs[i - 1], zs[i]], k = i >> 1, over = !(i % 2), near = over ? [open[k - 1]] : [open[k - 1], open[k]].filter(Boolean);
    if (z1 - z0 < 0.005) continue;
    const head = Math.min(...near.map((q) => q.x0)), tail = Math.max(...near.map((q) => q.x1)), ring = [[x0, 0, z1 + LAP], [head, 0, z1 + LAP], [head, 0, z0 - LAP], [x0, 0, z0 - LAP]];
    b.use(floor, KIND.tile, { night: 0.7 }).face(ring);
    t.floor(ring);
    if (over) continue;
    // Granite beside the openings, and behind it up to the glass a low ledge.
    const left = k > 0, right = k < open.length, whole = z1 - z0 <= FILL, stones = whole ? [[z0, z1]] : [...(left ? [[z0, z0 + THICK]] : []), ...(right ? [[z1 - THICK, z1]] : [])];
    b.use(GRANITE, KIND.tile, { night: 0.35 });
    for (const [a, c] of stones) b.box(head, tail, 0, LOW, a, c, 'xXYzZ');
    if (!whole) {
      const [a, c] = [left ? z0 + THICK : z0, right ? z1 - THICK : z1];
      b.use(0x3a3b3f, KIND.stone, { night: 0.5 }).box(head, tail, 0, LEDGE, a, c, 'xY');
    }
    for (const [z, there] of [[z0, left], [z1, right]]) if (there) {
      wall(head, z, tail, z, -0.5, LOW);
      hold(head, z, tail, z, -0.5, HOLD);
    }
    wall(head, z0, head, z1, -0.5, LOW);
    hold(head, z0, head, z1, -0.5, HOLD);
  }
  if (line) b.use(YELLOW, KIND.bumps, { night: 0.7 }).face([[x0, 0.018, 0.2], [Math.min(...open.map((q) => q.x0)) - 0.6, 0.018, 0.2], [Math.min(...open.map((q) => q.x0)) - 0.6, 0.018, -0.2], [x0, 0.018, -0.2]]);
  // The white wall over the end of the ceiling, and dark stone behind it. Openings that end at the same place share one.
  const groups = [];
  for (const q of open) if (Math.abs((groups.at(-1)?.[0].x1 ?? Infinity) - q.x1) < 0.01) groups.at(-1).push(q); else groups.push([q]);
  groups.forEach((all, i) => {
    const [first, last] = [all[0], all.at(-1)], x = first.x1, z0 = i ? (groups[i - 1].at(-1).z1 + first.z0) / 2 : -w, z1 = i < groups.length - 1 ? (last.z1 + groups[i + 1][0].z0) / 2 : w, wide = Math.min(2.6, last.z1 - first.z0 - 0.2);
    b.use(0xe9ebea, KIND.panel, { night: 0.6, lit: 0.1 }).box(x, x + 0.14, 0, HIGH, z0, z1, 'xXYzZ').box(x, x + 0.14, -first.drop, 0, first.z0, last.z1, 'x');
    boardAcross(t, down, x - 0.012, HIGH - 0.34 - wide * 0.277, (first.z0 + last.z1) / 2, wide, wide * 0.277, -1);
    // Where the street rises beside the house the stone does too, or the ground would come up through it.
    const over = (a, z) => [a, Math.max(0.4, high(a, z) + 0.05), z];
    b.use(0x3a3b3f, KIND.stone, { night: 0.5 }).face([over(x + 0.14, z1), over(x1, z1), over(x1, z0), over(x + 0.14, z0)]);
    wall(x, z0, x, z1, -first.drop, HOLD);
  });
}
