// The pace keeper on made-up devices: does it find a good balance, and does it stay there?
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Pace } from '../src/core/pace.js';

const random = (seed) => () => {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed / 2147483648;
};

// A device that needs so many ms for a picture. draw: share of the graphics time that the sharpness
// decides. The rest hangs on the number of things. hiccup: now and then something else takes time.
// tells: the browser says how long the graphics chip needs, or only so much of it.
// rough: so many seconds at the start everything takes three times as long. over: called when that ends.
// saves: [from, to] in seconds: the phone saves power, and the screen refreshes itself only 30 times a second.
// The answer: pictures a second and the share of late ones in the last 20 seconds, how it is at the end, and for the whole
// time the share of less sharp pictures (soft) and how many steps were left out on average (left).
function play(pace, { period = 1000 / 60, gpu = 5, cpu = 4, hz = period, hiccup = 0, hot, tells, rough = 0, over, saves }, seconds = 60) {
  const next = random(5);
  let v = 0, cpuFree = 0, gpuFree = 0, soft = 0, left = 0;
  const drawn = [];
  while (v < seconds * 1000) {
    v += saves && v >= saves[0] * 1000 && v < saves[1] * 1000 ? 1000 / 30 : hz;
    if (over && v > rough * 1000) over = over();
    if (v < cpuFree || gpuFree - v > hz * 0.9) continue;
    if (!pace.due(v)) continue;
    const heat = (hot && v > hot.after ? hot.times : 1) * (v < rough * 1000 ? 3 : 1);
    const c = cpu * heat * (1 - 0.17 * pace.work) * (0.9 + 0.2 * next()) + (next() < hiccup ? 25 : 0);
    const g = gpu * heat * (0.35 * (1 - 0.1 * pace.work) + 0.65 * 0.79 ** pace.draw) * (0.95 + 0.1 * next());
    cpuFree = v + c;
    gpuFree = Math.max(gpuFree, v + c * 0.5) + g;
    pace.note(v, c, true, tells ? g * tells : null);
    soft += pace.draw > 0 ? 1 : 0;
    left += pace.draw + pace.work;
    drawn.push(v);
  }
  const from = drawn.findIndex((t) => t > (seconds - 20) * 1000);
  const gaps = drawn.slice(from + 1).map((t, i) => t - drawn[from + i]);
  const goal = pace.every * hz;
  return { rate: 1000 / (gaps.reduce((a, b) => a + b, 0) / gaps.length), late: gaps.filter((g) => g > goal * 1.3).length / gaps.length, every: pace.every, draw: pace.draw, work: pace.work, soft: soft / drawn.length, left: left / drawn.length };
}

test('a fast computer keeps everything', () => {
  const r = play(new Pace(), { gpu: 6, cpu: 4 });
  assert.deepEqual([r.every, r.draw, r.work], [1, 0, 0]);
  assert.ok(r.rate > 59);
});

test('a slow graphics chip gets a less sharp picture, but 60 of them', () => {
  const r = play(new Pace(), { gpu: 24, cpu: 4 });
  assert.equal(r.every, 1);
  assert.ok(r.draw >= 1 && r.draw <= 5, `${r.draw} steps`);
  assert.equal(r.work, 0);
  assert.ok(r.rate > 56 && r.late < 0.1, `${r.rate} a second, ${r.late} late`);
});

test('a slow processor loses some of the view, not sharpness', () => {
  const r = play(new Pace(), { gpu: 5, cpu: 21 });
  assert.equal(r.every, 1);
  assert.equal(r.draw, 0);
  assert.ok(r.work >= 1);
  assert.ok(r.rate > 56, `${r.rate} a second`);
});

test('a very slow phone gets an even 30, with a fair picture', () => {
  const r = play(new Pace(), { gpu: 45, cpu: 14 });
  assert.equal(r.every, 2);
  assert.ok(r.draw < 6, `${r.draw} steps`);
  assert.ok(r.rate > 28.5 && r.rate < 30.5 && r.late < 0.1, `${r.rate} a second, ${r.late} late`);
});

test('a processor that never makes 60 gets an even 30 too', () => {
  const r = play(new Pace(), { gpu: 6, cpu: 40 }, 90);
  assert.equal(r.every, 2);
  assert.ok(r.rate > 28 && r.late < 0.12, `${r.rate} a second, ${r.late} late`);
  assert.ok(r.draw <= 1, 'the picture stays sharp, it is not to blame');
});

