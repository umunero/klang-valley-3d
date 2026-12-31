// The gears, the pedals, the hand brake, the levers at the wheel and the instruments of the first Proton Saga: src/life/carhands.js reckons what they do, src/life/sagalevers.js turns them.
import assert from 'node:assert/strict';
import test from 'node:test';
import { PACE, SIGNS, atRest, gateOf, paceOf, pushOf } from '../src/life/carhands.js';
import { CarMotion, LIMITS } from '../src/life/carmotion.js';
import { BONE, movingShape } from '../src/life/carparts.js';
import { AXES, LEVER, LEVERS, PIVOTS, STALK, WIPE, held, leversOf, revsAt, speedAt } from '../src/life/sagalevers.js';

const { solid } = movingShape({ id: 'saga' }), run = (m, seconds, each = () => {}) => { for (let t = 0; t < seconds; t += 1 / 60) { m.update(1 / 60); each(t); } };
const car = () => { const m = new CarMotion('saga'); m.engine = true; return m; }, near = (a, b, far, what) => assert.ok(Math.abs(a - b) <= far, `${what}: ${a} is not ${b}`);
const leverOf = (more) => Math.floor(((more + 0.0005) % 1) * 128), partOf = (more) => Math.floor(more + 0.0005);
// Where a lever turns a place to
const turned = (out, lever, p, pivot) => {
  const [x, y, z, w] = out.slice(lever * 4 - 4, lever * 4), v = p.map((q, i) => q - pivot[i]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const inner = cross([x, y, z], v).map((q, i) => q + w * v[i]);
  return cross([x, y, z], inner).map((q, i) => p[i] + 2 * q);
};
const levers = (change = {}) => leversOf({ ...atRest(), ...change }, new Float32Array(LEVERS * 4));

test('every lever has corners that turn around one place, and its number does not change the part they belong to', () => {
  const seen = new Map();
  for (let i = 0; i < solid.more.length; i += 4) {
    const lever = leverOf(solid.more[i + 3]);
    if (!lever) continue;
    const one = seen.get(lever) ?? { n: 0, places: new Set(), parts: new Set() };
    one.n++;
    one.places.add([...solid.more.slice(i, i + 3)].map((v) => v.toFixed(4)).join());
    one.parts.add(partOf(solid.more[i + 3]));
    seen.set(lever, one);
  }
  assert.deepEqual([...seen.keys()].sort((a, b) => a - b), Array.from({ length: LEVERS }, (_, i) => i + 1));
  for (const [lever, { n, places, parts }] of seen) {
    assert.ok(n >= 12, `lever ${lever} has ${n} corners`);
    assert.ok(places.size === (lever === LEVER.clutch || lever === LEVER.gas ? 2 : 1), `lever ${lever} turns around ${[...places].join(' and ')}`); // the shoes of the driver go along
    for (const part of parts) assert.ok(Number.isInteger(part) && part >= 0, `lever ${lever}`);
  }
  for (const part of [BONE.body, BONE.driver, 50]) for (const lever of Object.values(LEVER)) for (const share of [0, 0.5, 1]) { const more = Math.fround(held(part, lever, share)); assert.deepEqual([partOf(more), leverOf(more)], [part, lever]); }
});

test('at rest nothing is out of its place, and every turn is a clean one', () => {
  const rest = levers();
  for (let i = 1; i <= LEVERS; i++) near(Math.hypot(...rest.slice(i * 4 - 4, i * 4)), 1, 1e-6, `lever ${i}`);
  // The needles point to 0, the hand brake is up as it was built, and the pedals, the stick and the levers at the wheel stand still
  for (const k of ['speed', 'revs', 'fuel', 'heat', 'stick', 'hand', 'clutch', 'brake', 'gas', 'stalk', 'lamps', 'wiper', 'key']) near(Math.abs(rest[LEVER[k] * 4 - 1]), 1, 1e-6, k);
  const all = levers({ kmh: 90, revs: 3, fuel: 0.6, heat: 0.5, far: 123456.7, trip: 987.6, gate: 1, push: -1, hand: 0, clutch: 1, stop: 1, gas: 1, stalk: -1, lamps: 2, sweep: 1, key: 1 });
  for (let i = 1; i <= LEVERS; i++) near(Math.hypot(...all.slice(i * 4 - 4, i * 4)), 1, 1e-6, `lever ${i}`);
});

test('the needles go round with the speed and the turns', () => {
  let last = [Infinity, Infinity];
  for (let i = 0; i <= 40; i++) { const now = [speedAt(i * 4.5), revsAt(i * 0.2)]; if (i) assert.ok(now[0] < last[0] && now[1] < last[1], `step ${i}`); last = now; }
  near(speedAt(80), 90, 0.01, '80 km/h stands upright');
  // A place at the tip of the needle goes from the left over the top to the right
  const at = (kmh) => turned(levers({ kmh }), LEVER.speed, [0, 0, -0.06], [0, 0, 0]);
  assert.ok(at(80)[1] > 0.045 && Math.abs(at(80)[2]) < 0.01 && at(160)[2] > 0.04, `${at(80)} ${at(160)}`);
});

test('both counters show whole numbers, and a drum turns only when the one behind it goes from 9 to 0', () => {
  const shown = (first, drums, change) => { const out = levers(change); return Array.from({ length: drums }, (_, i) => { const o = (first + i) * 4 - 4, a = (2 * Math.atan2(out[o + 2], out[o + 3]) * 5) / -Math.PI; return Math.round((((a % 10) + 10) % 10) * 100) / 100 % 10; }); };
  assert.deepEqual(shown(LEVER.far, 6, { far: 1019 }), [0, 0, 1, 0, 1, 9]);
  assert.deepEqual(shown(LEVER.trip, 4, { trip: 145.1 }), [1, 4, 5, 1]);
  assert.deepEqual(shown(LEVER.far, 6, { far: 4567.5 }), [0, 0, 4, 5, 6, 7.5]);
  assert.deepEqual(shown(LEVER.far, 6, { far: 199.5 }), [0, 0, 0, 1.5, 9.5, 9.5]);
  const { far, trip } = atRest();
  assert.ok(Number.isInteger(far) && Math.abs(trip * 10 - Math.round(trip * 10)) < 1e-9, 'the page begins with numbers that stand straight');
});

test('asked for a gear, the driver goes up to it and the wheels turn as fast as it says, on the spot', () => {
  for (const gear of [1, 2, 3, 4, 5, -1]) {
    const m = car(), seen = [];
    m.wish = gear;
    run(m, 16, () => { if (m.hands.now !== seen.at(-1)) seen.push(m.hands.now); });
    assert.deepEqual(seen.filter((g) => g), gear < 0 ? [-1] : Array.from({ length: gear }, (_, i) => i + 1), `gear ${gear}`);
    near(m.pose.kmh, m.pose.revs * paceOf(gear), 0.6, `gear ${gear}: km/h`);
    assert.ok(m.pose.revs > 2 && m.pose.revs < 3, `gear ${gear}: ${m.pose.revs}`);
    assert.deepEqual([m.pose.gate, m.pose.push, m.pose.hand].map((v) => Math.round(v * 100) / 100), [gateOf(gear), pushOf(gear), 0]);
    assert.deepEqual([m.x, m.z, m.speed], [0, 0, 0], 'the car stays where it is');
    assert.ok(m.pose.clutch < 0.05 && m.pose.far > 1019, `gear ${gear}: the clutch is up again and the counter runs`);
  }
  assert.ok(PACE.every((v, i) => !i || v > PACE[i - 1]));
});

// What the lists say about the car of 1990: 166 km/h, and 100 km/h in about 13 seconds. The owner asked why it stopped at 50
test('with the pedal on the floor it gets as fast as the real one, through all five gears', () => {
  const top = LIMITS.saga.top * 3.6, m = car(), after = {}, seen = [];
  assert.equal(Math.round(top), 166);
  run(m, 120, (t) => {
    m.go = m.gas = m.ready() ? 1 : 0;
    m.flat = true;
    for (const v of [50, 100]) if (m.speed * 3.6 > v) after[v] ??= t;
    if (m.hands.now && m.hands.now !== seen.at(-1)) seen.push(m.hands.now);
  });
  near(after[50], 5.5, 1.5, 'seconds to 50 km/h');
  near(after[100], 13, 1.5, 'seconds to 100 km/h');
  near(m.speed * 3.6, top, 2, 'top speed on the road');
  assert.deepEqual(seen, [1, 2, 3, 4, 5]);
  // On the rollers: up to the same speed, and each gear by itself at a calm one
  const r = car();
  r.wish = 5;
  r.flat = true;
  run(r, 40);
  near(r.pose.kmh, top, 1, 'top speed on the rollers');
  r.flat = false;
  run(r, 20);
  near(r.pose.kmh, 82, 3, 'the fifth gear, calmly');
  // The pedal let go it rolls out, and the other cars stay slow: they only go around the yard
  m.go = m.gas = 0;
  run(m, 5);
  assert.ok(m.speed * 3.6 < top - 5 && m.speed > 0, `${m.speed * 3.6}`);
  const other = new CarMotion('myvi');
  other.gas = 1;
  run(other, 20);
  assert.ok(other.speed * 3.6 < 51);
});

test('out of gear the wheels stop, the stick is in the middle and the hand brake goes up', () => {
  const m = car();
  m.wish = 3;
  run(m, 12);
  m.wish = 0;
  run(m, 8);
  assert.deepEqual([m.hands.now, m.pose.gate, m.pose.push, m.pose.hand].map((v) => Math.round(v * 100) / 100 + 0), [0, 0, 0, 1]);
  assert.equal(m.pose.kmh, 0);
  near(m.pose.revs, 0.8, 0.05, 'the engine still runs');
  m.engine = false;
  run(m, 2);
  assert.deepEqual([m.pose.revs, m.pose.key], [0, 0]);
});

test('each gear has its own place, and a change goes over the middle with the clutch down', () => {
  const places = [1, 2, 3, 4, 5, -1].map((g) => `${gateOf(g)} ${pushOf(g)}`);
  assert.equal(new Set(places).size, 6);
  const m = car();
  let crossed = 0;
  m.wish = 5;
  run(m, 16, () => { const { gate, push, clutch, gas } = m.pose; if (Math.abs(gate) > 0.03 && Math.abs(gate) < 0.97) { crossed++; assert.ok(Math.abs(push) < 0.35, `between two gates at ${push}`); assert.ok(clutch > 0.3 && gas < 0.4, `clutch ${clutch}, gas ${gas}`); } });
  assert.ok(crossed > 4, 'from the second to the third and from the fourth to the fifth it goes across');
});

test('the car drives off only with the engine on, a gear in and the hand brake down', () => {
  const m = car();
  m.go = 1;
  let ready = -1;
  assert.ok(!m.set, 'at first it stands without a gear');
  run(m, 3, (t) => { if (ready < 0 && m.set) ready = t; });
  assert.ok(ready > 0.6 && ready < 2, `ready after ${ready} s`);
  assert.equal(m.hands.gear, 1);
});

test('the levers at the wheel go with the indicators, the lamps and the wipers', () => {
  const m = car(), { state: s } = m;
  s.signal = m.signal = -1;
  s.lights = 1;
  m.wiping = true;
  run(m, 1.5);
  assert.deepEqual([m.pose.stalk, m.pose.lamps, m.pose.sweep], [-1, 2, 1]);
  assert.ok(s.signs & (1 << SIGNS.left) && !(s.signs & (1 << SIGNS.right)));
  // Seen from the driver the tip of the right lever goes up for the left side and down for the right one, as the wheel turns; that of the wipers goes down
  const tip = STALK.at(-1), up = (change, lever, p, pivot) => turned(levers(change), lever, p, pivot)[1] - p[1];
  assert.ok(up({ stalk: -1 }, LEVER.stalk, tip, PIVOTS.stalk) > 0.012 && up({ stalk: 1 }, LEVER.stalk, tip, PIVOTS.stalk) < -0.012);
  assert.ok(up({ sweep: 1 }, LEVER.wiper, WIPE.at(-1), PIVOTS.wiper) < -0.012);
  // The switch at its tip goes along: its middle stays on the line of the lever
  const gone = [LEVER.stalk, LEVER.lamps].map((lever) => turned(levers({ stalk: 1, lamps: 2 }), lever, tip, PIVOTS.stalk));
  assert.ok(Math.hypot(...gone[0].map((v, i) => v - gone[1][i])) < 0.004, `${gone}`);
  assert.ok(AXES.column[1] < 0);
  m.signal = 1;
  run(m, 1.5);
  assert.equal(m.pose.stalk, 1);
  assert.ok(s.signs & (1 << SIGNS.right));
});

test('pedals and hand brake move the way a foot and a hand push them', () => {
  const [x, y] = [0.765, 0.46]; // the middle of a pad
  for (const [k, by] of [['clutch', { clutch: 1 }], ['brake', { stop: 1 }], ['gas', { gas: 1 }]]) {
    const at = turned(levers(by), LEVER[k], [x, y, 0], [...PIVOTS[k], 0]);
    assert.ok(at[0] - x > 0.02 && at[0] - x < 0.06, `${k} goes ${at[0] - x} m forward`);
  }
  // The end of the hand brake goes down when it is let go
  const pivot = PIVOTS.hand, end = [pivot[0] + 0.25, pivot[1] + 0.1, pivot[2]], free = turned(levers({ hand: 0 }), LEVER.hand, end, pivot);
  assert.ok(free[1] < end[1] - 0.05, `${free}`);
});

test('nothing new is made while it runs', () => {
  const m = car(), out = new Float32Array(LEVERS * 4), { pose, state, hands } = m;
  m.wish = 2;
  run(m, 2);
  assert.ok(m.pose === pose && m.state === state && m.hands === hands && leversOf(m.pose, out) === out);
});
