// The roof of the Saga from inside and the cranks of its rear windows, as on the photos of a restored one from 1990: black, closed all around, and free where something turns.
import test from 'node:test';
import assert from 'node:assert/strict';
import { C } from '../src/life/cabinpaint.js';
import { ALL, BONE, BONES, LOOSE, movingShape } from '../src/life/carparts.js';
import { K } from '../src/life/carshapes.js';
import { AXLE, KNOB, LONG, TURNS } from '../src/life/sagacranks.js';
import { ceiling } from '../src/life/sagaroof.js';
import { first, parts } from './carlook.js';

const shape = movingShape({ id: 'saga' }), { triangles, points } = parts(shape), GLASS = 9;
const high = { triangles: triangles.filter((t) => t.part !== BONE.driver && t.part !== BONE.wiper && t.part !== BONE.wiper + 1 && t.corners.some(({ at: [x, y] }) => y > 0.86 && x > -1.7 && x < 1.2)) };
const GRIP = 0x1c1c1e, VISOR = 0x303032, EDGED = 0x1b1c1e; // the colours of the grips, of the sun visors and of the padded edge around the doors, with which that cover begins
const inside = high.triangles.filter((t) => t.part === BONE.body && [C.lining, C.hide, C.hard].includes(t.corners[0].kind)), near = (t, x, y, z, far) => t.corners.every(({ at }) => Math.hypot(at[0] - x, at[1] - y, Math.abs(at[2]) - z) < far);

test('from the seats one sees neither paint nor sky beside the windows', () => {
  let looks = 0, backs = 0;
  const wrong = [], step = 0.1;
  for (const eye of [[-0.05, 1.1, 0.34], [-0.55, 1.08, 0], [-0.55, 1.06, -0.42]]) for (let up = -0.1; up < 1.55; up += step) for (let turn = 0; turn < Math.PI * 2; turn += step / Math.max(0.2, Math.cos(up))) {
    const hit = first(high, eye, [Math.cos(turn) * Math.cos(up), Math.sin(up), Math.sin(turn) * Math.cos(up)]);
    looks++;
    if (!hit || hit.piece.corners[0].kind === K.paint) wrong.push(`${hit?.what ?? 'nothing'} from ${eye}, ${turn.toFixed(2)} around, ${up.toFixed(2)} up`);
    else if (!hit.outside && hit.piece.corners[0].kind !== GLASS) backs++; // at the edge of a thin thing the reckoning may hit its back
  }
  assert.deepEqual(wrong, []);
  assert.ok(looks > 800 && backs < looks / 200, `${backs} of ${looks}`);
});

test('all of it is black, only the cover of the lamp is not', () => {
  const light = inside.filter((t) => t.corners.every(({ at }) => at[1] > 1) && Math.max(...[16, 8, 0].map((k) => (t.corners[0].hex >> k) & 255)) > 0x60);
  assert.ok(light.length && light.every((t) => near(t, -0.15, ceiling(-0.15, 0), 0, 0.07)), `${light.length} light pieces`);
  assert.ok(inside.filter((t) => t.corners[0].kind === C.lining).length > 1000);
});

test('the lining lies close under the roof and does not come through it', () => {
  const roof = { triangles: high.triangles.filter((t) => t.corners[0].kind === K.paint) }, found = [];
  for (const { at: [x, y, z], kind, hex } of points) if (kind === C.lining && hex !== GRIP && hex !== VISOR && x > -0.88 && x < 0.24 && Math.abs(z) < 0.4) found.push(first(roof, [x, y, z], [0, 1, 0])?.away ?? 0);
  assert.ok(found.length > 200 && Math.min(...found) > 0.005 && Math.max(...found) < 0.032, `${Math.min(...found)} to ${Math.max(...found)}`);
  const room = Math.min(...points.filter((p) => p.part === BONE.driver).map(({ at: [x, y, z] }) => ceiling(x, z) - y));
  assert.ok(room > 0.05, `${room} over the head of the driver`);
});

