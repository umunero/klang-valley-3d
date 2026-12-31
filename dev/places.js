// From where one looks at a car in the garage. No three.js here, so that tests can read it.

import { bonesOf, restPose } from '../src/life/carmoves.js';
import { BONE, BONES } from '../src/life/carparts.js';

// turn: around the car, 0 from the front, to its right side and on. up: how steeply from above. Both in radians.
// at: the place one looks at (forward, up, to the right), see: how many metres of it fill the picture. Without them one sees the whole car.
// inside: from inside the car, from the place of the driver or from another one (forward, up, to the right). sees: how many degrees of it are in the picture, from top to bottom.
// open: what has to be open for it, a lid by its name or a door by its number. near: how close the eye goes, in metres. m: the car in MODELS, j: its joints from movingShape().

// Where a place of the shape is when the car stands on its wheels. door: it belongs to this door, wide open.
function seen(joints, p, door = -1) {
  const bones = bonesOf(joints, { ...restPose(), doors: [1, 1, 1, 1] }), o = (door < 0 ? BONE.body : BONE.door + door) * 16;
  return [0, 1, 2].map((i) => bones[o + i] * p[0] + bones[o + 4 + i] * p[1] + bones[o + 8 + i] * p[2] + bones[o + 12 + i]);
}

export const PLACES = {
  corner: () => ({ turn: 0.62, up: 0.07 }),
  front: () => ({ turn: 0, up: 0.05 }),
  side: () => ({ turn: Math.PI / 2, up: 0.05 }),
  back: () => ({ turn: Math.PI, up: 0.05 }),
  top: () => ({ turn: Math.PI / 2, up: 1.45 }),
  inside: () => ({ inside: true, turn: 0.42, up: 0.24 }), // from the place of the driver, a little to the left and down
  dials: () => ({ inside: true, turn: 0, up: 0.3, from: { x: 0.08, y: 1.03, z: 0.315 }, sees: 33 }), // the instruments through the wheel, and the levers beside it
  stick: () => ({ inside: true, turn: 0.42, up: 0.78, from: { x: -0.12, y: 0.98, z: 0.16 }, sees: 50 }), // and the hand brake behind it
  pedals: () => ({ inside: true, turn: 0, up: 0.36, from: { x: 0.25, y: 0.6, z: 0.315 }, sees: 50 }),
  nose: (m) => ({ turn: 0.12, up: 0.1, at: [m.length / 2, m.height * 0.42, 0], see: m.width }),
  bumper: (m) => ({ turn: 0.4, up: 0.08, at: [m.length / 2 - 0.1, 0.4, m.width * 0.2], see: m.width }),
  lamps: (m) => ({ turn: 0.5, up: 0.12, at: [m.length / 2 - 0.2, m.height * 0.45, m.width * 0.36], see: 1.1 }),
  tail: (m) => ({ turn: Math.PI - 0.5, up: 0.12, at: [-m.length / 2 + 0.15, m.height * 0.52, m.width * 0.36], see: 1.1 }),
  tailgate: (m) => ({ turn: Math.PI - 0.12, up: 0.1, at: [-m.length / 2, m.height * 0.45, 0], see: m.width }),
  wheel: (m) => ({ turn: Math.PI / 2, up: 0.02, at: [m.front, m.radius, m.width / 2], see: 1.1 }),
  arch: (m) => ({ turn: 1.2, up: 0.12, at: [m.front, m.radius * 1.7, m.width / 2], see: 1.5 }),
  rearwheel: (m) => ({ turn: 1.9, up: 0.12, at: [m.rear, m.radius * 1.7, m.width / 2], see: 1.5 }),
  reardoor: (m) => ({ turn: Math.PI / 2 + 0.25, up: 0.1, at: [m.rear + 0.45, m.height * 0.6, m.width / 2], see: 1.6 }),
  mirror: (m, j) => ({ turn: 0.85, up: 0.12, at: j.mirror, see: 1.2 }),
  flap: (m, { flap }) => ({ turn: (Math.PI / 2 + 0.2) * flap.side, up: 0.1, at: [flap.x, m.height * 0.6, (m.width / 2) * flap.side], see: 1.3, open: 'flap' }),
  hook: (m, j) => ({ turn: 0.75, up: 0.35, at: seen(j, j.hooks[0]), see: 0.44, near: 0.5, open: 0 }), // the hooks that hold the shut doors
  rearhook: (m, j) => ({ turn: 0.95, up: 0.45, at: seen(j, j.hooks[1]), see: 0.44, near: 0.5, open: 2 }),
  lock: (m, j) => ({ turn: 3.2, up: 0.12, at: seen(j, j.hooks[0], 0), see: 0.44, near: 0.5, open: 0 }), // the lock in the front door that goes over its hook
  spoiler: (m) => ({ turn: Math.PI - 0.6, up: -0.02, at: [-m.length / 2 + 0.35, m.height * 0.86, 0], see: m.width }),
  fin: (m) => ({ turn: Math.PI - 0.9, up: 0.25, at: [m.rear + 0.25, m.height, 0], see: 1.3 }),
  cabin: (m) => ({ turn: Math.PI - 0.35, up: 0.3, at: [-0.35, m.height * 0.75, 0], see: 1.9 }),
  bed: (m) => ({ turn: Math.PI - 0.5, up: 0.75, at: [-m.length / 2 + 0.9, 0.6, 0], see: 2.6 }),
  engine: (m, { small }) => ({ turn: 0.45, up: small ? 0.35 : 0.62, at: [m.length / 2 - (small ? 0.15 : 0.6), m.height * 0.5, 0], see: 1.7, open: 'bonnet' }),
  apart: () => ({ turn: 0.72, up: 0.13 }), // taken apart: see yard.js, there the whole is bigger
  pieces: () => ({ turn: 0.72, up: 0.36 }), // the engine taken apart
  boot: (m, { bed }) => ({ turn: Math.PI - 0.25, up: bed ? 0.7 : 0.4, at: [-m.length / 2 + 0.35, m.height * 0.5, 0], see: 2.1, open: 'lid' }),
};

