// Under the bonnet of the first Proton Saga, 1.5 litres: the engine and what is screwed to it. Only sagaparts.js loads this, for the page that shows one car whose parts move.
// The bay is in sagabay.js, what stands around the engine in sagatanks.js, hoses and leads in sagaleads.js, the surfaces in sagametal.js.
//
// Built after the photos of a restored car, see docs/handover/saga.md: what is where, how big it is beside the rest, and which colour it has. Nobody measured it.
// The engine stands across the car, its belts on the left, the gearbox on the right. Each thing that a hand could take out is a part of its own (LOOSE in carparts.js), so that the page can take it apart.

import { add, clamp01, cross, mix, mix3, soft, sub, unit } from './carshapes.js';
import { AHEAD, LEFT, RIGHT, TURN, UP, bar, block, bolt, dots, flat, loft, panel, pebble, plane, rect, spline, turned } from './shaping.js';
import { crossbar, prop, walls } from './sagabay.js';
import { hoses, looms } from './sagaleads.js';
import { ALU, AMBER, BLACK, BLUE, BRIGHT, CASE, COPPER, DARK, GLOSS, GOLD, IRON, NIGHT, PAPER, PLATED, ROUGH, RUBBER, STEEL, WHITE, bay, brick, cast, nut, over, pipe, rise, screw, soot, hose } from './sagametal.js';
import { battery, brake, fan, radiator, steering, waterTank } from './sagatanks.js';

const E = { x0: 1.492, x1: 1.642, z0: -0.29, z1: 0.082, mid: 1.567 }, CAM = [1.565, 0.664]; // from its back to its front, from its left end to its right one
const PLUGS = [0.0205, -0.0615, -0.1435, -0.2255], BEDS = [0.069, -0.022, -0.104, -0.186, -0.28], BORE = 0.0365; // the four cylinders, and what carries the camshaft between them

const WIRE = cast(0x4a4d50), SATIN = soot(0x34373b);

function engineBlock(pen) {
  block(pen, IRON, [E.x0 + 0.006, E.x1 - 0.01], [0.352, 0.553], [E.z0, E.z1 - 0.002], 0.016, { top: null, base: true });
  // Its upper edge, and the four holes in which the pistons go up and down
  const on = over(E.mid - 0.001, 0.555, 0), [u0, u1, v] = [E.z0 - 0.001, E.z1, 0.074];
  loft(pen, IRON, [[0.003, -0.023], [0, -0.02], [0, -0.0015], [0.0015, 0]].map(([d, high]) => panel(u0 + d, u1 - d, d - v, v - d, 0.0015, { n: 1 }).map(([a, b]) => on(a, b, high))));
  for (const z of PLUGS) {
    const u = z - 0.001, side = [u === PLUGS[0] - 0.001 ? u1 - 0.0015 : u + 0.041, z === PLUGS[3] ? u0 + 0.0015 : u - 0.041], edge = [];
    // From a square to a circle: the places on the square lie in the same directions as those on the circle
    const turns = [...Array.from({ length: 28 }, (_, i) => (i / 28) * TURN), ...[0, 1].flatMap((i) => [v - 0.0015, 0.0015 - v].map((q) => (Math.atan2(q, side[i] - u) + TURN) % TURN))].sort((a, b) => a - b).filter((a, i, all) => !i || a - all[i - 1] > 1e-3);
    for (const a of turns) { const [c, s] = [Math.cos(a), Math.sin(a)], far = Math.min(Math.abs(c) < 1e-6 ? 9 : ((c > 0 ? side[0] : side[1]) - u) / c, Math.abs(s) < 1e-6 ? 9 : (v - 0.0015) / Math.abs(s)); edge.push([u + c * far, s * far]); }
    const ring = (r, high) => turns.map((a) => on(u + Math.cos(a) * r, Math.sin(a) * r, high));
    loft(pen, IRON, [edge.map(([a, b]) => on(a, b)), ring(BORE + 0.0022, 0)], { out: UP });
    loft(pen, BRIGHT, [ring(BORE + 0.0022, 0), ring(BORE, 0.0002)], { out: UP });
    loft(pen, BRIGHT, [ring(BORE, 0.0002), ring(BORE, -0.03)], { inside: true });
    loft(pen, DARK, [ring(BORE, -0.03), ring(BORE, -0.1), ring(0, -0.1)], { inside: true });
  }
  for (const z of [0.0615, -0.0205, -0.1025, -0.1845, -0.2665]) for (const w of [-0.055, 0.055]) flat(pen, NIGHT, on, 0.0006, dots(z, w, 0.0052, 8)); // where its screws were
  const front = plane([E.x1 - 0.0102, 0.46, 0], LEFT, UP), back = plane([E.x0 + 0.0062, 0.46, 0], RIGHT, UP);
  for (const [on, s] of [[front, -1], [back, 1]]) {
    for (const z of [0.04, -0.06, -0.16]) turned(pen, DARK, on(z * s, 0.022), on.out, [[0, 0.0215], [0.004, 0.0205], [0.005, 0.018, 1], [0.001, 0.0165]], 16);
    for (const y of [-0.028, -0.06]) pebble(pen, IRON, on, panel(-0.27 * (s < 0 ? -1 : 1) + (s < 0 ? -0.18 : 0), 0.08 + (s < 0 ? 0.18 : 0), y - 0.004, y + 0.004, 0.003, { n: 1 }), [[0, 0], [0.001, 0.005], [0.002, 0.006]]);
  }
  // The filter for the oil at its front, the pan below
  turned(pen, GLOSS, [E.x1 - 0.01, 0.436, 0.02], [1, -0.03, 0], [[0, 0.026], [0.006, 0.034], [0.012, 0.0345], [0.096, 0.0345], [0.104, 0.033], [0.112, 0.027], [0.113, 0.024, 1], [0.111, 0.022]], 22);
  block(pen, GLOSS, [E.x0 + 0.002, E.x1 - 0.006], [0.344, 0.353], [E.z0, E.z1], 0.016, { top: 0.001, base: true });
  block(pen, GLOSS, [E.x0 + 0.012, E.x1 - 0.016], [0.304, 0.345], [E.z0 + 0.015, E.z1 - 0.015], 0.03, { top: 0, base: true, slim: 0.014 });
}

function cylinderHead(pen) {
  block(pen, ALU, [E.x0 + 0.004, E.x1 - 0.004], [0.5565, 0.664], [E.z0 + 0.002, E.z1 - 0.002], 0.012, { top: 0.003, base: true });
  for (const z of PLUGS) {
    // At the back the four openings for the mixture, at the front those for the smoke
    const back = plane([E.x0 + 0.004, 0.612, z], RIGHT, UP), front = plane([E.x1 - 0.004, 0.598, z], LEFT, UP);
    pebble(pen, ALU, back, panel(-0.03, 0.03, -0.022, 0.022, 0.012, { n: 2 }), [[0, 0], [0, 0.005], [0.001, 0.006]]);
    flat(pen, NIGHT, back, 0.0064, dots(0, 0, 0.014, 12));
    pebble(pen, ALU, front, panel(-0.028, 0.028, -0.02, 0.02, 0.011, { n: 2 }), [[0, 0], [0, 0.005], [0.001, 0.006]]);
    flat(pen, NIGHT, front, 0.0064, dots(0, 0, 0.0125, 12));
  }
  // On top the bed of the camshaft, and the springs of the valves: two behind for the mixture, one in front for the smoke
  const top = over(CAM[0], 0.664, 0);
  for (const [from, to] of BEDS.slice(1).map((z, i) => [BEDS[i], z])) flat(pen, NIGHT, top, 0.0005, rect(to + 0.007, from - 0.007, -0.0235, 0.0235));
  for (const z of BEDS) pebble(pen, ALU, top, panel(z - 0.007, z + 0.007, -0.034, 0.034, 0.003, { n: 1 }), [[0, 0], [0, 0.008], [0.0015, 0.0095]]);
  for (const z of PLUGS) for (const [u, w] of [[z - 0.0165, -0.05], [z + 0.0165, -0.05], [z, 0.05]]) turned(pen, BRIGHT, top(u, w, 0), UP, [[0, 0.0118], [0.009, 0.0118, 1], [0.0105, 0.0085], [0.0145, 0.0068], [0.0165, 0.0035]], 9);
  // The hanger to lift it out
  pebble(pen, GOLD, plane([E.x0 + 0.03, 0.655, E.z1], AHEAD, UP), panel(-0.014, 0.014, -0.02, 0.03, 0.01, { n: 2 }), [[0, 0], [0, 0.003]], { back: true });
  // Behind on the left the stick for the oil: its pipe is screwed to the head, and it has a loop of pale wire
  hose(pen, STEEL, 0.0042, [[E.x0 + 0.012, 0.48, -0.272], [E.x0 + 0.008, 0.6, -0.279], [E.x0 + 0.01, 0.7, -0.284]], { n: 7, between: 2, caps: true });
  hose(pen, soot(0xd9d8cf), 0.0023, [[E.x0 + 0.01, 0.698, -0.284], [E.x0 + 0.012, 0.717, -0.288], [E.x0 + 0.01, 0.727, -0.299], [E.x0 + 0.002, 0.7325, -0.316], [E.x0 + 0.004, 0.735, -0.332], [E.x0 + 0.017, 0.7345, -0.337], [E.x0 + 0.025, 0.732, -0.327], [E.x0 + 0.021, 0.7275, -0.309], [E.x0 + 0.013, 0.719, -0.2905]], { n: 6, between: 3, caps: true });
}

