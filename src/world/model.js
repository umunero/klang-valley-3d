// Puts a shape made with Blender into a Build, as b.box and b.tube do with theirs. The shapes lie in src/models/ and come from
// "npm run models", see models/README.md. Nothing here needs three.js, so it also runs in the background and in the tests.

const AT_ONCE = 200; // faces between two short breaks
const known = new WeakMap(); // twenty shelters are unpacked only once

const bytes = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0)).buffer;

function unpack(form) {
  if (!known.has(form)) known.set(form, { points: new Uint16Array(bytes(form.points)), counts: new Uint8Array(bytes(form.counts)), corners: new Uint16Array(bytes(form.corners)), dirs: new Int8Array(bytes(form.dirs ?? '')), ways: new Int16Array(bytes(form.ways ?? '')), flat: new Int16Array(bytes(form.flat ?? '')) });
  return known.get(form);
}

// t: what the file of a station gets. A landmark gives { b, g: glass }, and plain: true in its simple version. x, y, z: the place of the
// middle of Blender's world. turn: as in standing() of stations/parts.js, so with 0 the front of the shape looks along x.
export function* modelSteps(t, shape, { x = 0, y = 0, z = 0, turn = 0 } = {}) {
  const form = (t.plain && shape.weak) || shape.full, { low, step } = form, { points, counts, corners, dirs, ways, flat } = unpack(form);
  const c = Math.cos(turn), s = Math.sin(turn);
  let face = 0, corner = 0, dir = 0;
  for (const [paint, faces, pane] of form.parts) {
    const b = pane ? t.g : t.b, before = b.move;
    const move = (a, h, r) => { const p = [x + a * c - r * s, y + h, z + a * s + r * c]; return before ? before(...p) : p; };
    const zero = move(0, 0, 0);
    b.move = move;
    b.use(...form.paints[paint]);
    for (let i = 0; i < faces; i++) {
      const n = counts[face] & 127, round = counts[face] > 127, places = [], looks = round ? [] : null, laid = corners[corner] * 2 < flat.length ? [] : null;
      for (let k = 0; k < n; k++) {
        const own = corners[corner++], at = own * 3;
        if (laid) laid.push([flat[own * 2] * step / 4, flat[own * 2 + 1] * step / 4]); // where this place of a cloth lay when it was cut, in metres
        places.push([low[0] + points[at] * step, low[1] + points[at + 1] * step, low[2] + points[at + 2] * step]);
        if (!round) continue;
        // Each corner has its own, but on a skin all that meet in a point share one
        const [from, i0, most] = ways.length ? [ways, at, 32764] : [dirs, dir, 127];
        looks.push(move(from[i0] / most, from[i0 + 1] / most, from[i0 + 2] / most).map((v, j) => v - zero[j]));
        if (from === dirs) dir += 3;
      }
      b.face(places, looks, laid);
      if (++face % AT_ONCE === 0) yield;
    }
    b.move = before;
  }
}

// All of it at once: for small shapes, and in the background. Stations take `yield* modelSteps(...)` for shapes of more than 500 triangles.
export function model(t, shape, at) {
  const steps = modelSteps(t, shape, at);
  while (!steps.next().done);
}