test('visors, lamp and grips hang on the lining: none floats, none goes far into it', () => {
  // [x, z, how far around that place, what it is]
  for (const [x, z, far, what] of [[-0.15, 0, 0.075, 'lamp'], [0.02, -0.4, 0.13, 'grip in front'], [-0.5, 0.4, 0.13, 'right grip'], [-0.5, -0.4, 0.13, 'left grip']]) {
    const all = inside.filter((t) => (t.corners[0].hex === GRIP || t.corners[0].kind === C.hard) && t.corners.every(({ at }) => Math.abs(at[0] - x) < far && Math.abs(at[2] - z) < 0.065 && at[1] > 1.28)).flatMap((t) => t.corners), over = all.map(({ at }) => at[1] - ceiling(at[0], at[2]));
    assert.ok(all.length > 300 && Math.max(...over) > 0 && Math.max(...over) < 0.007 && Math.min(...over) > -0.04, `${what}: ${Math.min(...over)} to ${Math.max(...over)}`);
  }
  assert.ok(!inside.some((t) => t.corners[0].hex === GRIP && near(t, 0.02, 1.3, 0.4, 0.13) && t.a[2] > 0), 'no grip over the door of the driver');
  // The sun visors end right behind the top of the windscreen and hang into it by 3 cm, 37 cm wide each
  for (const s of [-1, 1]) {
    const all = high.triangles.filter((t) => t.corners[0].hex === VISOR && t.corners.every(({ at: [x, y, z] }) => x > 0.16 && x < 0.37 && y > 1.24 && z * s > 0.03 && z * s < 0.413 && y < ceiling(Math.min(x, 0.3), z) - 0.002)).flatMap((t) => t.corners.map(({ at }) => at)), [z0, z1] = [Math.min, Math.max].map((f) => f(...all.map((p) => p[2] * s)));
    assert.ok(z1 - z0 > 0.36 && z1 - z0 < 0.38 && Math.min(...all.map((p) => p[1])) < 1.27, `${z0} to ${z1}`);
  }
});

test('the cover behind the rear door reaches up to the window of that door', () => {
  // As the photographer saw it from the right front seat. On the photo 2 cm of the frame are left between the glass and the cover.
  const eye = [-0.0593, 0.9618, 0.5883], frame = [], seen = { triangles: high.triangles.filter((t) => t.part !== LOOSE.seatRight) }; // that seat was folded
  for (const y of [1.08, 1.12, 1.16, 1.2]) {
    let [from, to] = [null, null];
    for (let x = -0.78; x > -1.1; x -= 0.0025) {
      const hit = first(seen, eye, [x - eye[0], y - eye[1], -0.58 - eye[2]]), { kind, hex } = hit.piece.corners[0];
      if (kind === GLASS) from = x;
      if (kind === C.lining || hex === EDGED) { to = x; break; }
    }
    frame.push(from - to);
  }
  assert.ok(Math.min(...frame) > 0.005 && Math.max(...frame) < 0.04, frame.map((v) => v.toFixed(3)).join(' '));
});

test('both rear doors have a crank that turns with its window', () => {
  const { crank } = shape.joints, of = (part) => triangles.filter((t) => t.part === part);
  assert.deepEqual(crank.axle, AXLE);
  assert.ok(crank.turns === TURNS && TURNS >= 3 && TURNS <= 4);
  assert.ok(of(LOOSE.crankRight).length > 400 && of(LOOSE.crankRight).length === of(LOOSE.crankLeft).length);
  // Its points turn around the axle or are carried round with the pin of the knob, see movingcar.js
  for (const p of points) if (p.part === LOOSE.crankRight || p.part === LOOSE.crankLeft) assert.ok([AXLE, KNOB].some(([x, y]) => Math.hypot(p.pivot[0] - x, p.pivot[1] - y) < 1e-5), `${p.pivot}`);
  assert.equal(movingShape({ id: 'kancil' }).joints.crank, undefined);
  // movingcar.js takes every part from the first crank on for a crank: a new name in LOOSE has to go in front of them
  assert.deepEqual([LOOSE.crankRight, LOOSE.crankLeft], [ALL - 2, ALL - 1]);
  // Each part costs numbers for the graphics chip: an old phone promises 256 times four, and three.js needs its own share
  assert.ok(BONES * 4 + ALL < 180, `${BONES * 4 + ALL}`);
});

