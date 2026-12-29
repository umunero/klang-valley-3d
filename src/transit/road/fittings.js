// What buses, vans and taxis have in common besides their skin: paints, wheels and their arches, lamps, mirrors, wipers, number plates and the inside.

import { K, PART, driver, seat, steeringWheel, wheel } from '../../life/carshapes.js';
import { KIND } from '../../world/build.js';
import { display, displayWidth, word, wordWidth } from './letters.js';
import { rect, round, stroke } from './skin.js';

// ---------- what things are made of ----------

export const paint = (hex) => ({ hex, kind: K.paint }); // clear coat, dusty low down
export const matt = (hex) => ({ hex, kind: K.trim }); // rubber, plastic
export const dark = (hex = 0x0c0e10) => ({ hex, kind: K.dark }); // black glass that one cannot look through
export const inside = (hex) => ({ hex, kind: K.lit }); // lit by the lamps inside, after dark
export const light = (hex, glow = 0.45) => ({ hex, kind: K.trim, glow }); // lamps of a display, always on
export const tinted = (hex = 0x10171b, much = 0.42) => ({ hex, kind: KIND.glass, glow: much, see: true }); // glass to look through. much: how dark it is
export const RUBBER = matt(0x15171a), METAL = { hex: 0xb4babd, kind: K.metal }, SILVER = { hex: 0x8f979c, kind: K.metal }, WELL = matt(0x101113);
export const HEAD = { hex: 0xc9d1d6, kind: K.head }, TAIL = { hex: 0x9c1f1b, kind: K.tail }, STOP = { hex: 0x7d211c, kind: K.stop }, LEFT = { hex: 0xc07a1e, kind: K.left }, RIGHT = { hex: 0xc07a1e, kind: K.right };
const FAR_CAP = { hex: 0x7f8689, kind: K.metal }; // the caps of the wheels from further away: darker, because of the holes in them
export const AMBER = 0xffa126, RED_LED = 0xff2d1c, GREEN_LED = 0xb9f02a;

// ---------- what stands on many of them ----------

// The colours of Rapid KL since 2018, and the name in plain letters that lean like on the real buses. at: the middle of the line it stands on. high: a capital letter. One colour, if ink is given.
export const RAPID = { red: paint(0xbf161c), blue: paint(0x17378c), white: paint(0xe6e7e7) };
const NAME = { bold: 0.25, slant: 0.25, narrow: 1.3, gap: 0.14 };
export const rapidWidth = (high) => wordWidth('rapid', high, NAME) + wordWidth('KL', high, NAME) + high * 0.2;
export function rapidKL(skin, where, [a, b], high, ink = null) {
  if (skin.lod === 2) return;
  const w = wordWidth('rapid', high, NAME) + high * 0.2, all = rapidWidth(high), way = where === 'left' || where === 'front' ? -1 : 1, top = where === 'top';
  skin.lay(where, word(where, 'rapid', top ? [a, b - all / 2] : [a - (way * all) / 2, b], high, NAME), ink ?? matt(0xd5231c));
  skin.lay(where, word(where, 'KL', top ? [a, b - all / 2 + w] : [a + way * (w - all / 2), b], high, NAME), ink ?? matt(0x1d3390));
}

// The display of the route: the number and the place, each in its colour. at: the lower end of its middle line. dot: how wide one dot is, high: how high the text is.
export function route(skin, where, number, place, [a, b], { high = 0.2, dot = 0.0225, inks = [RED_LED, GREEN_LED], gap = 2 } = {}) {
  if (skin.lod === 2) return;
  const near = !skin.lod, way = where === 'left' || where === 'front' ? -1 : 1, first = number ? displayWidth(number, dot) + (place ? gap * dot : 0) : 0, all = first + (place ? displayWidth(place, dot) : 0), more = { out: near ? 0.006 : 0.02 };
  // Further away a letter is one bar; it is darker than its dots, or the text would shine twice as bright.
  const ink = (hex) => (near ? light(hex, 0.6) : light(((hex >> 1) & 0x7f7f7f) + ((hex >> 3) & 0x1f1f1f), 0.4));
  if (number) skin.lay(where, display(where, number, [a - (way * all) / 2, b], high, dot, { plain: !near }), ink(inks[0]), more);
  if (place) skin.lay(where, display(where, place, [a + way * (first - all / 2), b], high, dot, { plain: !near }), ink(inks[1]), more);
}

