// What turns inside the first Proton Saga of 1990: the gear stick, the hand brake, the pedals, the levers at the wheel and the key, and in its instruments the needles and the drums of both counters.
// They all share one way through the shader: each corner says by which lever it is moved, and that turns it around a place of its own, see LEVER_TOP. Rubber follows only a part of the turn.
// No three.js here, and leversOf() makes nothing new, because it runs at every picture. What the numbers in the pose mean: see carhands.js.

// A counter takes one number for each of its drums, from the left, where they turn slowest: six for all kilometres, three and one for the tenths of the trip.
export const LEVER = { speed: 1, revs: 2, fuel: 3, heat: 4, far: 5, trip: 11, stick: 15, hand: 16, clutch: 17, brake: 18, gas: 19, stalk: 20, lamps: 21, wiper: 22, key: 23 }, LEVERS = 23;
// The number of the part that a corner belongs to, with its lever in the fraction. share: how much of the turn it takes, 0 to 1.
export const held = (part, lever, share = 1) => part + (lever + 0.9 * share) / 128;

// What draw() draws is moved by a lever, around the place at. share(p): how much of the turn a place takes, for rubber.
export function moved(pen, lever, at, draw, share = null) {
  const { now } = pen, part = now[3];
  pen.part(held(part, lever), ...at);
  pen.share = share && ((p) => held(part, lever, share(p)));
  draw();
  pen.share = null;
  pen.now = now;
}

export const TILT = 0.482; // how far the steering wheel leans back
const unit = (v) => v.map((q) => q / Math.hypot(...v));
const SLOPE = 0.421; // how far the plate with the dials leans back on one metre
// Around what each turns, and where
export const AXES = { dial: unit([-1, SLOPE, 0]), across: [0, 0, 1], column: [Math.cos(TILT), -Math.sin(TILT), 0], lamps: unit([0.36, 0.14, 0.92]), key: unit([-0.8, 0.18, 0.57]) };
export const PIVOTS = { stick: [0.42, 0.33, 0], hand: [-0.03, 0.335, -0.0375], clutch: [0.837, 0.68], brake: [0.837, 0.68], gas: [0.837, 0.67], stalk: [0.4809, 0.7913, 0.36], wiper: [0.507, 0.792, 0.3] };
// Where the needles point, in degrees from the right end over the top to the left, as measured on the photo. The two small ones lie further down while the key is off.
export const speedAt = (kmh) => (kmh < 10 ? 179.6 - kmh * 0.16 : 90 - (Math.min(kmh, 185) - 80) * 1.2575);
export const revsAt = (thousands) => 180.6 - Math.min(thousands, 8) * 25.7;
export const SMALL = { rest: 117, left: 109.4, right: 70.6 }, smallAt = (way) => SMALL.rest + (SMALL.right - SMALL.rest) * way;
// How far things go, in radians: the hand brake down from where it holds the car, a pedal, the lever at the wheel to one side, that for the wipers by one step, the switch of the lamps by one step, the key
const WAY = { fore: 0.185, side: 0.11, hand: -0.36, clutch: 0.21, brake: 0.12, gas: 0.13, stalk: 0.13, wiper: -0.11, lamps: 0.52, key: -1.05 }, RAD = Math.PI / 180, TENTH = -Math.PI / 5;

export const LEVER_TOP = /* glsl */ `
uniform vec4 uLevers[${LEVERS}];
int leverOf() { return int(fract(aMore.w + 0.0005) * 128.0); }
vec3 levered(vec3 v) {
  vec4 q = normalize(mix(vec4(0.0, 0.0, 0.0, 1.0), uLevers[leverOf() - 1], (fract(fract(aMore.w + 0.0005) * 128.0) - 0.064) / 0.9));
  return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v);
}
`;

function turn(out, lever, [x, y, z], angle) {
  const o = lever * 4 - 4, s = Math.sin(angle / 2);
  out[o] = x * s;
  out[o + 1] = y * s;
  out[o + 2] = z * s;
  out[o + 3] = Math.cos(angle / 2);
}
// The last drum runs evenly. Each of the others stands still, and takes the last step of the one behind it, from 9 to 0.
function count(out, first, drums, last) {
  let at = last % 10, rest = Math.floor(last / 10);
  for (let i = drums - 1; i >= 0; i--) {
    turn(out, first + i, AXES.across, at * TENTH);
    at = (rest % 10) + Math.max(0, at - 9);
    rest = Math.floor(rest / 10);
  }
}

// out: four numbers for each lever, a quaternion
export function leversOf(p, out) {
  turn(out, LEVER.speed, AXES.dial, (speedAt(p.kmh) - speedAt(0)) * RAD);
  turn(out, LEVER.revs, AXES.dial, (revsAt(p.revs) - revsAt(0)) * RAD);
  turn(out, LEVER.fuel, AXES.dial, (smallAt(p.fuel) - SMALL.rest) * RAD);
  turn(out, LEVER.heat, AXES.dial, (smallAt(p.heat) - SMALL.rest) * RAD);
  count(out, LEVER.far, 6, p.far);
  count(out, LEVER.trip, 4, p.trip * 10);
  // The stick leans two ways at once: small turns, so they simply add up
  const fore = -WAY.fore * p.push, side = WAY.side * p.gate, far = Math.hypot(fore, side), s = far > 1e-9 ? Math.sin(far / 2) / far : 0.5, o = LEVER.stick * 4 - 4;
  out[o] = side * s;
  out[o + 1] = 0;
  out[o + 2] = fore * s;
  out[o + 3] = Math.cos(far / 2);
  turn(out, LEVER.hand, AXES.across, WAY.hand * (1 - p.hand));
  turn(out, LEVER.clutch, AXES.across, WAY.clutch * p.clutch);
  turn(out, LEVER.brake, AXES.across, WAY.brake * p.stop);
  turn(out, LEVER.gas, AXES.across, WAY.gas * p.gas);
  turn(out, LEVER.stalk, AXES.column, WAY.stalk * p.stalk);
  turn(out, LEVER.wiper, AXES.column, WAY.wiper * p.sweep);
  turn(out, LEVER.key, AXES.key, WAY.key * p.key);
  // The switch at the end of the right lever goes along with it, and turns around that lever's own line
  const a = (WAY.stalk * p.stalk) / 2, b = (WAY.lamps * p.lamps) / 2, [ax, ay] = AXES.column, [bx, by, bz] = AXES.lamps, sa = Math.sin(a), ca = Math.cos(a), sb = Math.sin(b), cb = Math.cos(b), q = LEVER.lamps * 4 - 4;
  out[q] = ca * bx * sb + ax * sa * cb + ay * sa * bz * sb;
  out[q + 1] = ca * by * sb + ay * sa * cb - ax * sa * bz * sb;
  out[q + 2] = ca * bz * sb + sa * sb * (ax * by - ay * bx);
  out[q + 3] = ca * cb - sa * sb * (ax * bx + ay * by);
  return out;
}