test('a screen that shows only 30 pictures is not a reason to spoil them', () => {
  // The saving mode of a phone: the browser calls 30 times a second, whatever we do.
  const pace = new Pace();
  const r = play(pace, { gpu: 5, cpu: 4, hz: 1000 / 30 }, 120);
  assert.deepEqual([r.soft, r.left], [0, 0]); // not for a moment
  assert.ok(r.rate > 29);
  assert.ok(Math.abs(pace.period - 1000 / 30) < 0.1 && pace.every === 1, `${pace.period} ms`);
});

test('a phone that begins to save power, and stops again', () => {
  const pace = new Pace({ fastest: 1000 / 95 });
  const during = play(pace, { gpu: 9, cpu: 4, saves: [20, 999] }, 90);
  assert.ok(during.rate > 29 && during.left < 0.05, `${during.rate} a second, ${during.left} steps left out`);
  const after = new Pace({ fastest: 1000 / 95 }), r = play(after, { gpu: 9, cpu: 4, saves: [20, 60] }, 90);
  assert.ok(r.rate > 59 && r.left < 0.05, `${r.rate} a second, ${r.left} steps left out`);
});

test('a device that is too slow is not taken for a slow screen', () => {
  for (const device of [{ gpu: 24, cpu: 4 }, { gpu: 45, cpu: 14 }, { gpu: 70, cpu: 4 }, { gpu: 6, cpu: 27 }, { gpu: 6, cpu: 40 }, { gpu: 90, cpu: 60 }]) {
    const pace = new Pace();
    play(pace, device, 200);
    assert.ok(pace.period < 17, `${JSON.stringify(device)}: ${pace.period} ms`);
  }
});

test('what was right the last time is right again, also on a fast screen', () => {
  const hz = 1000 / 120, phone = new Pace({ fastest: 1000 / 95, state: { every: 2, first: 2 } });
  assert.ok(play(phone, { hz, gpu: 5, cpu: 3 }, 20.5).rate > 59); // from the beginning
  // Another one can only do 30.
  assert.equal(new Pace({ fastest: 1000 / 95, state: { every: 2, first: 1 } }).every, 2);
  // Somebody saved the battery, and does not do it any more. And the other way round.
  assert.equal(new Pace({ fastest: 1000 / 95, state: { every: 2, first: 2 } }).every, 1);
  assert.equal(new Pace({ fastest: 1000 / 31, state: { every: 1, first: 1 } }).every, 2);
  // Noted down before 28 December 2026.
  assert.equal(new Pace({ fastest: 1000 / 95, state: { every: 2 } }).every, 2);
});

test('so many refreshes on every screen', () => {
  const on = (period, fastest) => [1, 2, 3].map((n) => new Pace({ period, fastest }).refreshes(n));
  assert.deepEqual(on(1000 / 60, 1000 / 95), [1, 2, 3]);
  assert.deepEqual(on(1000 / 120, 1000 / 95), [2, 4, 6]);
  assert.deepEqual(on(1000 / 120, 1000 / 125), [1, 2, 3]); // a computer may use what its screen can do
  assert.deepEqual(on(1000 / 60, 1000 / 31), [2, 2, 3]); // to save the battery: 30 a second, not 15
  assert.deepEqual(on(1000 / 120, 1000 / 31), [4, 4, 6]);
});

test('fast screens: a phone stops at 60, a computer uses what it can', () => {
  const phone = play(new Pace({ period: 1000 / 120, fastest: 1000 / 62 }), { hz: 1000 / 120, gpu: 5, cpu: 5 });
  assert.equal(phone.every, 2);
  assert.ok(Math.abs(phone.rate - 60) < 1);
  const computer = play(new Pace({ period: 1000 / 120 }), { hz: 1000 / 120, gpu: 4, cpu: 3 });
  assert.equal(computer.every, 1);
  assert.ok(computer.rate > 117);
  const middle = play(new Pace({ period: 1000 / 120 }), { hz: 1000 / 120, gpu: 14, cpu: 9 }, 90);
  assert.ok(middle.rate > 55 && middle.late < 0.12, `${middle.rate} a second`);
});