const FREE = 0.93; // how much of the picture the car may fill
export const TILT = [-0.05, 1.45]; // how far down and up one can go with the eye

// What makes the car bigger when it is open, and its parts by their numbers
export const OPENS = { doors: [BONE.door, BONE.door + 3], bonnet: [BONE.bonnet, BONE.bonnet], lid: [BONE.lid, BONE.lid] };

// The outermost points of a finished shape: x, y, z, x, y, z … A small list in place of some ten thousand points, near enough to say how big the car is from
// any side: with 240 directions no car sticks out of the picture anywhere, with 120 a tyre did.
// part: only what belongs to this one of OPENS, wide open. Without it: the car with everything shut. apart: a list from takeApart(), then as far as that is taken apart.
export function outline({ solid, glass, joints }, part = null, count = part ? 60 : 240, apart = null) {
  const [first, last] = part ? OPENS[part] : [0, BONE.prop - 1], bones = bonesOf(joints, { ...restPose(), ...(part && { [part]: part === 'doors' ? [1, 1, 1, 1] : 1 }) }), points = [];
  for (const { pos, more } of apart ? [solid, glass] : [solid]) for (let k = 0, n = pos.length / 3; k < n; k++) {
    const bone = Math.round(more[k * 4 + 3]), [x, y, z] = [pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]];
    if ((bone < first || bone > last) && (part || bone < BONE.mirror)) continue; // the rod under the bonnet lies outside until it is needed
    if (apart && !apart[bone * 4 + 3]) continue;
    for (let i = 0, o = (bone < BONES ? bone : 0) * 16; i < 3; i++) points.push(bones[o + i] * x + bones[o + 4 + i] * y + bones[o + 8 + i] * z + bones[o + 12 + i] + (apart ? apart[bone * 4 + i] : 0));
  }
  const found = [];
  for (let i = 0; i < count; i++) {
    // Directions spread evenly over a ball, from straight up to straight down
    const y = 1 - (2 * i) / (count - 1), r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.399963, x = Math.cos(a) * r, z = Math.sin(a) * r;
    let best = 0, most = -Infinity;
    for (let k = 0; k < points.length; k += 3) {
      const far = points[k] * x + points[k + 1] * y + points[k + 2] * z;
      if (far > most) { most = far; best = k; }
    }
    if (!found.includes(best)) found.push(best);
  }
  return Float32Array.from(found.flatMap((k) => points.slice(k, k + 3)));
}

// Where the eye has to be so that the whole car fills the picture, for its direction (turn, up). edges: lists from outline(), or null. wide, high: tangents of half the angle one sees. It writes
// far, along, aim and out into eye, see yard.js. A point p is in the picture when |side of p - side of the eye| <= wide * (far - near of p), and the same upwards:
// the two outermost points on each side say it all.
export function fit(edges, wide, high, eye) {
  const c = Math.cos(eye.turn), s = Math.sin(eye.turn), cu = Math.cos(eye.up), su = Math.sin(eye.up), w = wide * FREE, h = high * FREE;
  let right = -Infinity, left = -Infinity, top = -Infinity, low = -Infinity;
  for (const points of edges) for (let i = 0; i < (points?.length ?? 0); i += 3) {
    const x = points[i], y = points[i + 1], z = points[i + 2], flat = x * c + z * s, near = flat * cu + y * su, side = x * s - z * c, above = y * cu - flat * su; // to the right and up in the picture
    right = Math.max(right, w * near + side);
    left = Math.max(left, w * near - side);
    top = Math.max(top, h * near + above);
    low = Math.max(low, h * near - above);
  }
  const across = (right - left) / 2, upward = (top - low) / 2;
  eye.far = Math.max((right + left) / 2 / w, (top + low) / 2 / h);
  eye.along = eye.aim = eye.out = 0;
  return slide(eye, across, upward);
}
// Moves what one looks at by so many metres to the right and up in the picture.
export function slide(eye, across, upward) {
  const c = Math.cos(eye.turn), s = Math.sin(eye.turn), su = Math.sin(eye.up);
  eye.along += s * across - c * su * upward;
  eye.aim += Math.cos(eye.up) * upward;
  eye.out += -c * across - s * su * upward;
  return eye;
}

// How far it is from the place one looks at (along, aim, out) to the outside of the car, on the way to the eye. gap: metres more.
// The place may also be beside the car, at an open door: then the car is in the way only when the eye, so far away (far), has gone into it.
export function outside({ length, width, height }, { turn, up, along, aim, out, far = Infinity }, gap = 0) {
  const way = (d, at, half) => (Math.abs(d) < 1e-6 ? Infinity : (half - Math.sign(d) * at) / Math.abs(d)), into = (d, at, half) => (Math.abs(at) <= half ? 0 : d * at < 0 ? (Math.abs(at) - half) / Math.abs(d) : Infinity);
  const x = Math.cos(turn) * Math.cos(up), z = Math.sin(turn) * Math.cos(up), l = length / 2 + gap, w = width / 2 + gap, high = Math.sin(up) > 1e-6 ? (height + gap - aim) / Math.sin(up) : Infinity;
  const most = Math.max(0, Math.min(way(x, along, l), way(z, out, w), high));
  return Math.max(into(x, along, l), into(z, out, w)) < Math.min(far, most) ? most : 0;
}
