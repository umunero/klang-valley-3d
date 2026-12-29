// Made-up devices that visit the city again and again, for nextvisit.test.js: the real pace keeper with the real rules for the level.
import { costOf, drawSteps, firstStep, workSteps } from '../src/core/looks.js';
import { NextVisit, startOf } from '../src/core/nextvisit.js';
import { Pace } from '../src/core/pace.js';
import { LEVELS, ORDER, again, credible, levelFor } from '../src/core/settings.js';

export const DAY = 864e5;
// name: what the browser says about the graphics chip, if that says something. w, h, dpr: the window. hand: a phone or tablet. chip, brain: how fast the graphics chip and the processor really are. test: what the test of the first
// visit says about the chip. tells: the browser says how long the chip needs. shadows: so many times longer than the formula says it needs for
// the levels with shadows. hz: refreshes of the screen in a second.
export const DEVICES = {
  // Measured on 28 December 2026, see docs/devices.md. How fast the chip of the iPhone really is nobody knows; phones like it are about as fast as a laptop.
  iPhone: { name: 'Apple GPU', w: 393, h: 671, dpr: 3, hand: true, chip: 1, test: 0.25, brain: 0.92, cores: 4 },
  Surface: { w: 1368, h: 777, dpr: 2, chip: 0.77, test: 1, brain: 0.7, cores: 8, memory: 16, tells: true },
  // Made up.
  'iPhone that is slower than it looks': { name: 'Apple GPU', w: 393, h: 671, dpr: 3, hand: true, chip: 0.55, test: 0.25, brain: 0.6, cores: 4 },
  'iPhone that is bad with shadows': { name: 'Apple GPU', w: 393, h: 671, dpr: 3, hand: true, chip: 0.6, test: 0.25, brain: 0.6, cores: 4, shadows: 2.2 },
  'old iPhone': { name: 'Apple GPU', w: 375, h: 553, dpr: 2, hand: true, chip: 0.3, test: 0.25, brain: 0.4, cores: 2 },
  'tablet with a fast chip': { name: 'Apple GPU', w: 820, h: 1106, dpr: 2, hand: true, chip: 1.5, test: 0.25, brain: 1, cores: 8 },
  'cheap Android phone': { w: 360, h: 720, dpr: 2, hand: true, chip: 0.12, test: 0.12, brain: 0.15, cores: 8, memory: 4, tells: true },
  'middling Android phone': { w: 393, h: 760, dpr: 2.75, hand: true, chip: 0.6, test: 0.6, brain: 0.35, cores: 8, memory: 8, tells: true },
  'phone with little memory': { w: 393, h: 760, dpr: 2.75, hand: true, chip: 1.2, test: 0.3, brain: 0.6, cores: 8, memory: 4, tells: true },
  'fast Android phone, 120 Hz': { w: 412, h: 800, dpr: 3.5, hand: true, chip: 1.7, test: 0.3, brain: 0.8, cores: 8, memory: 8, tells: true, hz: 120 },
  'Mac with Safari': { name: 'Apple GPU', w: 1366, h: 808, dpr: 2, chip: 3.5, test: 0.5, brain: 1.3, cores: 8 },
  'simple laptop': { w: 1366, h: 768, dpr: 1, chip: 0.4, test: 0.4, brain: 0.5, cores: 8, memory: 8, tells: true },
  'middling laptop': { w: 1366, h: 768, dpr: 1, chip: 1, test: 1, brain: 0.9, cores: 8, memory: 8, tells: true },
};

const random = (seed) => () => {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed / 2147483648;
};

// One visit, the way city.js does it. found: what the page remembers, it is changed. calm: somebody saves the battery. wish: a level chosen by hand.
export function visit(device, found, day, { seconds = 300, calm = false, wish = null, hz = device.hz ?? 60 } = {}) {
  const { w, h, dpr, hand, chip, brain, tells, shadows = 1, memory } = device, guess = found.chip, next = random(day + 7), step = 1000 / hz;
  Object.assign(found, again(found, day * DAY));
  const level = wish ?? found.level, pane = { w, h, dpr: hand ? Math.min(1.7, dpr) : dpr }, base = LEVELS[level], looks = drawSteps(base, w, h, pane.dpr);
  const before = found.at?.[level] ?? {}, judge = new NextVisit();
  // It has to find out by itself how often the screen refreshes.
  const pace = new Pace({ fastest: 1000 / (calm ? 31 : hand ? 95 : 125), draw: 0, work: workSteps, state: before });
  pace.climb(looks.length - 1, workSteps, looks.map((s) => costOf(s, base, w, h, guess)));
  if (before.scale) pace.draw = Math.max(0, looks.findIndex((s) => s.scale <= before.scale + 0.01));
  else {
    const start = startOf(looks, base, w, h, firstStep(looks, base, w, h, guess, brain), found.at?.[ORDER[ORDER.indexOf(level) - 1]]);
    pace.draw = start.draw;
    pace.every = Math.max(pace.every, pace.refreshes(start.every));
  }
  const began = { scale: looks[pace.draw].scale, every: pace.every };
  let like = level, v = 0, cpuFree = 0, gpuFree = 0, note = 0, busy = 8, sharp = 0, n = 0, changed = true;
  pace.change = () => (changed = true);
  while (v < seconds * 1000) {
    v += step;
    if (v < cpuFree || gpuFree - v > step * 0.9 || !pace.due(v)) continue;
    // Some places are harder than others, for a minute each.
    const place = [0.9, 1, 1.1, 0.95][Math.floor(v / 60000) % 4], extra = LEVELS[like].shadows ? shadows : 1;
    const c = ((LEVELS[like].toil * (0.75 + 0.45 * Math.min(1.9, w / h))) / brain) * (1 - 0.12 * pace.work) * (0.9 + 0.2 * next());
    const g = costOf(looks[pace.draw], LEVELS[like], w, h, chip) * place * extra * (0.95 + 0.1 * next());
    cpuFree = v + c;
    gpuFree = Math.max(gpuFree, v + c * 0.5) + g;
    busy += (c - busy) * 0.08;
    pace.note(v, c, true, tells ? g : null);
    sharp += looks[pace.draw].scale;
    n++;
    if (v < note) continue;
    note = v + 5000;
    const look = looks[pace.draw], { every, first, goal, work, mean } = pace;
    const answer = judge.note({
      auto: !wish, level, like, changed, late: mean > 45 || pace.spent(busy), mean, every, first, goal, work, busy, chip: tells ? g : null,
      scale: look.scale, top: !pace.draw, cost: costOf(look, base, w, h), pane, hand, memory,
    }, found, day * DAY + v);
    changed = false;
    if (answer?.at) like = answer.at;
    if (answer) Object.assign(found, answer.changes);
  }
  return { level, like, began, rate: (1000 * n) / v, scale: sharp / n };
}

// What the page knows after the tests of the first visit.
export const known = ({ name = 'some chip', test, brain, hand = false, memory, cores }) => {
  const chip = name === 'some chip' ? test : credible(test, name);
  return { name, chip, brain, level: levelFor({ chip, brain }, { hand, memory, cores }) };
};

// The same device day after day.
export function visits(device, days, options, found = known(device)) {
  return Array.from({ length: days }, (_, day) => visit(device, found, day, options));
}
