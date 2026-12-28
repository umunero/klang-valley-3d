// What the city leaves out, step by step, on a device that cannot keep up. pace.js decides which
// step is right.

import { ROOM } from './pace.js';

// Dots of the picture for one dot of the page. Screens of phones have two or three.
const SCALES = [2, 1.7, 1.45, 1.25, 1.08, 0.92, 0.8, 0.68, 0.58, 0.49, 0.41];

// Up to so many dots of the screen for one dot of the page, picture.js enlarges a picture that has fewer dots than the
// screen, because browsers only make it blurry.
export const CRISP = 1.25;
export const enlarged = (scale, dpr) => scale < Math.min(dpr, CRISP) * 0.95;

// Steps that help the graphics chip, the nicest first. w, h: size on the page, dpr: dots of the
// screen for one dot of the page.
export function drawSteps(quality, w, h, dpr = 1) {
  const area = (w * h) / 1e6, most = Math.min(SCALES[0], Math.max(0.5, dpr));
  // A large screen may go lower than a small one: there are plenty of dots.
  const scales = SCALES.filter((s) => s < most * 0.94 && (s >= 0.58 || s * s * area > 0.7));
  return [most, ...scales].map((scale) => {
    const k = Math.min(1, scale / Math.min(1, most)); // 1 as long as the picture is as sharp as the page
    // Smooth edges are cheap, and a small picture needs them most when it is enlarged.
    return { scale, larger: enlarged(scale, dpr), samples: k > 0.6 ? quality.samples : k > 0.45 ? Math.min(2, quality.samples) : 0, glow: quality.glow && k > 0.62, corners: quality.corners && k > 0.85 };
  });
}

// Steps that help the processor. crowd: share of the other people and cars. reach: how far away houses and trees
// have details, and how far tracks and trains can be seen. shade: shadows of things close by are drawn for every
// so many pictures.
const WORK = [
  { crowd: 1, reach: 1, shade: 1 },
  { crowd: 0.65, reach: 0.9, shade: 2 },
  { crowd: 0.4, reach: 0.8, shade: 2 },
  { crowd: 0.25, reach: 0.66, shade: 3 },
];
export const workSteps = WORK.length - 1;

export function lighten(quality, step) {
  const w = WORK[step];
  return {
    cars: Math.round(quality.cars * w.crowd), jam: Math.round(quality.jam * w.crowd), people: Math.round(quality.people * w.crowd), shade: w.shade,
    near: quality.near * (0.5 + w.reach / 2), mid: quality.mid * w.reach, far: quality.far * w.reach, lines: w.reach,
  };
}

// Milliseconds that a picture on such a step costs the graphics chip. Measured on a middling laptop at three places, in
// windows of two sizes: a part that is always the same, a part for the dots, and what is done with the whole picture
// afterwards, for every million dots of the page.
const AFTER = { last: 1.1, glow: 1, corners: 1.5 };
export function costOf({ scale, larger, glow, corners }, quality, w, h, chip = 1) {
  const area = (w * h) / 1e6;
  const after = (larger || glow || corners ? AFTER.last : 0) + (glow ? AFTER.glow : 0) + (corners ? AFTER.corners : 0);
  // Weak chips are mostly slow with dots.
  return quality.once / Math.max(0.4, chip) + ((quality.dots * scale * scale + after) * area) / Math.max(0.02, chip);
}

// Where to start on a new device: the nicest step that should leave enough room, and how many refreshes of the screen a
// picture takes. 60 less sharp pictures a second look better than 30 sharp ones.
// chip, brain: speed of the graphics chip and the processor, see speed.js.
export function firstStep(steps, quality, w, h, chip, brain = 1) {
  // A wide view shows more things than an upright one.
  const busy = (quality.toil * Math.min(1.6, 0.75 + (0.45 * w) / h)) / Math.max(0.02, brain);
  for (const every of [1, 2, 3]) {
    // What a weak chip needs was never measured. It begins with an even 30, and pace.js tries for more a little later.
    const ms = (every * 1000) / 60, room = every === 1 && chip < 0.5 ? ROOM * 0.8 : ROOM;
    const draw = steps.findIndex((s) => costOf(s, quality, w, h, chip) < ms * room);
    if (draw >= 0 && busy < ms * 0.87) return { draw, every };
  }
  return { draw: steps.length - 1, every: 3 };
}