// The blue sign with the wheelchair. at: its middle.
export function wheelchair(skin, where, [a, b], size = 0.2) {
  if (skin.lod) return;
  const u = size / 8, way = where === 'left' || where === 'front' ? -1 : 1, p = ([x, y]) => [a + way * x * u, b + y * u], blue = paint(0x1f4fae), white = matt(0xeef0f1), up = { out: 0.007 };
  skin.lay(where, rect(a - size / 2, a + size / 2, b - size / 2, b + size / 2, size * 0.08, 1), blue);
  skin.lay(where, [round(...p([-0.5, 2.6]), u * 0.65, 8), ...stroke([[-0.4, 1.7], [-0.2, -0.3], [1.5, -0.3], [2.3, -2.4], [3, -2.2]].map(p), u * 0.7), ...stroke([[-0.3, 0.8], [1.2, 0.8]].map(p), u * 0.6)], white, up);
  skin.lay(where, stroke([[-1.4, 0.6], [-2.4, -0.6], [-2.2, -2.2], [-0.9, -3], [0.7, -2.6], [1.3, -1.5]].map(p), u * 0.6), white, up);
}

// The boards with red and yellow stripes at the rear of buses and vans. They lean towards the middle.
export function hatched(skin, a0, a1, b0, b1, stripes = 4) {
  if (skin.lod === 2) return;
  skin.lay('rear', rect(a0, a1, b0, b1), paint(0xe0a80f));
  const w = (a1 - a0) / stripes, lean = (b1 - b0) * 0.8 * (a0 + a1 > 0 ? -1 : 1), cut = (a) => Math.max(a0, Math.min(a1, a));
  for (let i = 0; i < stripes; i++) { const a = a0 + i * w; skin.lay('rear', [[cut(a), b0], [cut(a + w * 0.5), b0], [cut(a + w * 0.5 + lean), b1], [cut(a + lean), b1]], paint(0xc01c18), { out: [0.006, 0.02, 0.04][skin.lod] }); }
}

// Doors with two leaves: black frames, tall panes, a sill. doors: [{ from, to, leaves: [[rear end, front end] of the glass, ...] }], x ahead. low, high: of the opening, glass: [lower, upper edge].
export function doors(skin, where, list, { low = 0.3, high = 2.62, glass = [0.84, 2.47], pane = null, frame = dark(), sill = METAL } = {}) {
  for (const { from, to, leaves } of list) {
    skin.cut(where, rect(from, to, low, high), frame, inside(0x23262a));
    if (pane) skin.cut(where, leaves.map(([a, b]) => rect(a, b, ...glass, 0.04, 2)), pane);
    if (skin.lod === 2) continue;
    leaves.slice(1).forEach(([a], i) => line(skin, where, [[(a + leaves[i][1]) / 2, low], [(a + leaves[i][1]) / 2, high - 0.02]], 0.03));
    if (skin.lod) continue;
    for (const x of [from, to]) line(skin, where, [[x, low], [x, high]], 0.022);
    if (sill) skin.lay(where, rect(from + 0.03, to - 0.03, low - 0.005, low + 0.02), sill);
  }
}
// The yellow bars behind the glass of such doors, two for each leaf. z: where they are.
export function doorBars(pen, list, z, y0 = 0.95, color = 0xe2c01c) {
  for (const { leaves } of list) leaves.forEach(([a, b], i) => { for (const y of [y0, y0 + 0.36]) { const [p, q] = i ? [a, b] : [b, a]; pen.tube(inside(color), [q + (p - q) * 0.1, y, z], [p - (p - q) * 0.1, y + 0.42, z], 0.016, 0.016, 4, false); } });
}

// ---------- wheels ----------

