// The sounds that are worked out in advance: noise, echoes, footsteps, crickets. That is a lot of
// numbers, so it happens in the background (maker.js). Tests make them on the spot.

import { crickets } from './wildlife.js';
import { rattle } from './hall.js';
import { makeNoise, room } from './kit.js';
import { clatter } from './passing.js';
import { knock } from './ride.js';
import { FLOORS, steps } from './steps.js';

// What is needed first comes first. ctx: anything with a sampleRate and createBuffer.
export const MADE = {
  noise: makeNoise,
  carriage: (ctx) => room(ctx, 0.5, { bright: 5200, dull: 1400, wait: 0.006, seed: 5 }), // the echo inside a train
  steps: (ctx) => Object.fromEntries(Object.keys(FLOORS).map((floor) => [floor, steps(ctx, floor)])),
  clatter,
  knock,
  hall: (ctx) => room(ctx, 2, { bright: 4200, dull: 600, wait: 0.028, seed: 9 }), // the echo of a big hall
  crickets,
  rattle,
};

// Looks through nested lists and objects and changes everything that fn knows.
export function change(what, fn) {
  const got = fn(what);
  if (got !== undefined) return got;
  if (Array.isArray(what)) return what.map((v) => change(v, fn));
  return Object.fromEntries(Object.entries(what).map(([k, v]) => [k, change(v, fn)]));
}