test('a screen that turns out to be faster is noticed', () => {
  const pace = new Pace({ period: 1000 / 60 });
  play(pace, { hz: 1000 / 144, gpu: 2, cpu: 2 }, 30);
  assert.ok(Math.abs(pace.period - 1000 / 144) < 0.5, `${pace.period}`);
});

test('a phone that gets warm is noticed, and it does not jump back and forth', () => {
  let changes = 0;
  const pace = new Pace({ change: () => changes++ });
  const r = play(pace, { gpu: 14, cpu: 5, hot: { after: 60000, times: 1.5 } }, 300);
  assert.equal(r.every, 1);
  assert.ok(r.draw >= 1);
  assert.ok(r.rate > 56, `${r.rate} a second`);
  assert.ok(changes < 24, `${changes} changes in five minutes`);
});

test('where the browser tells what the chip needs, nothing is tried in vain', () => {
  const why = [];
  const pace = new Pace({ change: (p, w) => why.push(w) });
  const r = play(pace, { gpu: 22, cpu: 4, tells: true }, 200);
  assert.equal(r.every, 1);
  assert.ok(r.rate > 58 && r.late < 0.05, `${r.rate} a second, ${r.late} late`);
  assert.ok(why.filter((w) => w === 'undo').length <= 1, why.join(' '));
  const slow = [];
  const brain = play(new Pace({ change: (p) => slow.push(p.draw) }), { gpu: 5, cpu: 20, tells: true });
  assert.ok(slow.every((d) => d === 0), 'the picture stayed sharp all the time');
  assert.ok(brain.rate > 56, `${brain.rate} a second`);
});

test('a chip that has more to do than it says', () => {
  // The browser puts the page together with the same chip, and other programs draw too. The time it tells is only the city's.
  for (const [gpu, tells] of [[19, 0.5], [18.5, 0.6], [22, 0.4], [26, 0.4]]) {
    const r = play(new Pace(), { gpu, cpu: 5, tells }, 90);
    assert.equal(r.every, 1, `${gpu} ms, tells ${tells}: 60 pictures, not 30`);
    assert.ok(r.draw >= 1, 'with fewer dots');
    assert.ok(r.rate > 56 && r.late < 0.1, `${gpu} ms, tells ${tells}: ${r.rate} a second, ${r.late} late`);
  }
});

test('trouble from outside does not spoil the picture', () => {
  // Another program takes the processor now and then. Fewer dots cannot help against that.
  for (const tells of [false, true]) {
    const r = play(new Pace(), { gpu: 5, cpu: 4, hiccup: 0.2, tells }, 400);
    assert.ok(r.soft < 0.2, `less sharp for ${Math.round(r.soft * 100)} % of the time`);
    assert.ok(r.late < 0.12 && r.rate > 28, `${r.rate} a second, ${r.late} late`);
  }
  // Only a little trouble: not even, but no reason for 30 pictures a second or an empty city.
  for (const [gpu, cpu] of [[5, 4], [13, 6]]) for (const tells of [0, 1, 0.5]) {
    const r = play(new Pace(), { gpu, cpu, hiccup: 0.08, tells }, 300);
    assert.equal(r.every, 1);
    assert.ok(r.rate > 52, `${gpu} ${cpu} ${tells}: ${r.rate} a second`);
    assert.ok(r.left < 3, `${gpu} ${cpu} ${tells}: ${r.left.toFixed(1)} steps left out`);
  }
});

test('a rough start is forgotten', () => {
  for (const tells of [false, true]) {
    const r = play(new Pace(), { gpu: 13, cpu: 6, rough: 12, tells }, 150);
    assert.equal(r.every, 1, `browser tells: ${tells}`);
    assert.ok(r.rate > 57 && r.draw <= 3, `${r.rate} a second, ${r.draw} steps`);
  }
});

test('when it is known that the rough start is over, everything is good again at once', () => {
  for (const tells of [false, true]) {
    const pace = new Pace({ state: { draw: 1 } });
    let worst = null;
    const over = () => {
      worst = [pace.every, pace.draw, pace.work];
      pace.retry({ every: 1, draw: 1, work: 0 });
    };
    const r = play(pace, { gpu: 13, cpu: 6, rough: 30, tells, over }, 52);
    assert.notDeepEqual(worst, [1, 1, 0], 'something was left out for a while');
    assert.equal(r.every, 1, `browser tells: ${tells}`);
    assert.ok(r.rate > 57 && r.draw <= 2 && !r.work, `${r.rate} a second, ${r.draw} and ${r.work} steps`);
  }
});