// The opening of a wheel arch on the side, for Skin.cut(). up: how much larger than the wheel, low: the lower edge of the vehicle.
export function arch(x, r, { up = 0.09, low = 0.2, steps = 12, wide = up } = {}) {
  const n = steps, out = [];
  for (let i = 0; i <= n; i++) { const t = (i / n) * Math.PI; out.push([x + Math.cos(t) * (r + wide), r + Math.sin(t) * (r + up)]); }
  return [...out, [x - r - wide, low], [x + r + wide, low]];
}

// The floor of a bus, seen from below, ends beside the wheels, or it cuts through the rims.
export const beside = (z) => Math.max(-0.6, Math.min(0.6, z));

// The caps of the wheels of buses. In front the hub stands out, at the rear it lies deep, between the two tyres.
export const busCap = (color = 0xb4babd) => {
  const tone = { hex: color, kind: K.metal }, deep = matt(0x24272a);
  return (out) => ({ band, disc, piece }) => {
    const n = 10, holes = (r0, r1, off) => { for (let i = 0; i < n; i++) { const t = ((i + 0.5) / n) * Math.PI * 2, w = 0.17; piece(deep, [[r0, t - w * 0.7, off], [r1, t - w, off], [r1, t + w, off], [r0, t + w * 0.7, off]]); } };
    const nuts = (r, off) => { for (let i = 0; i < 10; i++) { const t = (i / 10) * Math.PI * 2, a = 0.035; piece(deep, [[r - a, t - a / r, off], [r + a, t - a / r, off], [r + a, t + a / r, off], [r - a, t + a / r, off]]); } };
    band(tone, 0.66, 0.92, 0.6, 0.98);
    if (out) {
      band(tone, 0.6, 0.98, 0.52, 0.62);
      band(tone, 0.52, 0.62, 0.36, 0.86);
      holes(0.4, 0.49, 0.84);
      disc(tone, 0.36, 0.86);
      nuts(0.29, 0.88);
      band(tone, 0.2, 0.86, 0.17, 1.16);
      disc(tone, 0.17, 1.16);
    } else {
      band(tone, 0.6, 0.98, 0.55, -0.1);
      disc(tone, 0.55, -0.1);
      holes(0.4, 0.5, -0.06);
      nuts(0.29, -0.06);
      band(tone, 0.22, -0.1, 0.18, 0.5);
      disc(tone, 0.18, 0.5);
    }
  };
};

// All wheels of a vehicle in their dark wells. axles: [[x, does it steer, twin tyres], ...], wide: half the width of the vehicle where the tyres end, half: of its skin there.
// up: how far the opening lies above the tyre, low: the lower edge of the vehicle. A well is larger than the opening and begins right behind the skin, if that is given: otherwise
// one looks into the vehicle between the two. deep: how far it goes into the vehicle, cover: what the box over it inside is made of.
export function wheels(pen, lod, { axles, r, tyre = 0.28, wide, half = wide + 0.035, cap = busCap(), up = 0.09, sides = 18, low = 0.3, skin = null, deep = 0.62, cover = inside(0x565a5d) }) {
  for (const [x, steers, twin] of axles) {
    if (!lod) (pen.wells ??= []).push([x - r - up - 0.05, x + r + up + 0.05, wide - deep, 2 * r + up]); // room() leaves them free
    for (const s of [-1, 1]) {
      // Further away the arches are only painted on the skin, and the wheels stand out a little.
      const out = lod ? half + [0, 0.012, 0.04][lod] : wide;
      wheel(pen, lod, x, s * (out - tyre / 2), r, tyre, s, !!steers, cap(!twin), sides);
      if (lod) {
        pen.part(steers ? PART.front : PART.rear, x, r, s * (out - tyre / 2));
        pen.look(FAR_CAP, Array.from({ length: 6 }, (_, i) => [x + Math.cos((i / 3) * Math.PI) * r * 0.58, r + Math.sin((i / 3) * Math.PI) * r * 0.58, s * (lod === 1 ? out + 0.004 : half + 0.055)]), [0, 0, s]);
        pen.part(PART.body);
      }
      if (lod) continue;
      if (twin) wheel(pen, 1, x, s * (wide - tyre * 1.62), r, tyre, s, false);
      const n = 8, ra = (r + up + 0.035) / Math.cos(Math.PI / n / 2), rim = [[ra, low - r], ...Array.from({ length: n + 1 }, (_, i) => [Math.cos((i / n) * Math.PI) * ra, Math.sin((i / n) * Math.PI) * ra]), [-ra, low - r]];
      const back = rim.map(([a, b]) => [x + a, r + b, s * (wide - deep)]), mouth = rim.map(([a, b]) => { const on = skin?.spot(s > 0 ? 'right' : 'left', x + a, r + b); return on ? on.p.map((v, k) => v - on.n[k] * 0.006) : [x + a, r + b, s * wide]; });
      for (let i = 1; i < rim.length; i++) pen.look(WELL, [back[i - 1], back[i], mouth[i], mouth[i - 1]], [-rim[i - 1][0] - rim[i][0], i > 1 && i < rim.length - 1 ? -rim[i - 1][1] - rim[i][1] : 0, 0]);
      pen.look(WELL, back, [0, 0, s]);
      // From inside one sees a box over it.
      if (cover && skin) pen.box(cover, x - ra - 0.02, x + ra + 0.02, low, r + ra + 0.02, ...(s > 0 ? [wide - deep - 0.02, half - 0.04] : [0.04 - half, deep + 0.02 - wide]), s > 0 ? 'xXYz' : 'xXYZ');
    }
  }
}

