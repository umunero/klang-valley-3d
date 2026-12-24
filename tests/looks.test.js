// The steps for saving, and where different devices start.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { drawSteps, firstStep, lighten, workSteps } from '../src/core/looks.js';
import { LEVELS, again, levelFor, lower } from '../src/core/settings.js';

const DEVICES = {
  // w, h, dpr, speed of the chip, hand held, memory, processor cores, speed of the processor
  'very old phone': [360, 640, 2, 0.05, true, 1.5, 4, 0.06],
  'cheap Android phone': [360, 800, 2, 0.12, true, 3, 8, 0.15],
  'middling Android phone': [393, 851, 2.75, 0.6, true, 6, 8, 0.35],
  'fast Android phone': [412, 915, 3.5, 1.7, true, 8, 8],
  iPhone: [390, 844, 3, 1.2, true, undefined, 6],
  'old iPad': [768, 1024, 2, 0.3, true, undefined, 3, 0.4],
  'old laptop': [1366, 768, 1, 0.3, false, 4, 4, 0.4],
  'laptop that saves power': [1368, 912, 2, 1, false, 8, 8, 0.48],
  'middling laptop': [1368, 912, 2, 1, false, 8, 8],
  'computer for games': [2560, 1440, 1, 8, false, 8, 16],
  'television': [1920, 1080, 1, 0.1, false, 2, 4, 0.12],
};
const start = ([w, h, dpr, chip, hand, memory, cores, brain]) => {
  const level = levelFor({ chip, brain }, { hand, memory, cores });
  const steps = drawSteps(LEVELS[level], w, h, dpr), first = firstStep(steps, LEVELS[level], w, h, chip, brain);
  return { level, ...first, ...steps[first.draw], steps: steps.length };
};

test('every device starts with something sensible', () => {
  const all = Object.fromEntries(Object.entries(DEVICES).map(([name, d]) => [name, start(d)]));
  if (process.env.SHOW) console.table(all);
  assert.equal(all['very old phone'].level, 'lowest');
  assert.equal(all['very old phone'].every, 3);
  assert.equal(all['cheap Android phone'].level, 'low');
  assert.equal(all['cheap Android phone'].every, 2);
  assert.ok(all['cheap Android phone'].scale >= 0.65);
  assert.equal(all['middling Android phone'].level, 'low');
  assert.ok(all['middling Android phone'].scale >= 1.2 && all['middling Android phone'].every === 1);
  assert.equal(all['fast Android phone'].level, 'medium');
  assert.ok(all['fast Android phone'].scale >= 1.4 && all['fast Android phone'].every === 1);
  assert.equal(all.iPhone.level, 'medium');
  assert.equal(all['old iPad'].level, 'low');
  assert.equal(all['old laptop'].level, 'low');
  assert.equal(all['middling laptop'].level, 'medium');
  assert.equal(all['middling laptop'].every, 1);
  assert.equal(all['laptop that saves power'].level, 'medium');
  assert.equal(all['laptop that saves power'].every, 1);
  assert.equal(all['computer for games'].level, 'high');
  assert.equal(all['computer for games'].scale, 1);
  assert.equal(all.television.level, 'low');
});

test('steps go down one after the other and never get silly', () => {
  for (const level of Object.values(LEVELS)) {
    for (const [w, h, dpr] of [[320, 568, 2], [390, 844, 3], [1024, 768, 1], [1368, 912, 2], [3840, 2160, 1], [2560, 1440, 1.25]]) {
      const steps = drawSteps(level, w, h, dpr);
      steps.forEach((s, i) => i && assert.ok(s.scale < steps[i - 1].scale));
      assert.ok(steps[0].scale <= dpr + 1e-9);
      const last = steps.at(-1).scale;
      assert.ok((w * h * last * last) / 1e6 < 1.45, `${w} x ${h}: ${last}`);
      assert.ok(w * last > 180 && steps.length >= 3, `${w} x ${h}: ${steps.map((s) => s.scale)}`);
    }
  }
});

test('less work means less of everything', () => {
  const crowded = { ...LEVELS.medium, people: 56, cars: 34 };
  for (let i = 1; i <= workSteps; i++) {
    const a = lighten(crowded, i - 1), b = lighten(crowded, i);
    for (const k of ['cars', 'people', 'near', 'mid', 'far', 'lines']) assert.ok(b[k] < a[k], k);
    assert.ok(b.shade >= a.shade);
    // No step is in vain, even on a level without shadows, people and cars.
    for (const level of Object.values(LEVELS)) assert.ok(lighten(level, i).far < lighten(level, i - 1).far);
  }
});

test('a level that was too slow gets another chance after some days', () => {
  const day = 864e5, first = { name: 'some chip', chip: 1, level: 'medium' };
  const less = { ...first, ...lower(first, 'low', 0) };
  assert.equal(less.level, 'low');
  assert.equal(again(less, 0.5 * day), less);
  const back = again(less, 1.5 * day);
  assert.deepEqual([back.level, back.most, back.chip], ['medium', undefined, 1]);
  assert.equal(again(back, 400 * day), back); // it stays
  const second = { ...back, ...lower(back, 'low', 10 * day) };
  assert.equal(again(second, 12 * day).level, 'low'); // this time it takes longer
  assert.equal(again(second, 14 * day).level, 'medium');
  assert.equal(again({ ...first, level: 'low', most: 'low' }, 400 * day).level, 'low'); // after a crash it stays low, see device.js
});