test('a careful start ends soon after the rough time', () => {
  for (const tells of [false, true]) {
    const pace = new Pace({ state: { every: 2 } });
    const r = play(pace, { gpu: 8, cpu: 5, rough: 10, tells, over: () => pace.retry({ every: 2, draw: 0, work: 0 }) }, 16);
    assert.equal(r.every, 1, `browser tells: ${tells}`);
  }
  // Where 60 are out of reach, the try is over quickly.
  const slow = new Pace({ state: { every: 2 } });
  const r = play(slow, { gpu: 24, cpu: 14, rough: 10, over: () => slow.retry({ every: 2, draw: 0, work: 0 }) }, 60);
  assert.ok(r.rate > 28 && r.late < 0.12, `${r.rate} a second, ${r.late} late`);
});

test('beginning anew keeps what is better by now, and the limit', () => {
  const pace = new Pace({ state: { every: 1, draw: 1, work: 2 } });
  pace.retry({ every: 1, draw: 3, work: 1 });
  assert.deepEqual([pace.every, pace.draw, pace.work], [1, 1, 1]);
  pace.retry({ every: 2, draw: 0, work: 0 });
  assert.deepEqual([pace.every, pace.draw, pace.work], [1, 1, 1], 'more pictures than before');
  pace.limit(1000 / 31); // to save the battery
  pace.retry({ every: 1, draw: 0, work: 0 });
  assert.deepEqual([pace.every, pace.draw, pace.work], [2, 0, 0]);
});

test('beginning anew does not ask for 60 pictures as sharp as 30 can be', () => {
  const pace = new Pace({ state: { every: 2, draw: 2, work: 1 } });
  pace.retry({ every: 1, draw: 4, work: 0 });
  assert.deepEqual([pace.every, pace.draw, pace.work], [1, 4, 0]);
});

test('a middling phone gets 60 pictures rather than a sharp 30', () => {
  for (const tells of [false, true]) {
    const r = play(new Pace(), { gpu: 30, cpu: 7, tells }, 150);
    assert.equal(r.every, 1, `browser tells: ${tells}`);
    assert.ok(r.rate > 55, `${r.rate} a second`);
  }
});

test('an old phone that cannot make 30 gets an even 20', () => {
  const r = play(new Pace(), { gpu: 110, cpu: 40 }, 120);
  assert.equal(r.every, 3);
  assert.ok(r.rate > 18.5 && r.late < 0.12, `${r.rate} a second, ${r.late} late`);
});

test('a city that is too much is noticed, whichever part is too slow', () => {
  const spent = (device) => {
    const pace = new Pace();
    play(pace, device, 90);
    return pace.spent(device.cpu * (1 - 0.17 * pace.work));
  };
  for (const tells of [false, true]) {
    assert.ok(spent({ gpu: 5, cpu: 90, tells }), 'only the processor is too slow');
    assert.ok(spent({ gpu: 130, cpu: 8, tells }), 'only the graphics chip is too slow');
    for (const [gpu, cpu] of [[5, 4], [24, 4], [5, 21], [13, 6], [30, 7]]) assert.ok(!spent({ gpu, cpu, tells }), `${gpu} ${cpu} is fine`);
  }
});

test('saving the battery: 30 pictures, and back', () => {
  const pace = new Pace();
  pace.limit(1000 / 31);
  const r = play(pace, { gpu: 5, cpu: 4 }, 30);
  assert.equal(r.every, 2);
  assert.ok(Math.abs(r.rate - 30) < 0.5);
  pace.limit(0);
  assert.equal(pace.every, 1);
});

test('a window with another size has other steps', () => {
  const pace = new Pace({ state: { draw: 6 } });
  pace.climb(4);
  assert.equal(pace.draw, 4);
});

test('single slow pictures change nothing', () => {
  const r = play(new Pace(), { gpu: 6, cpu: 4, hiccup: 0.01 });
  assert.deepEqual([r.every, r.draw, r.work], [1, 0, 0]);
});

test('what was found last time is used again', () => {
  const r = play(new Pace({ state: { every: 2, draw: 3, work: 9 } }), { gpu: 60, cpu: 14 }, 20);
  assert.equal(r.every, 2);
  assert.ok(r.work <= 3);
});
