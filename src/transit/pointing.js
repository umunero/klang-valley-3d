// The arrow on the camera picture: which way the camera looks, where on the way somebody is, and which way they have to turn.
// Only numbers, no page: src/ui/camera.js shows it. Directions are in radians, clockwise from north, like a compass.

import { WALK } from './planner.js';

const { PI, abs, atan2, cos, hypot, max, min, sin } = Math;
const RAD = PI / 180;
const AHEAD = [15, 30]; // metres along the way that the arrow points ahead: more where the position is rough
const LOST = 40; // metres beside the way: from there on a new one is needed

export const FAR = 2500; // metres as the crow flies: more is too far to walk
export const ROUGH = 100; // metres: a position worse than this is no help on foot

export const round = (a) => atan2(sin(a), cos(a)); // the same direction between -PI and PI
export const towards = (from, to) => atan2(to.x - from.x, from.z - to.z); // z runs to the south

// Which way the camera at the back looks. alpha, beta, gamma: degrees as in a DeviceOrientationEvent, screen: how far the picture is turned
// (screen.orientation.angle). Held flat, the camera sees the ground: then it is the way the upper edge of the picture points.
// flat: 1 when the phone lies flat, 0 when it is upright.
export function facing(alpha, beta, gamma, screen = 0) {
  const [ca, cb, cg] = [cos(alpha * RAD), cos(beta * RAD), cos(gamma * RAD)], [sa, sb, sg] = [sin(alpha * RAD), sin(beta * RAD), sin(gamma * RAD)];
  // The three sides of the phone in the world, x to the east and y to the north: right, top, and out of the screen.
  const right = [ca * cg - sa * sb * sg, sa * cg + ca * sb * sg], top = [-cb * sa, ca * cb], out = [ca * sg + sa * sb * cg, sa * sg - ca * sb * cg], up = cb * cg;
  const s = sin(screen * RAD), c = cos(screen * RAD), sign = up < 0 ? -1 : 1; // looking up into the sky, the upper edge points backwards
  const x = (right[0] * s + top[0] * c) * sign - out[0], y = (right[1] * s + top[1] * c) * sign - out[1];
  return { heading: atan2(x, y), flat: abs(up) };
}

// Puts together what the phone says about its direction. An iPhone gives a compass, and apart from it a turning that begins anywhere.
// The turning is smooth, so the compass only says how far the two are apart. It is best when the phone lies flat.
export class Compass {
  constructor() {
    this.heading = null;
    this.apart = null;
    this.sure = true;
    this.real = false; // a compass has spoken, not only the way they walked
  }

  // e: a DeviceOrientationEvent. Returns true when it said something about north.
  take(e, screen = 0) {
    if (e.alpha === null || e.alpha === undefined) return false;
    const { heading, flat } = facing(e.alpha, e.beta ?? 0, e.gamma ?? 0, screen), compass = e.webkitCompassHeading;
    if (typeof compass === 'number') {
      this.sure = !(e.webkitCompassAccuracy < 0 || e.webkitCompassAccuracy > 30);
      if (compass >= 0 && e.webkitCompassAccuracy !== -1) {
        // The compass is that of the upright picture, whichever way the screen is turned.
        const apart = round(compass * RAD - (screen ? facing(e.alpha, e.beta ?? 0, e.gamma ?? 0).heading : heading));
        this.apart = this.apart === null ? apart : round(this.apart + round(apart - this.apart) * (0.01 + 0.09 * flat * flat));
      }
      if (this.apart === null) return false;
      this.heading = round(heading + this.apart);
    } else if (e.absolute || e.type === 'deviceorientationabsolute') this.heading = heading;
    else return false;
    this.real = true;
    return true;
  }

  // Without a compass: the way they walk, from the position. degrees may be null.
  walked(degrees, speed) {
    if (this.real || !(speed > 0.6) || !(degrees >= 0)) return;
    this.heading = round(degrees * RAD);
  }
}

// A way along the streets. points: [{ x, z }, ...], the last one is the goal.
export class Trail {
  constructor(from, points) {
    this.points = [{ x: from.x, z: from.z }, ...points];
    this.rest = [0]; // metres from each point to the end
    for (let i = this.points.length - 2; i >= 0; i--) this.rest.unshift(this.rest[0] + hypot(this.points[i + 1].x - this.points[i].x, this.points[i + 1].z - this.points[i].z));
    this.done = 0; // metres they have come. They may only fall back a little: the way may pass the same place twice.
  }

  // Where on the way somebody is: { x, z } of the place the arrow points to, metres left, and how far beside the way they are.
  at({ x, z }, accuracy = 0) {
    const { points, rest } = this, whole = rest[0];
    let best = null, least = Infinity;
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i], l = rest[i - 1] - rest[i];
      const t = l ? max(0, min(1, ((x - a.x) * (b.x - a.x) + (z - a.z) * (b.z - a.z)) / (l * l))) : 0;
      const off = hypot(a.x + (b.x - a.x) * t - x, a.z + (b.z - a.z) * t - z), come = whole - rest[i - 1] + l * t;
      const cost = off + max(0, this.done - come - 25) + max(0, come - this.done - 80) * 0.3;
      if (cost < least) [least, best] = [cost, { off, come }];
    }
    if (!best) return { ...points[0], metres: 0, off: hypot(points[0].x - x, points[0].z - z) };
    this.done = best.come;
    const spot = this.spot(best.come + max(AHEAD[0], min(AHEAD[1], accuracy)));
    return { ...spot, metres: whole - best.come + best.off, off: best.off };
  }

  // The place so many metres along the way.
  spot(metres) {
    const { points, rest } = this, left = rest[0] - metres;
    if (left <= 0) return points.at(-1);
    let i = 1;
    while (rest[i] > left) i++;
    const a = points[i - 1], b = points[i], t = (rest[i - 1] - left) / (rest[i - 1] - rest[i] || 1);
    return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t };
  }
}

export const lost = (off, accuracy = 0) => off > max(LOST, accuracy * 1.5);
export const minutes = (metres) => max(1, Math.round(metres / WALK / 60));

// What to do, in words. turn: how far the way is from where the camera looks, to the right is positive.
export function turnText(turn) {
  const a = abs(turn) / RAD, side = turn > 0 ? 'right' : 'left';
  if (a < 25) return 'Straight on';
  if (a < 60) return `A little to the ${side}`;
  return a < 135 ? `Turn ${side}` : 'Turn around';
}