// ---------- lamps, plates, wipers, mirrors ----------

// A round lamp in a dark or a bright ring.
export function lamp(skin, where, a, b, r, mat = HEAD, { ring = SILVER, n = 12, out } = {}) {
  const more = out === undefined ? {} : { out };
  if (ring) skin.lay(where, [round(a, b, r * 1.22, n)], ring, more);
  skin.lay(where, [round(a, b, r, n)], mat, { out: (out ?? [0.003, 0.012, 0.03][skin.lod]) + 0.002, uv: 'box' });
}

// A number plate with letters: black with white ones, taxis white with black ones.
export function plate(skin, where, text, [a, b], { high = 0.11, wide = null, back = matt(0x0d0e0f), ink = matt(0xe6e8e6), out = 0.012 } = {}) {
  const w = wide ?? Math.max(0.44, wordWidth(text, high * 0.62, { bold: 0.16 }) + 0.09);
  skin.lay(where, [rect(a - w / 2, a + w / 2, b - high / 2, b + high / 2)], back, { out });
  if (!skin.lod) skin.lay(where, word(where, text, [a, b - high * 0.31], high * 0.62, { bold: 0.16, middle: true }), ink, { out: out + 0.002 });
}

// A thin line on the skin: gaps of flaps and doors, rubbers.
export const line = (skin, where, points, wide, mat = RUBBER, more = {}) => skin.lay(where, stroke(points, wide, more), mat, more);

// A wiper: its arm and the blade, lying on the glass. points: [z, y] of the foot, of the end of the arm, and both ends of the blade.
export function wiper(pen, skin, foot, tip, from, to, out = 0.035) {
  const p = ([a, b], far) => { const s = skin.spot('front', a, b); return s ? s.p.map((v, i) => v + s.n[i] * far) : null; }, [a, b, c, d] = [p(foot, 0.02), p(tip, out + 0.02), p(from, out), p(to, out)];
  if (!a || !b || !c || !d) return;
  pen.tube(RUBBER, a, b, 0.014, 0.01, 4, false);
  pen.tube(RUBBER, a.map((v, i) => v + [0.01, 0.07, 0][i]), b.map((v, i) => v + [0, 0.05, 0][i]), 0.007, 0.007, 3, false);
  pen.tube(RUBBER, c, d, 0.013, 0.011, 4, false);
}