// ---------- what one sees only when the engine is open ----------

// The photo does not show these three. Known is: four cylinders in a row, one camshaft on top, twelve valves. How they look is how such parts look in most engines.

// The pistons with their rods: the outer two are up, the inner two down
function pistons(pen) {
  PLUGS.forEach((z, i) => {
    const y = i % 3 ? 0.452 : 0.5, at = [E.mid - 0.001, y, z], r = BORE - 0.0006, pin = y + 0.018, low = pin - 0.112;
    turned(pen, ALU, at, UP, [[0.004, r - 0.004], [0, r - 0.0015, 1], [0, r], [0.031, r], [0.051, r], [0.0525, r - 0.0015, 1], [0.0525, r - 0.009, 1], [0.0505, r - 0.0125], [0.05, 0]], 18, 0);
    for (const far of [0.0325, 0.0385, 0.0445]) turned(pen, DARK, at, UP, [[far, r + 0.0002], [far + 0.0024, r + 0.0002]], 22, 0);
    for (const s of [-1, 1]) turned(pen, DARK, [at[0] + s * (r - 0.0035), pin, z], [s, 0, 0], [[0, 0.0098], [0.004, 0.0098, 1], [0.0042, 0.006]], 12);
    // The rod: narrow above, wide below, where it holds the crankshaft in a ring of two halves
    for (const s of [-1, 1]) pebble(pen, ALU, plane([at[0], pin, z], [0, 0, -s], UP), [[0.008, 0.006], [-0.008, 0.006], [-0.0095, -0.03], [-0.013, low - pin + 0.032], [0.013, low - pin + 0.032], [0.0095, -0.03]], [[0, 0], [0, 0.005], [0.0015, 0.0065], [0.004, 0.0065], [0.0055, 0.004]]);
    turned(pen, ALU, [at[0] - 0.0095, low, z], AHEAD, [[0, 0.0215, 1], [0, 0.03, 1], [0.019, 0.03, 1], [0.019, 0.0215, 1], [0, 0.0215]], 22, 0);
    for (const s of [-1, 1]) { turned(pen, ALU, [at[0], low - 0.012, z + s * 0.029], UP, [[0, 0.0078], [0.026, 0.0078, 1]], 8); bolt(pen, GOLD, [at[0], low - 0.012, z + s * 0.029], [0, -1, 0], 0.006, 0.005); }
  });
}

// The camshaft: its lobes push the short arms on both sides, and these open the valves
function camshaft(pen) {
  const on = plane([CAM[0], CAM[1], 0], AHEAD, UP), egg = (z, turn, high, wide) => Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * TURN, r = 0.0145 + high * Math.max(0, Math.cos(a - turn)) ** 2.4; return on(Math.cos(a) * r, Math.sin(a) * r, 0).map((v, k) => (k === 2 ? z + wide : v)); });
  turned(pen, BRIGHT, [CAM[0], CAM[1], E.z1 - 0.006], LEFT, [[0, 0.011], [E.z1 - E.z0 - 0.004, 0.011]], 14, true);
  for (const z of BEDS) turned(pen, BRIGHT, [CAM[0], CAM[1], z + 0.0065], LEFT, [[0, 0.018, 1], [0.013, 0.018]], 18, true);
  PLUGS.forEach((z, i) => {
    for (const [d, turn] of [[-0.0165, 2.6], [0.0165, 2.6], [0, 0.5]]) {
      const way = turn + [0, 1.57, 4.71, 3.14][i], rings = [-0.0048, 0.0048].map((w) => egg(z + d, way, 0.0075, w)), mid = [-0.0048, 0.0048].map((w) => rings[0].map(() => [CAM[0], CAM[1], z + d + w]));
      loft(pen, BRIGHT, rings);
      for (const [k, side] of [[0, LEFT], [1, RIGHT]]) loft(pen, BRIGHT, [mid[k], rings[k]], { out: side });
    }
  });
  // The two rods that carry the arms, and the arms
  for (const s of [-1, 1]) {
    turned(pen, PLATED, [CAM[0] + s * 0.0315, CAM[1] + 0.0225, E.z1 - 0.01], LEFT, [[0, 0.0066], [E.z1 - E.z0 - 0.018, 0.0066]], 12, true);
    for (const z of BEDS) { block(pen, ALU, [CAM[0] + s * 0.0315 - 0.0115, CAM[0] + s * 0.0315 + 0.0115], [CAM[1] + 0.004, CAM[1] + 0.031], [z - 0.0068, z + 0.0068], 0.004, { top: 0.003, base: true }); bolt(pen, GOLD, [CAM[0] + s * 0.0315, CAM[1] + 0.031, z], UP, 0.0052, 0.005); }
    for (const z of PLUGS) for (const d of s < 0 ? [-0.0165, 0.0165] : [0]) {
      const arm = plane([CAM[0] + s * 0.0315, CAM[1] + 0.0225, z + d], [0, 0, s], [s, 0, 0]);
      pebble(pen, ALU, arm, [[-0.0045, -0.029], [0.0045, -0.029], [0.0072, -0.008], [0.0072, 0.008], [0.004, 0.024], [-0.004, 0.024], [-0.0072, 0.008], [-0.0072, -0.008]], [[0, -0.005], [0, 0.0065], [0.002, 0.0092]], { back: true });
      turned(pen, GOLD, arm(0, 0.019, 0.0075), UP, [[0, 0.0042], [0.0055, 0.0042, 1]], 6);
    }
  }
}

// What joins the engine to the gearbox: a heavy wheel with teeth for the starter, on it the clutch under its cover of sheet
function clutch(pen) {
  const c = [E.mid, 0.44, E.z1 + 0.004], n = 48, teeth = (far, r) => Array.from({ length: n * 2 }, (_, i) => { const a = (i / n / 2) * TURN, d = r - (i % 2 ? 0.0032 : 0); return add(c, [Math.cos(a) * d, Math.sin(a) * d, far]); });
  turned(pen, IRON, c, RIGHT, [[0, 0.03], [0, 0.1165, 1]], 44, -1);
  loft(pen, STEEL, [teeth(0, 0.1165), teeth(0, 0.121), teeth(0.0095, 0.121), teeth(0.0095, 0.1165)]);
  turned(pen, STEEL, c, RIGHT, [[0.0095, 0.1185, 1], [0.0095, 0.1165], [0.013, 0.1145, 1], [0.013, 0.1]], 44, 0);
  turned(pen, DARK, c, RIGHT, [[0.013, 0.1025, 1], [0.0165, 0.1025, 1], [0.0165, 0.0965], [0.03, 0.0925], [0.0345, 0.0865], [0.035, 0.0735], [0.0345, 0.071, 1]], 36, 0);
  turned(pen, BRIGHT, c, RIGHT, [[0.0315, 0.0725, 1], [0.0335, 0.068], [0.0385, 0.036], [0.0395, 0.0275], [0.038, 0.024, 1], [0.03, 0.0225]], 36);
  for (let i = 0; i < 18; i++) { const a = (i / 18) * TURN, at = (r, d, far) => add(c, [Math.cos(a + d / r) * r, Math.sin(a + d / r) * r, far]); pen.look(NIGHT, [at(0.063, 0.0024, 0.0351), at(0.063, -0.0024, 0.0351), at(0.026, -0.0007, 0.0402), at(0.026, 0.0007, 0.0402)], RIGHT); }
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TURN + 0.26; bolt(pen, GOLD, add(c, [Math.cos(a) * 0.0985, Math.sin(a) * 0.0985, 0.0165]), RIGHT, 0.0058, 0.005); }
}

