// How somebody walks and runs: how many steps a second, how long a foot stands, how it rolls over the ground, and how it swings to its next place. Metres and
// radians of the man that rig.js is made for. Of every foot this knows where it is in its cycle: 0 when it touches the ground, 1 when it does so again. This
// runs at every picture, so it makes no new lists or objects.
//
// What it is made after, all of it about: people of his size walk with 1.9 steps a second at 1.4 m/s and 2.4 at 2.1 m/s, a foot stands for 0.6 of the cycle or a
// little less, comes down with its heel, 18 degrees up, and leaves with the heel up by 60. They run with 2.9 steps a second at 4.6 m/s and 4.4 at 9.5 m/s, and a
// foot stands for 0.29 and 0.22.

import { clamp, lerp, smooth } from '../core/math.js';

const PI = Math.PI, TAU = Math.PI * 2;
const steep = (slope) => Math.min(1, Math.abs(slope) / 0.6); // 1: as steep as a stair

// Steps a second. v: metres a second. r: how much he runs, 0 to 1. slope: of the way, 1 is 45 degrees: on a stair the steps are shorter, and there are more. deep: how
// deep the treads of the stair are, if somebody knows: a foot always gets over a whole number of them.
export function rate(v, r, slope = 0, deep = 0) {
  const f = lerp(1.05 + 0.62 * v, 1.58 + 0.296 * v, r) * (1 + (0.35 + 0.13 * r) * steep(slope));
  if (!deep || steep(slope) < 0.3 || v < 0.5) return f;
  const many = v / (f * deep), low = Math.max(1, Math.floor(many)), n = many * many > low * (low + 1) ? low + 1 : low; // whichever changes the rate less
  return clamp(v / (n * deep), f * 0.7, f * 1.45);
}

// For how much of its cycle a foot stands. way: metres that the body goes in one cycle. On a slope a leg reaches less far.
export function share(v, r, slope, way) {
  return Math.min(lerp(Math.max(0.52, 0.66 - 0.045 * v), 0.3516 - 0.01327 * v, r), lerp(1.05, slope > 0 ? 0.78 : 0.62, steep(slope)) / Math.max(way, 0.1));
}

// How much of the way that the body makes over a standing foot lies before the foot, that is, how far ahead it lands. Up a slope further, down it less.
export const ahead = (r, slope) => clamp(lerp(0.4, 0.29, r) + 0.42 * slope, 0.12, 0.68);

// Where a foot is in its cycle. step: as the player counts it, half a turn for each step. i: 0 left, 1 right.
export function phase(step, i) {
  const q = (step + i * PI - PI / 2) / TAU;
  return q - Math.floor(q);
}

// How often a foot has touched the ground: one hears it.
export const touches = (step) => Math.floor(step / PI - 0.5);

// Numbers at even distances, and what is between them, without a corner.
function between(list, x) {
  const n = list.length - 1, at = clamp(x, 0, 1) * n, i = Math.min(n - 1, Math.floor(at)), t = at - i;
  const b = list[i], c = list[i + 1], a = i ? list[i - 1] : 2 * b - c, d = i < n - 1 ? list[i + 2] : 2 * c - b;
  return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
}

// How far the toes are up (more than 0) or the heel is (less), against the ground. First while the foot stands, from the first touch to the last, then in the air.
const STAND = [
  [0.31, 0.03, 0, 0, 0, -0.03, -0.14, -0.33, -0.62, -1.0], // walking
  [0.07, 0, 0, -0.02, -0.08, -0.2, -0.38, -0.62, -0.9, -1.15], // running
  [-0.1, -0.05, -0.05, -0.08, -0.16, -0.3, -0.5, -0.74, -0.98, -1.2], // as fast as he can
];
const SWING = [
  [-1.0, -1.17, -0.92, -0.55, -0.2, 0.04, 0.17, 0.27, 0.31],
  [-1.15, -1.58, -1.74, -1.55, -1.12, -0.62, -0.2, 0.02, 0.07],
  [-1.2, -1.75, -2.0, -1.86, -1.4, -0.82, -0.35, -0.12, -0.1],
];
// And how high over the ground the lowest point of the shoe is there.
const LIFT = [
  [0, 0.022, 0.045, 0.045, 0.034, 0.03, 0.03, 0.018, 0],
  [0, 0.11, 0.235, 0.265, 0.22, 0.155, 0.095, 0.036, 0],
  [0, 0.14, 0.31, 0.37, 0.33, 0.24, 0.14, 0.05, 0],
];
// r: how much he runs, fast: how much of that is as fast as he can.
const mix = (lists, x, r, fast) => {
  const walk = r < 1 ? between(lists[0], x) : 0;
  if (!r) return walk;
  const run = fast < 1 ? between(lists[1], x) : 0;
  return lerp(walk, fast ? lerp(run, between(lists[2], x), fast) : run, r);
};
// On a stair nobody comes down on the heel: up it the whole sole, down it the front of the foot first. first: how much of that counts just now.
const touch = (slope, r, fast, first) => (first && slope ? steep(slope) * first * ((slope > 0 ? 0.02 : -0.5) - mix(STAND, 0, r, fast)) : 0);
export const standing = (x, r, fast, slope = 0) => mix(STAND, x, r, fast) * (slope > 0 && x > 0.4 ? 1 - 0.3 * steep(slope) : 1) + touch(slope, r, fast, 1 - smooth(0, 0.25, x));
export const swinging = (x, r, fast, slope = 0) => mix(SWING, x, r, fast) + touch(slope, r, fast, smooth(0.4, 0.95, x));
export const lift = (x, r, fast, slope = 0) => mix(LIFT, x, r, fast) * (1 - 0.6 * steep(slope));

// How much of the way to its next place a foot has made, over the ground: slowly off, slowly on. Running, it is still going a little when it lands.
export const going = (s, r) => s * s * (3 - 2 * s) + 0.14 * r * s * s * (s - 1);

// How high the hips are over the ground, in both cycles the same: walking, highest over the foot that stands and lowest when both do. Running, lowest over the foot and
// highest in the air. q: the cycle of one foot. stands: the share that it stands. front, back: how far before and behind the hips a foot is at its first and its last touch.
const TALL = 0.888, STRAIGHT = 0.803;
const over = (y, x) => y + Math.sqrt(Math.max(0.2, STRAIGHT * STRAIGHT - x * x)); // so high the hips may be over an ankle
export function hips(q, stands, r, fast, slope, front, back) {
  const low = Math.min(TALL - 0.012, over(slope * front + 0.1, front - 0.03), over(slope * back + 0.19, back + 0.12));
  const walk = lerp(low, TALL, 0.5 + 0.5 * Math.cos(2 * TAU * (q - (stands * 0.5 + 0.005))));
  const run = lerp(0.84, 0.832, fast) - lerp(0.036, 0.024, fast) * Math.cos(2 * TAU * (q - stands * 0.48));
  return lerp(walk, run, r);
}