// A mirror that hangs from an arm. points: the arm from the body on. The glass looks back. size: [half the height, half the width, half the depth].
export function mirror(pen, points, [high, wide, deep] = [0.19, 0.1, 0.06], mat = RUBBER, glass = true) {
  for (let i = 1; i < points.length; i++) pen.tube(mat, points[i - 1], points[i], 0.02, 0.02, 5);
  const [x, y, z] = points.at(-1), c = y - high * 0.75;
  pen.pod(mat, z, [[x - deep, c, high * 0.92, wide * 0.9], [x + deep * 0.2, c, high, wide], [x + deep, c, high * 0.72, wide * 0.7]], 8, 0.42);
  if (glass) pen.box({ hex: 0x5d6970, kind: K.dark }, x - deep - 0.004, x - deep, c - high * 0.74, c + high * 0.74, z - wide * 0.72, z + wide * 0.72, 'x');
}

// ---------- the inside ----------

const SEAT_BLUE = 0x2f4a7a;
// By day the lamps in a bus are on as well: walls and ceiling get a little light of their own.
const wall = (hex, glow = 0.1) => ({ ...inside(hex), glow });

// A seat for one or two, as in buses: cloth in front, a plastic shell behind, a black grip on top to hold on to. face: 1 looks ahead, -1 back.
export function bench(pen, x, floor, z, { wide = 0.86, face = 1, color = SEAT_BLUE, back = 0x4a4f54, high = 0.62, grip = true } = {}) {
  const n = wide > 0.6 ? 2 : 1, w = wide / n, cloth = inside(color), shell = inside(back), black = inside(0x15171a), on = (d) => x + face * d, y = floor + 0.46 + high;
  for (let i = 0; i < n; i++) {
    const c = z - wide / 2 + w * (i + 0.5), h = w / 2 - 0.015, [x0, x1] = [on(0), on(0.42)].sort((a, b) => a - b);
    pen.box(cloth, x0, x1, floor + 0.39, floor + 0.46, c - h, c + h, face > 0 ? 'XYzZ' : 'xYzZ');
    // From the seat up: [place, height, half the width]. The back leans, and gets narrower at the top.
    const rows = [[0.03, floor + 0.44, h], [-0.075, floor + 0.46 + high * 0.75, h], [-0.1, y, h * 0.7]], at = ([p, q, r], side, t) => [on(p + t), q, c + side * r];
    for (const [t, mat] of [[0.035, cloth], [-0.035, shell]]) {
      const way = Math.sign(t) * face;
      for (let k = 1; k < 3; k++) pen.look(mat, [at(rows[k - 1], -1, t), at(rows[k - 1], 1, t), at(rows[k], 1, t), at(rows[k], -1, t)], [way, 0, 0]);
      if (grip) for (const [p, q] of [[[-0.62, 0], [-0.4, 0.1]], [[-0.4, 0.1], [0.4, 0.1]], [[0.4, 0.1], [0.62, 0]]]) {
        const up = (v, o) => [on(-0.1 - v[1] * 0.2 + t * 0.4), y - 0.01 + v[1] + o, c + v[0] * h];
        pen.look(black, [up(p, -0.016), up(q, -0.016), up(q, 0.016), up(p, 0.016)], [way, 0, 0]);
      }
    }
    for (const side of [-1, 1]) for (let k = 1; k < 3; k++) pen.look(shell, [at(rows[k - 1], side, -0.035), at(rows[k - 1], side, 0.035), at(rows[k], side, 0.035), at(rows[k], side, -0.035)], [0, 0, side]);
    pen.look(shell, [at(rows[2], -1, -0.035), at(rows[2], 1, -0.035), at(rows[2], 1, 0.035), at(rows[2], -1, 0.035)], [0, 1, 0]);
  }
  const [x0, x1] = [on(0.05), on(0.36)].sort((a, b) => a - b);
  pen.box(black, x0, x1, floor, floor + 0.39, z - 0.04, z + 0.04, 'xXzZ');
}