// The cover of the valves: black paint with a deep shine, on it bundles of ribs, the cap for the oil, a plate without words, and bolts of yellow metal around it
function valveCover(pen) {
  const mid = (E.z0 + E.z1) / 2, half = (E.z1 - E.z0) / 2, on = over(E.mid, 0.664, mid);
  rise(pen, GLOSS, on, [half, 0.0805], [[0, 0, 0, 0.014], [0, 0, 0.0065, 0.014], [0.0015, 0.0015, 0.0085, 0.013], [0.005, 0.0055, 0.0088, 0.012], [0.0065, 0.0075, 0.013, 0.013], [0.0075, 0.009, 0.044, 0.015], [0.0085, 0.0105, 0.06, 0.016], [0.0115, 0.0135, 0.0685, 0.016], [0.0165, 0.019, 0.0722, 0.015], [0.023, 0.026, 0.073, 0.013]], { n: 4 });
  // Five long ribs along the engine, right of the cap five short ones
  for (const [a, b] of [[0.1385, 0.1735], [-0.166, 0.0505]]) for (let i = 0; i < 5; i++) { const v = -0.031 + i * 0.0141; pebble(pen, GLOSS, on, panel(a, b, v - 0.0046, v + 0.0046, 0.0038, { n: 2 }), [[0, 0.069], [0.0004, 0.0768], [0.0014, 0.079], [0.003, 0.0797]]); }
  for (const [u, v, big] of [[0.173, -0.0655], [0.172, 0.0745], [0.012, 0.0765], [-0.155, 0.0765], [-0.122, -0.0785, 1], [0.03, -0.0765]]) {
    turned(pen, GLOSS, on(u, v, 0), UP, [[0, 0.014], [0.0085, 0.0135], [0.0105, 0.012], [0.011, 0.0095, 1]], 14);
    if (big) turned(pen, RUBBER, on(u, v, 0.01), UP, [[0, 0.0165], [0.012, 0.017], [0.0145, 0.0155], [0.015, 0.011]], 18);
    nut(pen, on(u, v, big ? 0.0245 : 0.0106), UP, big ? 0.0078 : 0.0062, 0);
  }
  // The plate: black with thin bright lines
  const tag = (d) => rect(-0.03 + d, 0.049 - d, 0.0325 + d, 0.0545 - d);
  flat(pen, BRIGHT, on, 0.0735, tag(0));
  flat(pen, soot(0x202329), on, 0.0738, tag(0.0007));
  for (const r of [rect(-0.029, 0.048, 0.0434, 0.044), rect(-0.029, 0.048, 0.0488, 0.0494), rect(0.008, 0.0086, 0.0494, 0.0537)]) flat(pen, BRIGHT, on, 0.0741, r);
  // The cap for the oil: its edge is made for fingers
  const [u, v] = [0.098, 0.008], wave = (r, deep, high) => Array.from({ length: 40 }, (_, i) => { const t = (i / 40) * TURN, d = r - deep * (0.5 + 0.5 * Math.cos(t * 10)) ** 2; return on(u + Math.cos(t) * d, v + Math.sin(t) * d, high); });
  turned(pen, GLOSS, on(u, v, 0.069), UP, [[0, 0.0385], [0.004, 0.0375], [0.0065, 0.035], [0.007, 0.031]], 28, 0);
  loft(pen, BLACK, [wave(0.0315, 0, 0.0755), wave(0.0318, 0.0024, 0.078), wave(0.0316, 0.0026, 0.084), wave(0.0303, 0.002, 0.0872), wave(0.0268, 0.0006, 0.0885), wave(0.0245, 0, 0.0878), wave(0.0235, 0, 0.0878), wave(0.021, 0, 0.0884), wave(0, 0, 0.0884)]);
  turned(pen, GOLD, on(u, v, 0.0883), UP, [[0, 0.0036], [0.001, 0.0032], [0.0014, 0.002]], 10);
  // Behind it the valve for its breath, with a hose up to the air filter
  turned(pen, GOLD, on(0.05, -0.0715, 0.046), [-1, 0.12, 0], [[-0.006, 0.0085], [0.004, 0.0085, 1], [0.004, 0.0062], [0.012, 0.0062]], 6);
  turned(pen, BLACK, on(0.05, -0.083, 0.0475), [-1, 0.12, 0], [[0, 0.0088], [0.004, 0.0098], [0.024, 0.0098, 1], [0.024, 0.0078]], 14);
  hose(pen, BLACK, (i) => (i % 2 ? 0.008 : 0.0094), [[1.462, 0.7145, -0.054], [1.445, 0.7165, -0.0545], [1.428, 0.7165, -0.0565], [1.412, 0.712, -0.06]], { n: 9, between: 5 });
}

// The toothed belt that turns the camshaft. One sees it only when its cover is off.
function toothedBelt(pen) {
  const z = E.z0 - 0.004, cam = [...CAM, 0.049], crank = [E.mid - 0.014, 0.4, 0.027], roller = [E.x0 + 0.042, 0.52, 0.021];
  for (const [x, y, r] of [cam, crank]) {
    const teeth = r > 0.04 ? 36 : 20, ring = (far, deep) => Array.from({ length: teeth * 2 }, (_, i) => { const t = (i / teeth / 2) * TURN, d = r - (i % 2 ? 0 : deep); return [x + Math.cos(t) * d, y + Math.sin(t) * d, z - far]; });
    loft(pen, BRIGHT, [ring(0.002, 0.0022), ring(0.024, 0.0022)]);
    turned(pen, r > 0.04 ? DARK : BRIGHT, [x, y, z - 0.024], LEFT, [[0, r - 0.001, 1], [0.001, r - 0.003], [0.001, r * 0.78], [-0.006, r * 0.72], [-0.006, r * 0.34], [0.002, r * 0.3], [0.003, 0]], teeth);
    nut(pen, [x, y, z - 0.026], LEFT, 0.0075, 0);
  }
  turned(pen, BRIGHT, [roller[0], roller[1], z], LEFT, [[0, roller[2]], [0.024, roller[2], 1], [0.024, 0.012], [0.028, 0.0105, 1]], 18);
  // The belt around all three
  const all = [cam, crank, roller].flatMap(([x, y, r], k) => dots(x, y, r + (k === 2 ? -0.003 : 0.0015), 40)), hull = [], side = [...all].sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  for (const list of [side, [...side].reverse()]) { const from = hull.length; for (const p of list) { while (hull.length > from + 1) { const [a, b] = hull.slice(-2); if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break; hull.pop(); } hull.push(p); } hull.pop(); }
  const loop = (far, d) => { const c = hull.reduce((s, p) => [s[0] + p[0] / hull.length, s[1] + p[1] / hull.length], [0, 0]); return hull.map(([x, y]) => { const l = Math.hypot(x - c[0], y - c[1]); return [x + ((x - c[0]) / l) * d, y + ((y - c[1]) / l) * d, z - far]; }); };
  loft(pen, RUBBER, [loop(0.004, 0), loop(0.004, 0.003), loop(0.022, 0.003), loop(0.022, 0)]);
}
// Its cover: round above, where the wheel of the camshaft is
function beltCover(pen) {
  turned(pen, GLOSS, [E.mid + 0.005, 0.664, E.z0 - 0.0015], LEFT, [[-0.009, 0.05], [-0.009, 0.0725, 1], [0.03, 0.0725], [0.041, 0.0712], [0.0475, 0.0665], [0.05, 0.0575], [0.0503, 0.03]], 36);
  const on = plane([E.mid - 0.002, 0.49, E.z0 - 0.0015], [-1, 0, 0], UP);
  pebble(pen, BLACK, on, [[-0.05, -0.15], [0.045, -0.15], [0.062, -0.13], [0.066, -0.05], [0.07, 0.05], [0.066, 0.16], [-0.076, 0.16], [-0.074, 0.05], [-0.062, -0.05], [-0.06, -0.13]], [[0, 0], [0, 0.034], [0.0025, 0.0405], [0.008, 0.0435]]);
  for (const [u, v] of [[-0.058, 0.09], [0.055, 0.09], [-0.045, -0.1], [0.045, -0.1]]) { turned(pen, BLACK, on(u, v, 0.034), LEFT, [[0, 0.013], [0.012, 0.011, 1]], 12); bolt(pen, GOLD, on(u, v, 0.046), LEFT, 0.006, 0.005); }
}

// What holds the engine on the left: a strong arm of pressed sheet, bent like a C, with two bolts at each end. Its edges stand up a little.
function mounting(pen) {
  const arm = [[1.496, -0.372, 0.03], [1.53, -0.3745, 0.0295], [1.561, -0.3805, 0.024], [1.6, -0.3835, 0.0195], [1.635, -0.381, 0.0195], [1.66, -0.368, 0.0225], [1.677, -0.344, 0.024], [1.681, -0.31, 0.0235], [1.681, -0.279, 0.0225]], line = spline(arm, 3);
  const way = (i) => { const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, (a[0] - b[0]) / l]; }, form = [[1, -0.028], [1, 0.0005], [0.96, 0.0032], [0.88, 0.0032], [0.8, 0.0002], [-0.8, 0.0002], [-0.88, 0.0032], [-0.96, 0.0032], [-1, 0.0005], [-1, -0.028]];
  const rings = line.map(([x, z, w], i) => { const [a, b] = way(i), y = 0.6905 + 0.007 * soft(0.3, 0, Math.abs(i / (line.length - 1) - 0.42)); return form.map(([k, h]) => [x + a * w * k, y + h, z + b * w * k]); });
  const shut = (ring) => ring.map((p) => [mix(p[0], (ring[0][0] + ring.at(-1)[0]) / 2, 0.02), Math.min(p[1], ring[4][1]) - 0.028, mix(p[2], (ring[0][2] + ring.at(-1)[2]) / 2, 0.02)]);
  loft(pen, GLOSS, [shut(rings[0]), rings[0], ...rings, rings.at(-1), shut(rings.at(-1))], { closed: false, out: UP });
  for (const [x, z] of [[1.514, -0.366], [1.5395, -0.368], [1.6815, -0.293], [1.6825, -0.331]]) { turned(pen, GOLD, [x, 0.6908, z], UP, [[0, 0.0145], [0.002, 0.0142, 1], [0.002, 0.0085]], 18); nut(pen, [x, 0.6918, z], UP, 0.0085, x > 1.6 ? 0.012 : 0); }
  // Beside it the block of rubber in its box of sheet, on the frame
  const box = over(1.589, 0.646, -0.4375); // a little lower than the sheet of the wheel, which reaches over it
  rise(pen, GLOSS, box, [0.036, 0.034], [[0, 0, -0.055, 0.01], [0, 0, -0.004, 0.01], [0.0015, 0.0015, 0.0005, 0.0095], [0.004, 0.004, 0.001, 0.008], [0.0065, 0.0065, -0.0025, 0.007], [0.0085, 0.0085, -0.011, 0.006]], { n: 3 });
  turned(pen, BRIGHT, box(-0.004, 0.002, -0.0115), UP, [[0, 0.0135], [0.0015, 0.013]], 16);
  nut(pen, box(-0.004, 0.002, -0.0105), UP, 0.0072, 0.007);
  turned(pen, RUBBER, [1.589, 0.6, -0.4375], UP, [[-0.04, 0.03], [-0.03, 0.034], [0.01, 0.033]], 16, 0);
}

