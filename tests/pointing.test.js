// The arrow on the camera picture: directions out of the sensors of a phone, and the place on the way. Run: node --test tests/pointing.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import { latToZ, lonToX } from '../shared/geo.js';
import { Compass, Trail, facing, lost, round, towards, turnText } from '../src/transit/pointing.js';

const degrees = (rad) => (Math.round((rad * 180) / Math.PI) + 360) % 360;
const near = (a, b, most = 1.5) => Math.abs(round(((a - b) * Math.PI) / 180)) * (180 / Math.PI) <= most;
// alpha runs against the clock: a phone that looks to the east has turned by 270 degrees.
const alphaOf = (heading) => (360 - heading) % 360;

test('the camera looks where the back of the phone points, however far the phone is tilted', () => {
  for (const heading of [0, 45, 90, 200, 315]) {
    for (const beta of [0, 20, 60, 90, 110]) assert.ok(near(degrees(facing(alphaOf(heading), beta, 0).heading), heading), `${heading} degrees, tilted by ${beta}`);
  }
});

test('on its side a phone looks the same way, turned to the left or to the right', () => {
  // Upright and to the north, then turned around the line of sight. The browser says that as beta 0 and gamma -90 or 90.
  assert.ok(near(degrees(facing(270, 0, -90, 90).heading), 0) || near(degrees(facing(90, 0, -90, 90).heading), 0));
  // Without the angle of the screen it would be the same as soon as the phone is upright: only the back of the phone counts then.
  for (const [alpha, gamma, screen] of [[90, -80, 90], [270, 80, 270]]) {
    const flat = facing(alpha, 0, gamma, screen).heading, back = facing(alpha, 0, Math.sign(gamma) * 89.9, screen).heading;
    assert.ok(near(degrees(flat), degrees(back), 2), `tilted ${degrees(flat)}, upright ${degrees(back)}`);
  }
});

test('north, east, south and west on the map', () => {
  const kl = { x: lonToX(101.7), z: latToZ(3.15) }, to = (lat, lon) => degrees(towards(kl, { x: lonToX(lon), z: latToZ(lat) }));
  assert.deepEqual([to(3.16, 101.7), to(3.15, 101.71), to(3.14, 101.7), to(3.15, 101.69)], [0, 90, 180, 270]);
});

test('Android: only what is measured from north counts', () => {
  const c = new Compass();
  assert.equal(c.take({ alpha: 100, beta: 60, gamma: 0, absolute: false, type: 'deviceorientation' }), false);
  assert.equal(c.heading, null);
  assert.equal(c.take({ alpha: null, beta: null, gamma: null, type: 'deviceorientationabsolute' }), false, 'a computer without sensors');
  assert.ok(c.take({ alpha: alphaOf(120), beta: 60, gamma: 0, type: 'deviceorientationabsolute' }));
  assert.ok(near(degrees(c.heading), 120));
});

test('iPhone: the turning begins anywhere, the compass says where north is', () => {
  const c = new Compass(), say = (heading, more) => c.take({ alpha: (alphaOf(heading) + 77) % 360, beta: 40, gamma: 0, webkitCompassHeading: heading, webkitCompassAccuracy: 10, ...more });
  say(30);
  assert.ok(near(degrees(c.heading), 30));
  say(200, { webkitCompassHeading: 230 }); // a train goes by: the needle jumps, the arrow hardly moves
  assert.ok(near(degrees(c.heading), 200, 4), String(degrees(c.heading)));
  assert.ok(c.sure);
  say(200, { webkitCompassAccuracy: 50 });
  assert.equal(c.sure, false);
});

test('without a compass the way they walk says it, but only while they walk', () => {
  const c = new Compass();
  c.walked(90, 0.1);
  c.walked(null, null);
  c.walked(NaN, 1.2);
  assert.equal(c.heading, null);
  c.walked(90, 1.2);
  assert.equal(degrees(c.heading), 90);
});

test('the arrow goes ahead along the way, around the corner, to the end', () => {
  const t = new Trail({ x: 0, z: 0 }, [{ x: 100, z: 0 }, { x: 100, z: 50 }]);
  const a = t.at({ x: 0, z: 2 });
  assert.deepEqual([a.x, a.z, a.metres, a.off], [15, 0, 152, 2]);
  assert.equal(t.at({ x: 60, z: 0 }, 60).x, 90, 'a rough position: further ahead, but not more than 30 m');
  const corner = t.at({ x: 95, z: 0 });
  assert.deepEqual([corner.x, corner.z], [100, 10]);
  assert.deepEqual([t.at({ x: 100, z: 48 }).z, t.at({ x: 100, z: 48 }).metres], [50, 2]);
  assert.ok(lost(t.at({ x: 100, z: 120 }).off) && !lost(30) && !lost(50, 60));
});

test('a way that passes the same place twice does not jump back or ahead', () => {
  // Out along a street, over a bridge and back on the other side.
  const t = new Trail({ x: 0, z: 0 }, [{ x: 300, z: 0 }, { x: 300, z: 6 }, { x: 0, z: 6 }]);
  t.at({ x: 0, z: 0 });
  assert.ok(t.at({ x: 40, z: 5 }).metres > 500, 'still on the way out');
  for (let x = 40; x <= 300; x += 20) t.at({ x, z: 0 });
  for (let x = 300; x >= 100; x -= 20) t.at({ x, z: 6 });
  assert.ok(t.at({ x: 90, z: 1 }).metres < 110, 'on the way back');
});

test('the words for a turn', () => {
  const say = (d) => turnText((d * Math.PI) / 180);
  assert.deepEqual([0, -20, 40, -90, 100, 170].map(say), ['Straight on', 'Straight on', 'A little to the right', 'Turn left', 'Turn right', 'Turn around']);
});