test('a crank meets nothing on its way round', () => {
  const own = triangles.filter((t) => t.part === LOOSE.crankRight).flatMap((t) => t.corners.map(({ at }) => at)), away = (p) => Math.hypot(p[0] - AXLE[0], p[1] - AXLE[1]), far = Math.max(...own.map(away));
  assert.ok(far > LONG && far < LONG + 0.015, `${far}`);
  // The room it sweeps: for each distance from the axle from where to where it reaches across the car
  const bins = Array.from({ length: Math.ceil(far / 0.005) + 1 }, () => [Infinity, -Infinity]);
  for (const t of triangles.filter((q) => q.part === LOOSE.crankRight)) for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6 - i; j++) {
    const [a, b, c] = t.corners.map(({ at }) => at), p = a.map((v, k) => v + ((b[k] - v) * i) / 6 + ((c[k] - v) * j) / 6), bin = bins[Math.floor(away(p) / 0.005)];
    bin[0] = Math.min(bin[0], p[2]);
    bin[1] = Math.max(bin[1], p[2]);
  }
  const wrong = new Set(), belt = LOOSE.strap;
  for (const t of triangles) {
    if (t.part === LOOSE.crankRight || t.corners.every(({ at }) => at[2] < 0.5) || t.corners.every(({ at }) => at[0] < AXLE[0] - far) || t.corners.every(({ at }) => at[0] > AXLE[0] + far) || t.corners.every(({ at }) => at[1] < AXLE[1] - far) || t.corners.every(({ at }) => at[1] > AXLE[1] + far)) continue;
    const [a, b, c] = t.corners.map(({ at }) => at), n = Math.max(1, Math.ceil(Math.max(Math.hypot(...t.u), Math.hypot(...t.w)) / 0.004));
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) {
      const p = a.map((v, k) => v + ((b[k] - v) * i) / n + ((c[k] - v) * j) / n), d = away(p), bin = bins[Math.floor(d / 0.005)];
      if (d < 0.026 || !bin || !(p[2] > bin[0] - 0.003 && p[2] < bin[1] + 0.002)) continue; // under the axle is its plate
      wrong.add(`part ${t.part}${t.part === belt ? ' (belt)' : ''} at ${p.map((v) => v.toFixed(3))}`);
    }
  }
  assert.deepEqual([...wrong].slice(0, 6), []);
});

test('below the windows each door has a shelf, a groove and a cushion', () => {
  for (const [part, x, side] of [[BONE.door, 0.1, 1], [BONE.door + 1, 0.1, -1], [BONE.door + 2, -0.6, 1], [BONE.door + 3, -0.6, -1]]) {
    const vinyl = { triangles: triangles.filter((t) => t.part === part && t.corners[0].kind === C.hide && t.corners.some(({ at }) => at[1] > 0.7)) }, top = [];
    for (let z = 0.63; z < 0.73; z += 0.001) { const hit = first(vinyl, [x, 1, side * z], [0, -1, 0]); if (hit) top.push([z, 1 - hit.away]); }
    const shelf = Math.max(...top.map(([, y]) => y)), glass = top.find(([, y]) => y === shelf)[0], cushion = top.filter(([z]) => z < glass - 0.025), crown = Math.max(...cushion.map(([, y]) => y)), groove = Math.min(...top.filter(([z]) => z > cushion.at(-1)[0] - 0.012 && z < glass).map(([, y]) => y));
    assert.ok(shelf - crown > 0.007 && shelf - crown < 0.015, `door ${part}: the cushion lies ${((shelf - crown) * 1000).toFixed(1)} mm below the shelf`);
    assert.ok(groove < crown, `door ${part}: no groove between them`);
    const out = [0.03, 0.05, 0.07, 0.09].map((deep) => 0.3 + first(vinyl, [x, shelf - deep, side * 0.3], [0, 0, side]).away); // how far from the middle of the car the cushion stands
    assert.ok(out[0] > out[1] && out[1] > out[2] && glass - out[2] > 0.045, `door ${part}: ${out.map((v) => v.toFixed(3))} beside the glass at ${glass.toFixed(3)}`);
  }
});
