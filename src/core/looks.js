// What the city leaves out, step by step, on a device that cannot keep up. pace.js decides which
// step is right.

// Dots of the picture for one dot of the page. Screens of phones have two or three.
const SCALES = [2, 1.7, 1.45, 1.25, 1.08, 0.92, 0.8, 0.68, 0.58, 0.49, 0.41];

// Steps that help the graphics chip, the nicest first. w, h: size on the page, dpr: dots of the
// screen for one dot of the page.
export function drawSteps(quality, w, h, dpr = 1) {
  const area = (w * h) / 1e6, most = Math.min(SCALES[0], Math.max(0.5, dpr));
  // A large screen may go lower than a small one: there are plenty of dots.
  const scales = SCALES.filter((s) => s < most * 0.94 && (s >= 0.58 || s * s * area > 0.7));
  return [most, ...scales].map((scale) => {
    const k = Math.min(1, scale / Math.min(1, most)); // 1 as long as the picture is as sharp as the page
    // Smooth edges are cheap, and a small picture needs them most when it is enlarged.
    return { scale, samples: k > 0.6 ? quality.samples : k > 0.45 ? Math.min(2, quality.samples) : 0, glow: quality.glow && k > 0.62, corners: quality.corners && k > 0.85 };
  });
}

// Steps that help the processor. reach: how far away houses and trees have details, and how far
// tracks and trains can be seen. shade: shadows of things close by are drawn for every so many pictures.
const WORK = [
  { cars: 1, people: 1, reach: 1, shade: 1 },
  { cars: 0.65, people: 0.65, reach: 1, shade: 2 },
  { cars: 0.4, people: 0.4, reach: 0.82, shade: 2 },
  { cars: 0.25, people: 0.25, reach: 0.66, shade: 3 },
];
export const workSteps = WORK.length - 1;

export function lighten(quality, step) {
  const w = WORK[step];
  return {
    cars: Math.round(quality.cars * w.cars), people: Math.round(quality.people * w.people), shade: w.shade,
    near: quality.near * (0.5 + w.reach / 2), mid: quality.mid * w.reach, far: quality.far * w.reach, lines: w.reach,
  };
}

// Where to start on a new device: the nicest step that should leave some time to spare, and how many
// refreshes of the screen a picture takes: an even 30 a second is better than something below 60.
// chip, brain: speed of the graphics chip and the processor, see speed.js.
export function firstStep(steps, quality, w, h, chip, brain = 1) {
  const area = (w * h) / 1e6;
  const cost = ({ scale, samples }) => ((quality.shadows ? 2.7 : 1.4) + quality.dots * area * scale * scale * (samples ? 1 : 0.9)) / Math.max(0.02, chip);
  // A wide view shows more things than an upright one.
  const busy = (quality.toil * Math.min(1.6, 0.75 + (0.45 * w) / h)) / Math.max(0.02, brain);
  for (const every of [1, 2, 3]) {
    const ms = (every * 1000) / 60, draw = steps.findIndex((s) => cost(s) < ms * 0.7);
    // While the page starts, the processor seems slower than it is. So 30 pictures a second are worth a try
    // even if it looks a little tight: pace.js notices soon if they are too many.
    if (draw >= 0 && busy < ms * (every > 1 ? 1.1 : 0.85) && (every > 1 || steps[draw].scale > 0.85)) return { draw, every };
  }
  return { draw: steps.length - 1, every: 3 };
}