// A grip that hangs from a rail: a strap and a triangle with round corners. It looks to both sides of the vehicle.
function strap(pen, x, y, z, mat) {
  pen.box(mat, x - 0.014, x + 0.014, y - 0.13, y, z - 0.003, z + 0.003, 'zZ');
  const ring = [[-0.02, -0.12], [0.02, -0.12], [0.075, -0.235], [0.055, -0.255], [-0.055, -0.255], [-0.075, -0.235]], hole = [[-0.012, -0.142], [0.012, -0.142], [0.054, -0.23], [0.045, -0.237], [-0.045, -0.237], [-0.054, -0.23]];
  for (const s of [-1, 1]) for (const [a, b] of [[1, 2], [3, 4], [5, 0]]) pen.look(mat, [ring[a], ring[b], hole[b], hole[a]].map(([u, v]) => [x + u, y + v, z + s * 0.006]), [0, 0, s]);
}

// The room behind the windows: floor, ceiling with two rows of lamps, seats, poles with rails, the driver on the right.
//   from, to: its ends. half: half its width. floor, ceiling: heights. seats: [[x, side, how high its step is, look], ...], side -1 left, 1 right, 0 across.
//   poles: [[x, z], ...], rails: z of the rails under the ceiling, straps: how many grips hang from each. stops: so many poles have a yellow box with the button to stop.
//   panel: how high the panel over the windscreen is
export function room(pen, { from, to, half, floor, ceiling, seats = [], poles = [], rails = [0.42], rail = 0xc9a227, tone = 0xc9ccca, ground = 0x4c5054, seatColor = SEAT_BLUE, steps = [], straps = 0, stops = 3, slope = 0.08, panel = 0.26 }) {
  const z = half - 0.06, pole = inside(rail), high = wall(tone), edge = z - 0.42;
  // A floor is narrow between the wheels, or it cuts through their rims.
  const flat = (x0, x1, y) => {
    let x = x0;
    const piece = (end, wide) => { if (end - x > 0.01) pen.box(inside(ground), x, end, y - 0.02, y, -wide, wide, 'Y'); x = Math.max(x, end); };
    for (const [a, b, narrow, top] of [...(pen.wells ?? [])].sort((p, q) => p[0] - q[0])) if (y < top && a < x1 && b > x0) { piece(Math.max(x0, a), z); piece(Math.min(x1, b), narrow); }
    piece(x1, z);
  };
  flat(from, to, floor);
  pen.box(high, from, to, ceiling, ceiling + 0.02, -edge, edge, 'y');
  // Beside the lamps the ceiling comes down a little to the walls.
  for (const s of [-1, 1]) {
    pen.look(high, [[from, ceiling, s * edge], [to, ceiling, s * edge], [to, ceiling - slope, s * z], [from, ceiling - slope, s * z]], [0, -1, -s * 0.1]);
    pen.box({ hex: 0xe6e8e4, kind: K.lamp, glow: 0.3 }, from + 0.4, to - 0.9, ceiling - 0.02, ceiling, s * (edge - 0.09) - 0.06, s * (edge - 0.09) + 0.06, 'y');
  }
  // Over the windscreen a panel with a screen, and the board that says that the bus is going to stop.
  if (panel) {
    const x = to - 0.06, screen = (y0, y1, half, mat, off) => pen.look(mat, [[x - off, y0, -half], [x - off, y0, half], [x - off, y1, half], [x - off, y1, -half]], [-1, 0, 0]);
    pen.box(high, x, to, ceiling - panel, ceiling, -z, z, 'xy');
    screen(ceiling - 0.17, ceiling - 0.015, 0.15, inside(0x17191b), 0.006);
    screen(ceiling - 0.16, ceiling - 0.025, 0.135, light(0x6d8f8a, 0.3), 0.012);
    screen(ceiling - 0.225, ceiling - 0.185, 0.11, inside(0x17191b), 0.006);
  }
  for (const [x0, x1, y] of steps) {
    pen.box(inside(ground), x0, x1, floor, y, -z, z, 'xX');
    flat(x0, x1, y);
  }
  for (const [x, side, up = 0, look = {}] of seats) bench(pen, x, floor + up, side * (z - 0.45), { color: seatColor, ...look });
  poles.forEach(([x, at], i) => {
    pen.tube(pole, [x, floor, at], [x, ceiling, at], 0.017, 0.017, 5, false);
    if (i < stops) pen.box(inside(0xe0b21a), x - 0.035, x + 0.035, floor + 1.12, floor + 1.3, at - 0.03, at + 0.03, 'xXzZ');
  });
  for (const s of [-1, 1]) for (const at of rails) pen.tube(pole, [from + 0.6, ceiling - 0.32, s * at], [to - 1.6, ceiling - 0.32, s * at], 0.015, 0.015, 4, false);
  const grey = inside(0x74787a);
  for (let i = 0; i < straps; i++) {
    const x = from + 1 + (i / Math.max(1, straps - 1)) * (to - from - 3.2);
    for (const s of [-1, 1]) for (const at of rails) strap(pen, x, ceiling - 0.32, s * at, grey);
  }
}