// Where the smoke goes: a rough casting, never painted, with two upright bosses, and behind it a sheet of bright tin against the heat
function exhaust(pen) {
  for (const z of PLUGS) {
    pebble(pen, ROUGH, plane([E.x1 + 0.0025, 0.598, z], LEFT, UP), panel(-0.029, 0.029, -0.021, 0.021, 0.011, { n: 2 }), [[0, 0], [0, 0.007], [0.001, 0.008]], { back: true });
    hose(pen, ROUGH, 0.0165, [[E.x1 + 0.006, 0.59, z], [E.x1 + 0.03, 0.581, mix(z, -0.0875, 0.05)], [E.x1 + 0.053, 0.55, mix(z, -0.0875, 0.3)], [E.x1 + 0.058, 0.49, mix(z, -0.0875, 0.7)]], { n: 9 });
  }
  hose(pen, ROUGH, (i) => 0.034 - 0.0012 * i, [[E.x1 + 0.058, 0.515, -0.0875], [E.x1 + 0.056, 0.46, -0.0875], [E.x1 + 0.046, 0.4, -0.0875], [E.x1 + 0.036, 0.312, -0.0875]], { n: 14, between: 3 });
  turned(pen, ROUGH, [E.x1 + 0.042, 0.366, -0.0875], [0.15, 1, 0], [[0, 0.03], [0, 0.046], [0.01, 0.046, 1], [0.01, 0.03]], 16, 0);
  // The casting. Its rows go along the engine, each from its upper edge behind down to its lower one in front
  const M = 32, line = spline([[1.6745, 0.588], [1.6755, 0.611], [1.6845, 0.6265], [1.701, 0.6305], [1.7175, 0.6235], [1.7305, 0.6055], [1.7365, 0.578], [1.7365, 0.545], [1.732, 0.5]], 1), last = line.length - 1;
  const boss = (z) => Math.exp(-(((z + 0.038) / 0.0125) ** 2)) + Math.exp(-(((z + 0.146) / 0.0115) ** 2)), valley = (z) => soft(-0.128, -0.112, z) * (1 - soft(-0.072, -0.054, z));
  const rows = Array.from({ length: M + 1 }, (_, i) => {
    const a = i / M, z = mix(0.0135, -0.196, a), end = 1 - Math.sqrt(Math.max(0, 1 - Math.max(0, 1 - Math.min(a, 1 - a) / 0.085) ** 2));
    return line.map(([x, y], k) => {
      const b = k / last, [p, q] = [line[Math.max(0, k - 1)], line[Math.min(last, k + 1)]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [(p[1] - q[1]) / l, (q[0] - p[0]) / l].map((v) => v * 1), out = 0.0085 * boss(z) * soft(0.02, 0.2, b) - 0.021 * valley(z) * (1 - soft(0.22, 0.52, b)) + 0.0018 * Math.sin(z * 210 + b * 7) - end * 0.017;
      return [x + n[0] * out, y + n[1] * out, z + (0.5 - a) * 0.016 * soft(0.5, 1, b)];
    });
  });
  loft(pen, ROUGH, rows, { closed: false, out: [0.6, 0.8, 0] });
  // Screws that look down to the front, and a flange with two more
  for (const [x, y, z, mat] of [[1.739, 0.5925, -0.038, ALU], [1.7455, 0.561, -0.055, ROUGH], [1.7405, 0.5925, -0.146, ALU], [1.7435, 0.556, -0.1, ROUGH], [1.742, 0.551, -0.034, ROUGH]]) { turned(pen, mat, [x - 0.014, y + 0.009, z], [0.88, -0.47, 0], [[0, 0.0125], [0.02, 0.0108], [0.029, 0.0095, 1]], 12, 0); nut(pen, [x + 0.0112, y - 0.0045, z], [0.88, -0.47, 0], 0.0058, 0.004, STEEL); }
  // The tin: bent like half a pipe, with a rim at its right end
  const tin = [[1.606, 0.596, 0.122], [1.631, 0.5985, 0.097], [1.6485, 0.5995, 0.062], [1.6555, 0.6, 0.024], [1.6575, 0.599, -0.03], [1.6575, 0.599, -0.09], [1.657, 0.599, -0.15], [1.655, 0.598, -0.192]], way = tin.map((_, i) => unit(sub(tin[Math.min(tin.length - 1, i + 1)], tin[Math.max(0, i - 1)])));
  loft(pen, BRIGHT, [0, ...tin.keys()].map((i, k) => { const side = unit(cross(way[i], UP)), r = k === 0 ? 0.0275 : k === 1 ? 0.0255 : 0.0222; return Array.from({ length: 11 }, (_, q) => { const t = -0.35 + (q / 10) * (Math.PI + 0.7); return add(add(add(tin[i], way[i], k === 0 ? -0.002 : 0), side, Math.cos(t) * r), UP, Math.sin(t) * r); }); }), { closed: false, out: UP });
}

// Where the mixture comes from: four arms of light metal into one block, on it the carburettor
function intake(pen) {
  const root = [1.37, 0.6, -0.094];
  for (const z of PLUGS) {
    pebble(pen, ALU, plane([E.x0 - 0.0025, 0.612, z], RIGHT, UP), panel(-0.037, 0.037, -0.023, 0.026, 0.012, { n: 2 }), [[0, 0], [0, 0.007], [0.001, 0.008]], { back: true });
    pipe(pen, ALU, [[E.x0 - 0.004, 0.617, z, 0.0352, 0.0215, 2.8], [E.x0 - 0.021, 0.6215, mix(z, root[2], 0.05), 0.0335, 0.022, 2.5], [E.x0 - 0.045, 0.6245, mix(z, root[2], 0.14), 0.031, 0.0225, 2.3], [E.x0 - 0.076, 0.622, mix(z, root[2], 0.36), 0.03, 0.023, 2.3], [E.x0 - 0.115, 0.61, mix(z, root[2], 0.68), 0.031, 0.0235, 2.4]], RIGHT, { n: 14, between: 3 });
  }
  for (const z of [0.0555, -0.0205, -0.1025, -0.1845]) nut(pen, [E.x0 - 0.009, 0.6385, z], UP, 0.0052, 0.007);
  rise(pen, ALU, over(1.362, 0.578, -0.094), [0.085, 0.056], [[0.01, 0.01, 0, 0.02], [0, 0, 0.014, 0.026], [0, 0, 0.036, 0.026], [0.006, 0.006, 0.047, 0.024], [0.02, 0.016, 0.05, 0.018]], { n: 4 });
  // The housing for the water at its right end: a foot at the head, a dome with a plug on it, and the neck for the thick hose
  pipe(pen, ALU, [[1.415, 0.612, -0.035, 0.024, 0.024, 2.6], [1.421, 0.622, 0.01, 0.031, 0.031, 2.6], [1.43, 0.632, 0.044, 0.038, 0.038, 2.5], [1.44, 0.634, 0.074, 0.037, 0.036, 2.4], [1.444, 0.634, 0.092, 0.03, 0.029, 2.2]], AHEAD, { n: 18, between: 3, ends: 2 });
  pipe(pen, ALU, [[1.45, 0.636, 0.058, 0.029, 0.034, 3], [1.472, 0.638, 0.058, 0.0305, 0.036, 3.2], [1.4915, 0.636, 0.057, 0.032, 0.03, 4]], RIGHT, { n: 16, between: 2 });
  const dome = [1.4125, 0.66, 0.047];
  turned(pen, ALU, dome, [0.03, 1, 0], [[0, 0.036], [0.006, 0.0372], [0.009, 0.036, 1], [0.0095, 0.0385], [0.0165, 0.0385], [0.018, 0.037, 1], [0.0185, 0.031], [0.031, 0.0285], [0.043, 0.0235], [0.052, 0.0185], [0.0565, 0.0172], [0.0625, 0.0168], [0.0645, 0.0155], [0.065, 0.0105, 1], [0.0635, 0.0102], [0.0635, 0]], 26, 0);
  turned(pen, COPPER, add(dome, [0.002, 0.0634, 0]), UP, [[0, 0.0098], [0.0014, 0.0092], [0.0016, 0.0062, 1], [0.0004, 0.006], [0.0002, 0]], 18);
  turned(pen, WHITE, add(dome, [0.002, 0.0638, 0]), UP, [[0, 0.0052], [0.0003, 0.005]], 6);
  for (const t of [0.75, 3.7]) nut(pen, add(dome, [Math.cos(t) * 0.0325, 0.0185, Math.sin(t) * 0.0325]), UP, 0.0052, 0);
  turned(pen, ALU, [1.4225, 0.7015, 0.0545], [0.8, 0.28, 0.52], [[0, 0.021], [0.02, 0.0188], [0.042, 0.018], [0.05, 0.018], [0.054, 0.0193], [0.066, 0.0186], [0.07, 0.0172, 1], [0.07, 0.015]], 20, 0);
  turned(pen, ALU, [1.386, 0.67, 0.047], [-0.25, 1, 0], [[0, 0.013], [0.012, 0.0112], [0.04, 0.0108, 1]], 12);
  turned(pen, ALU, [1.436, 0.655, 0.094], [-0.1, 1, 0.12], [[0, 0.013], [0.012, 0.0112], [0.034, 0.0108, 1]], 12);
  turned(pen, WHITE, [1.4035, 0.684, 0.0105], [0.2, 1, -0.3], [[0, 0.0125], [0.012, 0.0125], [0.0145, 0.0112], [0.0148, 0]], 18);
  // A yellow eye for the hook that lifts the engine, and the stay for the cable of the throttle
  turned(pen, GOLD, [1.4835, 0.676, 0.038], [0.15, 1, 0.1], [[0, 0.0175, 1], [0.0035, 0.0175, 1], [0.0035, 0.0092, 1], [0, 0.0092, 1], [0, 0.0175]], 20, 0);
  pebble(pen, GOLD, over(1.4835, 0.6755, 0.056), [[-0.006, -0.011], [0.018, -0.009], [0.03, 0.004], [0.022, 0.011], [-0.006, 0.011]], [[0, 0], [0, 0.003], [0.0006, 0.0035]]);
  bolt(pen, GOLD, [1.4835, 0.679, 0.072], UP, 0.0062, 0.0055);
  pebble(pen, BRIGHT, plane([1.4125, 0.69, 0.0115], [1, 0, -0.55], UP), [[-0.013, -0.03], [0.012, -0.03], [0.012, 0.056], [0.024, 0.066], [0.024, 0.094], [-0.012, 0.094], [-0.013, 0.05]], [[0, 0], [0, 0.0024], [0.0004, 0.0028]], { back: true });
  // The carburettor
  block(pen, ALU, [1.292, 1.386], [0.628, 0.65], [-0.146, -0.044], 0.012, { top: 0.002 });
  block(pen, BRIGHT, [1.3, 1.378], [0.65, 0.712], [-0.14, -0.05], 0.014, { top: 0.004 });
  turned(pen, BRIGHT, [1.335, 0.71, -0.094], UP, [[0, 0.043], [0.026, 0.041]], 20, 0);
  turned(pen, GOLD, [1.38, 0.672, -0.116], AHEAD, [[0, 0.0125], [0.012, 0.0125], [0.016, 0.009, 1]], 12);
  turned(pen, DARK, [1.336, 0.678, -0.049], RIGHT, [[0, 0.02], [0.018, 0.021], [0.026, 0.015]], 16);
  for (const [y, z] of [[0.664, -0.069], [0.694, -0.129], [0.694, -0.069]]) bolt(pen, GOLD, [1.378, y, z], AHEAD, 0.0045, 0.005);
  // The round pump for the petrol beside it, of bright metal: discs one above the other, held together by six screws
  const pump = [1.45, 0.66, -0.2635], up = unit([0.1, 0.97, -0.04]), u = unit(cross(up, RIGHT)), w = cross(up, u), at = (r, t, h) => add(add(add(pump, u, Math.cos(t) * r), w, Math.sin(t) * r), up, h);
  turned(pen, BRIGHT, pump, up, [[-0.05, 0.02], [-0.022, 0.022], [-0.018, 0.0345], [-0.014, 0.0375], [-0.011, 0.0375, 1], [-0.0105, 0.0345], [-0.005, 0.0345], [-0.004, 0.0375], [0, 0.0378, 1], [0.0005, 0.0345], [0.006, 0.0345], [0.0068, 0.0372], [0.0095, 0.0368], [0.0105, 0.034], [0.014, 0.0312], [0.024, 0.029], [0.0275, 0.0262], [0.0282, 0.018], [0.0302, 0.0165], [0.0305, 0.0045], [0.032, 0.0035]], 24);
  for (let i = 0; i < 6; i++) screw(pen, at(0.0335, i * 1.047 + 0.3, 0.0098), up, 0.0028, STEEL);
  pebble(pen, BRIGHT, plane(add(pump, up, 0.0296), RIGHT, AHEAD), panel(-0.0025, 0.0025, -0.024, 0.024, 0.002, { n: 1 }), [[0, 0], [0, 0.0018], [0.0008, 0.0028]]);
  for (const [a, b, c] of [[[1.442, 0.686, -0.252], [1.436, 0.705, -0.2545], [1.4225, 0.7265, -0.2605]], [[1.437, 0.684, -0.242], [1.432, 0.704, -0.2415], [1.4255, 0.7275, -0.2405]]]) hose(pen, BRIGHT, 0.0044, [a, b, c], { n: 8, between: 3, caps: true });
  hose(pen, BRIGHT, 0.0048, [[1.456, 0.68, -0.287], [1.459, 0.688, -0.3], [1.4645, 0.694, -0.315]], { n: 8, between: 2 });
  turned(pen, BLACK, [1.462, 0.6915, -0.31], [0.3, 0.3, -0.9], [[0, 0.007], [0.003, 0.0095], [0.011, 0.0095], [0.015, 0.0065], [0.016, 0]], 14);
  pebble(pen, STEEL, over(1.447, 0.6435, -0.2215), [[-0.026, -0.022], [0.026, -0.026], [0.03, 0.014], [-0.012, 0.036], [-0.026, 0.02]], [[0, 0], [0, 0.0055], [0.0015, 0.007]]);
}

// The air filter: a pan, a ring of folded paper in it, and a lid with twelve ribs
const A = [1.3345, 0.748, -0.094], LEAN = unit([0.045, 1, 0]); // the middle of its floor, and which way it looks: a little to the front
const disc = plane(A, RIGHT, cross(LEAN, RIGHT)); // to the right, to the front, up
const round = (r, high, n, wave = 0) => Array.from({ length: n }, (_, i) => { const t = (i / n) * TURN, d = r - (i % 2 ? wave : 0); return disc(Math.sin(t) * d, Math.cos(t) * d, high); });
function airPan(pen) {
  const n = 44, m = 76;
  loft(pen, BLACK, [round(0.03, -0.004, n), round(0.099, -0.004, n), round(0.108, -0.001, n), round(0.1132, 0.006, n), round(0.1155, 0.028, n), round(0.116, 0.0295, n)]);
  loft(pen, BLACK, [round(0.1155, 0.028, m), round(0.127, 0.0288, m, 0.002), round(0.127, 0.0368, m, 0.002), round(0.115, 0.0372, m)]);
  loft(pen, BLACK, [round(0.1135, 0.036, n), round(0.111, 0.008, n), round(0.092, 0, n), round(0.045, 0, n)], { inside: true });
  turned(pen, BLACK, disc(0, 0, 0), LEAN, [[-0.012, 0.046], [0.004, 0.046, 1], [0.004, 0.04]], 24, 0);
}
function airPaper(pen) {
  const n = 96;
  loft(pen, PAPER, [round(0.096, 0.006, n, 0.007), round(0.096, 0.036, n, 0.007)]);
  loft(pen, PAPER, [round(0.068, 0.036, n, 0.006), round(0.068, 0.006, n, 0.006)], { inside: true });
  for (const [a, b] of [[0.002, 0.007], [0.035, 0.04]]) loft(pen, AMBER, [round(0.066, a, 36), round(0.098, a, 36), round(0.0995, (a + b) / 2, 36), round(0.098, b, 36), round(0.066, b, 36), round(0.0645, (a + b) / 2, 36), round(0.066, a, 36)], { out: null });
}
function airLid(pen) {
  const n = 44, top = 0.062;
  loft(pen, BLACK, [round(0.1138, 0.0377, n), round(0.1158, 0.0384, n), round(0.1158, 0.0445, n), round(0.112, 0.0515, n), round(0.1055, 0.0562, n), round(0.1008, 0.057, n), round(0.0985, 0.0596, n), round(0.0958, 0.0602, n), round(0.0762, 0.0612, n), round(0.074, 0.0628, n), round(0.041, 0.0646, n), round(0.0368, 0.0632, n), round(0.0295, top - 0.0085, n), round(0.0205, top - 0.0166, n), round(0.0145, top - 0.0185, n), round(0, top - 0.0185, n)], { out: LEAN });
  // The ribs from the middle to the edge
  for (let i = 0; i < 12; i++) {
    const t = ((i - 0.2) / 12) * TURN, way = [Math.sin(t), Math.cos(t)], at = (r, w, h) => disc(way[0] * r + way[1] * w, way[1] * r - way[0] * w, h);
    const rib = [[0.0385, 0.0018, 0.0634, 0.0004], [0.0405, 0.0023, 0.0644, 0.0032], [0.045, 0.0025, 0.0644, 0.0042], [0.072, 0.0024, 0.063, 0.0042], [0.078, 0.0024, 0.0611, 0.0052], [0.0965, 0.0023, 0.06, 0.005], [0.1015, 0.0023, 0.0571, 0.0066], [0.1075, 0.0022, 0.0552, 0.006], [0.1125, 0.0019, 0.0511, 0.0042], [0.1155, 0.0013, 0.0462, 0.001]];
    loft(pen, BLACK, rib.map(([r, w, low, high]) => [[-1.7, -0.0006], [-1, high * 0.72], [-0.45, high], [0.45, high], [1, high * 0.72], [1.7, -0.0006]].map(([a, h]) => at(r, w * a, low + h))), { closed: false, out: LEAN });
  }
  // The nut with its two wings
  turned(pen, GOLD, disc(0, 0, top - 0.0185), LEAN, [[0, 0.0135], [0.0018, 0.0132, 1], [0.0018, 0.0075], [0.008, 0.0062], [0.0105, 0.0055, 1]], 16);
  turned(pen, COPPER, disc(0, 0, top - 0.009), LEAN, [[0, 0.0036], [0.0095, 0.0036], [0.0105, 0.0026, 1]], 10);
  for (const s of [-1, 1]) {
    const wing = plane(disc(0, 0, top - 0.0145), unit(sub(disc(0.9 * s, -0.45 * s), disc(0, 0))), LEAN);
    pebble(pen, GOLD, (u, v, c) => wing(u, v, c - 0.0009), [[0.0045, -0.001], [0.0105, 0.0035], [0.0165, 0.0085], [0.018, 0.0125], [0.0165, 0.0155], [0.0125, 0.0145], [0.0085, 0.009], [0.0045, 0.0055]], [[0, 0], [0, 0.0018]], { back: true });
  }
  // Four clips of wire hold it down
  for (const t of [0.93, 2.42, 3.86, 5.42]) {
    const way = [Math.sin(t), Math.cos(t)], at = (r, w, h) => disc(way[0] * r + way[1] * w, way[1] * r - way[0] * w, h);
    for (const w of [-0.0065, 0.0065]) hose(pen, WIRE, 0.0013, [at(0.126, w, 0.02), at(0.1315, w, 0.031), at(0.1285, w, 0.0455), at(0.12, w * 0.8, 0.0525), at(0.1125, w * 0.5, 0.0535)], { n: 5, between: 3 });
    hose(pen, WIRE, 0.0015, [at(0.128, -0.0095, 0.0335), at(0.131, 0, 0.036), at(0.128, 0.0095, 0.0335)], { n: 5, between: 2 });
    hose(pen, WIRE, 0.0013, [at(0.1305, -0.0065, 0.041), at(0.1355, -0.002, 0.044), at(0.1355, 0.003, 0.0435), at(0.1305, 0.0065, 0.041)], { n: 5, between: 3 });
  }
}
// The wide flat pipe over the engine that brings the air, down in front of it and to the left corner
function airDuct(pen) {
  const M = -0.1155, neck = [[1.43, 0.7625, -0.1105, 0.052, 0.0155, 9], [1.4545, 0.7645, -0.111, 0.0535, 0.016, 9], [1.4605, 0.7695, -0.1115, 0.0545, 0.0185, 9], [1.488, 0.7695, M, 0.0555, 0.0185, 9]];
  pipe(pen, SATIN, neck, RIGHT, { n: 20 });
  pipe(pen, SATIN, [[1.487, 0.7695, M, 0.0555, 0.0185, 9], [1.487, 0.7695, M, 0.0592, 0.0215, 9], [1.4945, 0.769, M - 0.0015, 0.0598, 0.0215, 9], [1.495, 0.769, M - 0.0015, 0.0575, 0.019, 9]], RIGHT, { n: 20 });
  // On the neck a raised field with two oval holes
  const field = plane([1.4725, 0.7879, -0.115], RIGHT, [1, 0, 0]);
  pebble(pen, SATIN, field, panel(-0.036, 0.034, -0.0095, 0.0105, 0.008, { n: 3 }), [[0, -0.001], [0.0005, 0.0012], [0.0018, 0.002]]);
  for (const u of [-0.0245, 0.0215]) pebble(pen, SATIN, field, dots(u, 0.0005, 0.0068, 14).map(([a, b]) => [a, b * 1.15]), [[0, 0.0016], [0.0008, 0.0032], [0.002, 0.0034], [0.003, 0.0022], [0.0035, 0.002]], { lid: NIGHT });
  const rows = [
    [1.4945, 0.769, -0.117, 0.0572, 0.0188, 9], [1.518, 0.7675, -0.1225, 0.0588, 0.0182, 9], [1.548, 0.7645, -0.1313, 0.0565, 0.0172, 8.5], [1.573, 0.7618, -0.1406, 0.052, 0.0165, 8], [1.597, 0.7588, -0.1494, 0.0485, 0.016, 8], [1.622, 0.7568, -0.1592, 0.0455, 0.0157, 7.5],
    [1.646, 0.752, -0.1689, 0.0415, 0.0168, 7], [1.669, 0.7365, -0.1797, 0.038, 0.0205, 6], [1.692, 0.7075, -0.1931, 0.0365, 0.0255, 4.5], [1.7125, 0.6755, -0.208, 0.036, 0.0295, 3.2], [1.733, 0.647, -0.2255, 0.036, 0.0325, 2.5], [1.7505, 0.632, -0.2475, 0.0355, 0.034, 2.1], [1.7605, 0.6275, -0.272, 0.035, 0.0345, 2],
  ];
  pipe(pen, SATIN, rows, RIGHT, { n: 22, between: 2 });
  // Its two halves meet at both sides in a flange with short pieces to hold them
  for (const s of [-1, 1]) {
    const seam = rows.slice(1, 9).map(([x, y, z, w]) => [x, y + 0.0035, z + s * (w + 0.0008)]);
    pipe(pen, SATIN, seam.map((p) => [...p, 0.0032, 0.0022, 3]), RIGHT, { n: 6, between: 2, ends: 3 });
    for (let i = 1; i < 7; i++) brick(pen, SATIN, over(...mix3(seam[i], seam[Math.min(7, i + 1)], 0.3)), s * 0.0015, 0, 0.0038, 0.0085, 0.0046, { from: -0.002 });
  }
  // A round lid with a rim where it goes down
  const dial = plane([1.6905, 0.7315, -0.1915], RIGHT, unit([0.72, -0.69, 0]));
  pebble(pen, SATIN, dial, dots(0, 0.002, 0.0305, 26), [[0, -0.006], [0, 0.0012], [0.0008, 0.0022], [0.0024, 0.0024], [0.0032, 0.0016]]);
  // A ring of yellow wire with an eye holds the next piece: flat and wide, along the radiator to the left
  const ring = [1.7575, 0.6285, -0.2645], way = unit([0.42, -0.2, -0.88]);
  for (const d of [-0.0022, 0.0022]) turned(pen, GOLD, add(ring, way, d), way, [[-0.0014, 0.0362], [0, 0.0384], [0.0014, 0.0362]], 28, 0);
  hose(pen, GOLD, 0.0016, [[1.7215, 0.6485, -0.2725], [1.712, 0.659, -0.2705], [1.703, 0.663, -0.279], [1.7045, 0.6605, -0.2905], [1.713, 0.6565, -0.292], [1.7185, 0.655, -0.2835], [1.713, 0.6585, -0.2725], [1.7025, 0.6615, -0.2675], [1.697, 0.661, -0.2745]], { n: 6, between: 3, caps: true });
  pipe(pen, SATIN, [[1.7555, 0.629, -0.259, 0.0365, 0.036, 2], [1.759, 0.628, -0.268, 0.0365, 0.036, 2], [1.7625, 0.627, -0.277, 0.0362, 0.0357, 2]], RIGHT, { n: 26 });
  pipe(pen, SATIN, [[1.7605, 0.6272, -0.2735, 0.0338, 0.033, 2.1], [1.765, 0.6265, -0.286, 0.0338, 0.033, 2.2], [1.766, 0.627, -0.3, 0.0305, 0.029, 2.8], [1.7665, 0.6275, -0.322, 0.0285, 0.0235, 4], [1.7655, 0.628, -0.36, 0.0282, 0.021, 5.5], [1.7625, 0.6285, -0.41, 0.0282, 0.0205, 6], [1.7585, 0.6285, -0.455, 0.0275, 0.0205, 6], [1.757, 0.628, -0.476, 0.028, 0.022, 5], [1.7575, 0.6275, -0.487, 0.0305, 0.026, 3.2]], RIGHT, { n: 24, between: 2 });
  const bellows = Array.from({ length: 21 }, (_, i) => { const t = i / 20, r = i % 2 ? 1 : 0.76; return [1.7575 + 0.012 * t * t, 0.6275 - 0.003 * t, mix(-0.487, -0.6, t), 0.0345 * r, 0.032 * r, 2.2]; });
  pipe(pen, SATIN, bellows, AHEAD, { n: 20 });
}

// What makes the sparks: the distributor with its blue cap, and a lead to each plug
function ignition(pen) {
  const d = [1.562, 0.625, E.z1 + 0.051];
  turned(pen, ALU, d, RIGHT, [[-0.05, 0.036], [-0.006, 0.0365], [0.004, 0.03], [0.02, 0.029], [0.022, 0.0345], [0.028, 0.0345], [0.03, 0.03], [0.036, 0.0375], [0.06, 0.0395], [0.064, 0.041, 1]], 24, 0);
  turned(pen, BLUE, add(d, RIGHT, 0.064), RIGHT, [[0, 0.041], [0.004, 0.0425], [0.022, 0.0415], [0.03, 0.037], [0.036, 0.031], [0.0375, 0.018], [0.0375, 0]], 26, 0);
  for (const s of [-1, 1]) turned(pen, BLUE, add(d, [s * 0.041, -0.012 * s, 0.064]), RIGHT, [[0, 0.008], [0.013, 0.008], [0.015, 0.0065, 1]], 10);
  for (const s of [-1, 1]) turned(pen, BRIGHT, add(d, [s * 0.041, -0.012 * s, 0.079]), RIGHT, [[0, 0.0045], [0.002, 0.004]], 8);
  // In front of it a bright plate with rivets, and the round can that shifts the spark
  const tin = over(1.6155, 0.6465, 0.15);
  pebble(pen, BRIGHT, tin, [[-0.027, -0.012], [0.005, -0.02], [0.026, -0.018], [0.027, 0.014], [-0.026, 0.016]], [[0, 0], [0, 0.0028], [0.0005, 0.0034]], { back: true });
  for (const [u, v] of [[-0.021, 0.009], [-0.02, -0.006], [0.019, 0.007], [0.019, -0.011]]) { turned(pen, STEEL, tin(u, v, 0.0034), UP, [[0, 0.0042], [0.0016, 0.0036], [0.002, 0.0022]], 10); flat(pen, NIGHT, tin, 0.0055, dots(u, v, 0.0012, 6)); }
  for (const [u, v] of [[-0.008, 0.006], [0.001, 0.009], [0.008, 0.002], [0.002, -0.009], [-0.009, -0.007]]) flat(pen, NIGHT, tin, 0.0036, dots(u, v, 0.0014, 7));
  turned(pen, BRIGHT, [1.609, 0.629, 0.17], [0.93, -0.16, 0.06], [[-0.004, 0.008], [0.012, 0.008], [0.013, 0.021], [0.0165, 0.0238], [0.0185, 0.0238, 1], [0.0195, 0.0215], [0.0215, 0.0215], [0.0225, 0.0236], [0.025, 0.0232], [0.031, 0.019], [0.036, 0.0095], [0.043, 0.0055], [0.048, 0.0045, 1]], 24);
  brick(pen, WHITE, over(1.563, 0.6625, 0.0945), 0, 0, 0.0036, 0.026, 0.0158, { from: -0.012 });
  for (let i = 0; i < 6; i++) flat(pen, NIGHT, over(1.545 + i * 0.0065, 0.6667, 0.0945), 0, rect(-0.0028, i % 5 ? -0.0006 : 0.0018, -0.0005, 0.0005));
  // Towers for the leads, on each a boot that bends to the front
  const tower = (i) => { const t = 0.62 + i * 1.257; return add(d, [Math.cos(t) * 0.0255, Math.sin(t) * 0.0255, 0.097]); }, order = [0, 1, 4, 3], side = [[0, 0.0078], [0.0078, 0.0078], [0, 0], [0.0078, 0]]; // which tower goes to which plug, and how the leads lie beside each other
  PLUGS.forEach((z, i) => {
    const p = tower(order[i]), [a, b] = side[i], bend = add(p, [0.0045, 0.001, 0.0285]), next = add(bend, [0.0275, -0.002, 0.005]), k = 3 - i;
    turned(pen, BLUE, p, RIGHT, [[0, 0.0105], [0.012, 0.0095, 1]], 12);
    bar(pen, RUBBER, [add(p, RIGHT, 0.009), add(p, RIGHT, 0.017), bend, add(bend, [0.0135, -0.001, 0.0046]), next], (q) => (q < 2 ? 0.009 : 0.0076), { n: 8, ends: true });
    const way = [next, [Math.max(next[0] + 0.012, 1.648 + k * 0.006), mix(next[1], 0.654, 0.6), 0.2545 - k * 0.0005], [1.6675 + k * 0.0078, 0.655 - k * 0.0015, 0.22], [1.67 + k * 0.0092, 0.66 - k * 0.0035, 0.18], [1.662 + k * 0.0085, 0.669 - k * 0.0028, 0.152], [1.6445 + a + k * 0.003, 0.682 + b - k * 0.001, 0.12], [1.635 + a, 0.6905 + b, 0.091]];
    for (const [at, x, y] of [[0.045, 1.6405, 0.686], [0, 1.6535, 0.678], [-0.05, 1.6595, 0.6745], [-0.1, 1.6645, 0.673], [-0.145, 1.667, 0.672]]) if (at > z + 0.075) way.push([x + a, y + b, at]);
    way.push([1.6715 + a * 0.5, 0.663, z + 0.066], [1.6685, 0.6445, z + 0.044]);
    hose(pen, BLACK, 0.0037, way, { n: 6 });
    bar(pen, RUBBER, [[E.x1 - 0.008, 0.6235, z - 0.002], [E.x1 + 0.006, 0.63, z + 0.007], [E.x1 + 0.0165, 0.6375, z + 0.023], [E.x1 + 0.0265, 0.6442, z + 0.046]], (q) => [0.0088, 0.0088, 0.0078, 0.0062][q], { n: 8, ends: true });
  });
  // The fifth goes back to the coil at the bulkhead
  const p = tower(2), bend = add(p, [-0.0045, 0.001, 0.0275]);
  turned(pen, BLUE, p, RIGHT, [[0, 0.0105], [0.012, 0.0095, 1]], 12);
  bar(pen, RUBBER, [add(p, RIGHT, 0.009), add(p, RIGHT, 0.017), bend, add(bend, [-0.0135, 0.001, 0.0046]), add(bend, [-0.0275, 0.001, 0.005])], (q) => (q < 2 ? 0.009 : 0.0076), { n: 8, ends: true });
  hose(pen, BLACK, 0.0037, [add(bend, [-0.0275, 0.001, 0.005]), [1.465, 0.637, 0.253], [1.415, 0.646, 0.226], [1.36, 0.66, 0.171], [1.3, 0.673, 0.13], [1.25, 0.68, 0.1], [1.205, 0.688, 0.0905]], { n: 7, between: 4 });
  // The clips that keep them together, one at the corner of the cover, one at its front
  for (const [x, y, z] of [[1.6365, 0.6945, 0.091], [1.663, 0.6785, -0.0585]]) {
    rise(pen, BLACK, over(x, y, z), [0.0036, 0.0125], [[0, 0, -0.0125, 0.0015], [0, 0, 0.0115, 0.0015], [0.0008, 0.0008, 0.0125, 0.001]], { n: 1 });
    pebble(pen, BLACK, over(x - 0.014, y - 0.0135, z), panel(-0.0045, 0.0045, -0.012, 0.012, 0.002, { n: 1 }), [[0, 0], [0, 0.003]], { back: true });
  }
}

// The gearbox: a bell on the end of the engine, then a ribbed case of light metal; in front of it the starter
function gearbox(pen) {
  const c = [E.mid, 0.44, E.z1 + 0.0015];
  // Its bell is hollow: the clutch turns in there, and slides on the shaft in the middle
  turned(pen, CASE, c, RIGHT, [[0.0825, 0], [0.0825, 0.0815, 1], [0.034, 0.119], [0, 0.1285, 1], [0, 0.139, 1], [0.011, 0.139], [0.013, 0.134], [0.034, 0.128], [0.066, 0.108], [0.086, 0.094]], 32);
  turned(pen, BRIGHT, add(c, [0, 0, 0.082]), LEFT, [[0, 0.03], [0.012, 0.028], [0.014, 0.0165, 1], [0.03, 0.0165, 1], [0.03, 0.0085, 1], [0.07, 0.0085, 1], [0.074, 0.006]], 16);
  for (let i = 0; i < 9; i++) { const t = (i / 9) * TURN + 0.2; turned(pen, CASE, add(c, [Math.cos(t) * 0.133, Math.sin(t) * 0.133, 0]), RIGHT, [[0, 0.013], [0.018, 0.0115, 1]], 10, true); bolt(pen, GOLD, add(c, [Math.cos(t) * 0.133, Math.sin(t) * 0.133, 0.018]), RIGHT, 0.0062, 0.006); }
  for (let i = 0; i < 10; i++) { const t = (i / 10) * TURN, r = (a, d, z) => add(c, [Math.cos(t + d) * a, Math.sin(t + d) * a, z]); for (const s of [-1, 1]) pen.look(CASE, [r(0.13, 0, 0.022), r(0.132, 0, 0.036), r(0.112, 0, 0.068), r(0.098, 0, 0.086)], [-Math.sin(t) * s, Math.cos(t) * s, 0]); }
  // The case: nearly a box. Four ribs go around its upper half, the others along it
  const form = (z) => { const t = clamp01((z - 0.165) / 0.2); return [mix(0.091, 0.082, t), mix(0.0885, 0.0845, t)]; }, bow = (v) => Math.sign(v) * Math.abs(v) ** 0.4;
  pipe(pen, CASE, [0.165, 0.2, 0.3, 0.372].map((z) => [c[0] - 0.002, 0.451, z, ...form(z), 5]), AHEAD, { n: 24 });
  for (let i = 0; i < 4; i++) {
    const z = 0.196 + i * 0.044, [w, h] = form(z), half = (far, k) => Array.from({ length: 13 }, (_, q) => { const t = -0.2 + (q / 12) * (Math.PI + 0.4); return [c[0] - 0.002 + bow(Math.cos(t)) * (w + k), 0.451 + bow(Math.sin(t)) * (h + k), z + far]; });
    loft(pen, CASE, [half(-0.0034, -0.001), half(-0.0024, 0.005), half(0.0024, 0.005), half(0.0034, -0.001)], { closed: false, out: UP });
  }
  // Ribs along it, so that its top is a grid
  for (const dx of [-0.05, -0.018, 0.014, 0.046]) loft(pen, CASE, [0.176, 0.27, 0.372].map((z) => { const [w, h] = form(z), y = 0.451 + h * (1 - (Math.abs(dx) / w) ** 5) ** 0.2; return [[-0.0036, -0.002], [-0.0026, 0.0042], [0.0026, 0.0042], [0.0036, -0.002]].map(([a, b]) => [c[0] + dx + a, y + b, z]); }), { closed: false, out: UP });
  // Its end cover
  pipe(pen, CASE, [[0.37, 0.087, 0.0895], [0.379, 0.087, 0.0895], [0.3815, 0.083, 0.0855], [0.398, 0.079, 0.081], [0.404, 0.072, 0.074]].map(([z, w, h]) => [c[0] - 0.002, 0.451, z, w, h, 5]), AHEAD, { n: 24, ends: 2 });
  for (let i = 0; i < 6; i++) { const t = (i / 6) * TURN + 0.4; bolt(pen, GOLD, [c[0] - 0.002 + bow(Math.cos(t)) * 0.0795, 0.451 + bow(Math.sin(t)) * 0.082, 0.381], RIGHT, 0.0052, 0.005); }
  // The lever that the cable of the clutch pulls
  turned(pen, BRIGHT, [c[0] - 0.062, 0.535, 0.14], UP, [[0, 0.009], [0.018, 0.009, 1]], 10);
  bar(pen, BRIGHT, [[c[0] - 0.062, 0.551, 0.14], [c[0] - 0.04, 0.5515, 0.156], [c[0] - 0.008, 0.551, 0.178]], 0.0048, { n: 8, ends: true, flat: 0.6 });
  // On top the stay for its cables, with a yellow lever
  pebble(pen, cast(0x6a5a45), over(1.522, 0.583, 0.232), [[-0.045, -0.03], [0.04, -0.028], [0.043, 0.012], [0.008, 0.02], [-0.043, 0.016]], [[0, 0], [0, 0.0035], [0.0007, 0.0042]], { back: true });
  for (const z of [-0.03, 0.028]) { turned(pen, DARK, [1.519, 0.53, 0.232 + z], UP, [[0, 0.008], [0.054, 0.008]], 8, 0); nut(pen, [1.519, 0.587, 0.232 + z], UP, 0.0062, 0.003); }
  pipe(pen, GOLD, [[1.496, 0.594, 0.246, 0.0062, 0.0016, 6], [1.52, 0.6, 0.239, 0.0062, 0.0016, 6], [1.541, 0.6, 0.232, 0.0055, 0.0016, 6], [1.55, 0.592, 0.229, 0.0055, 0.0016, 6]], RIGHT, { n: 8, between: 2, ends: 3 });
  // The starter, behind
  turned(pen, DARK, [E.x0 - 0.048, 0.455, 0.1], LEFT, [[0, 0.03], [0.012, 0.0335], [0.115, 0.0335, 1], [0.116, 0.035], [0.13, 0.034], [0.138, 0.026], [0.142, 0.012]], 20, true);
  turned(pen, STEEL, [E.x0 - 0.042, 0.506, 0.092], LEFT, [[0, 0.017], [0.055, 0.017, 1], [0.055, 0.014], [0.064, 0.013], [0.066, 0.005]], 14, true);
}

// What the engine drives with a belt at its left end: the dynamo in front, low down, and the pump for the water
function dynamo(pen) {
  const a = [1.7, 0.512, -0.272], z = E.z0 - 0.086;
  turned(pen, ALU, a, LEFT, [[0, 0.02], [0.004, 0.042], [0.012, 0.051], [0.03, 0.0525, 1], [0.031, 0.0495], [0.056, 0.0495, 1], [0.057, 0.0525], [0.078, 0.051], [0.088, 0.04], [0.093, 0.018]], 26, true);
  for (let i = 0; i < 14; i++) for (const [far0, r0, far1, r1, w0, w1] of [[0.0915, 0.0255, 0.0884, 0.0385, 0.0028, 0.0042], [0.0802, 0.0492, 0.0862, 0.0426, 0.0062, 0.005]]) {
    const t = (i / 14) * TURN, c = Math.cos(t), s = Math.sin(t), at = (far, r, w) => [a[0] + c * r - s * w, a[1] + s * r + c * w, a[2] - far - 0.0006];
    pen.look(NIGHT, [at(far0, r0, -w0), at(far0, r0, w0), at(far1, r1, w1), at(far1, r1, -w1)], LEFT);
  }
  bar(pen, ALU, [[a[0] - 0.02, a[1] + 0.044, a[2] - 0.012], [a[0] - 0.045, a[1] + 0.066, a[2] - 0.012], [E.x1 - 0.004, a[1] + 0.08, a[2] - 0.012]], 0.008, { n: 8, ends: true, flat: 0.7 });
  for (const s of [0.6, 1.5, 2.4]) { turned(pen, ALU, [a[0] + Math.cos(s) * 0.0475, a[1] + Math.sin(s) * 0.0475, a[2] - 0.018], LEFT, [[0, 0.0085], [0.056, 0.0085]], 9, true); bolt(pen, GOLD, [a[0] + Math.cos(s) * 0.0475, a[1] + Math.sin(s) * 0.0475, a[2] - 0.074], LEFT, 0.005, 0.005); }
  const wheels = [[a[0], a[1], 0.032], [E.mid - 0.012, 0.4, 0.06], [E.mid - 0.045, 0.54, 0.044]];
  for (const [x, y, r] of wheels) {
    turned(pen, r > 0.035 ? DARK : BRIGHT, [x, y, z + 0.008], LEFT, [[0, r - 0.004], [0.004, r + 0.002], [0.006, r + 0.002, 1], [0.011, r - 0.004], [0.016, r + 0.002, 1], [0.018, r + 0.002], [0.0185, r - 0.004, 1], [0.0185, r * 0.72, 1], [0.01, r * 0.62], [0.01, r * 0.3], [0.02, r * 0.26, 1]], 18, true);
    nut(pen, [x, y, z - 0.012], LEFT, Math.min(0.0085, r * 0.24), 0);
    if (r > 0.035) turned(pen, STEEL, [x, y, E.z0 - 0.034], LEFT, [[0, r * 0.4], [E.z0 - 0.042 - z, r * 0.4]], 14, 0);
  }
  turned(pen, BRIGHT, [a[0], a[1], a[2] - 0.09], LEFT, [[0, 0.0085], [a[2] - 0.098 - z, 0.0085]], 10, 0);
  const side = wheels.flatMap(([x, y, r]) => dots(x, y, r - 0.001, 48)).sort((p, q) => p[0] - q[0] || p[1] - q[1]), hull = [];
  for (const list of [side, [...side].reverse()]) { const from = hull.length; for (const p of list) { while (hull.length > from + 1) { const [q, w] = hull.slice(-2); if ((w[0] - q[0]) * (p[1] - q[1]) - (w[1] - q[1]) * (p[0] - q[0]) > 0) break; hull.pop(); } hull.push(p); } hull.pop(); }
  const m = hull.reduce((s, p) => [s[0] + p[0] / hull.length, s[1] + p[1] / hull.length], [0, 0]), loop = (far, d) => hull.map(([x, y]) => { const l = Math.hypot(x - m[0], y - m[1]); return [x + ((x - m[0]) / l) * d, y + ((y - m[1]) / l) * d, z - far]; });
  loft(pen, RUBBER, [loop(-0.0005, -0.003), loop(-0.003, 0.0035), loop(0.0065, 0.0035), loop(0.004, -0.003)]);
}

export function engine({ out, rod, BONE, LOOSE }) {
  out.dim = bay;
  const body = BONE.body, X = [1.822, 1.8715], high = 0.686;
  crossbar({ out, body, X, high });
  looms({ out, body, high });
  for (const [part, make] of Object.entries({ block: engineBlock, pistons, clutch, camshaft, head: cylinderHead, cover: valveCover, belt: toothedBelt, timing: beltCover, mount: mounting, exhaust, intake, pan: airPan, paper: airPaper, lid: airLid, duct: airDuct, ignition, gearbox, dynamo, radiator, fan, hoses, battery, tank: waterTank, brake, steering })) make(out.part(LOOSE[part]));
  prop(rod, X, high);
}
export { bay, walls };