// The place of the driver, on the right; beside it one gets in. x: the seat. z: its middle. floor: what the seat stands on. back: the wall behind it, signs: with the yellow and the red board
// that warn of the camera and show where the first aid is. room: how high the floor of the passengers lies; it goes on from there to the front wall.
export function cockpit(pen, { x, z, floor, front, half, dash = floor + 0.92, wheelAt = 0.5, tilt = 0.95, tone = 0x2c2f33, partition = true, person = true, back = matt(tone), signs = false, room: low = floor - 0.14, ground = 0x4c5054 }) {
  const aside = z - 0.52, foot = low - 0.004, door = -half - 0.02;
  pen.box(matt(tone), front - 0.62, front, foot, dash, aside, half - 0.06, 'xYz');
  pen.box(matt(tone), front - 0.2, front, foot, dash, -half + 0.02, aside, 'xY');
  pen.look(inside(ground), [[front - 0.9, foot, door], [front - 0.2, foot, door], [front - 0.2, foot, aside], [front - 0.9, foot, aside]], [0, 1, 0]);
  pen.box(matt(0x1b1d20), front - 0.7, front - 0.3, dash - 0.14, dash + 0.1, z - 0.36, z + 0.36, 'xYzZ');
  seat(pen, x, floor + 0.28, floor + 1.02, z, 0.5);
  const hub = [x + wheelAt, floor + 0.86, z];
  steeringWheel(pen, hub, 0.23, tilt);
  if (person) driver(pen, x + 0.02, floor + 0.57, floor + 1.36, z, hub, 0.23);
  if (!partition) return;
  const high = floor + (signs ? 1.95 : 1.35), at = x - 0.43;
  pen.box(back, at, at + 0.04, floor - 0.1, high, aside, half - 0.06, 'xXYz');
  if (signs) for (const [y0, y1, mat] of [[high - 0.5, high - 0.2, inside(0xe8bd14)], [high - 0.69, high - 0.53, inside(0xc9201c)]]) pen.box(mat, at - 0.006, at, y0, y1, z - 0.2, z + 0.16, 'x');
}

// The inside of a van or a taxi. floor: its height. dash: [x of its rear edge, height]. rows: [[x of the seat, [[z of its middle, how wide], ...]], ...]. rest: how high the backs of the seats are.
// The driver sits on the right: x, z, and how high the head is.
export function cabin(pen, { from, to, half, floor, dash: [dx, dy], rows, rest, sits: { x, z, head }, tone = 0x2a2c30, person = true, wheelR = 0.18 }) {
  const dull = { hex: tone, kind: K.inside };
  pen.box(dull, from, to, floor - 0.02, floor, -half, half, 'Y');
  pen.box({ hex: 0x1b1d20, kind: K.inside }, dx, to, floor, dy, -half, half, 'xY');
  pen.box({ hex: 0x1b1d20, kind: K.inside }, dx - 0.06, dx + 0.12, dy - 0.02, dy + 0.05, z - 0.2, z + 0.2, 'xYzZ');
  for (const [at, places] of rows) for (const [side, wide] of places) seat(pen, at, floor, rest, side, wide, wide > 0.7 ? wide / 3 : 0);
  const hub = [dx - 0.13, dy - 0.03, z];
  steeringWheel(pen, hub, wheelR);
  if (person) driver(pen, x + 0.02, floor + 0.3, head, z, hub, wheelR);
}
