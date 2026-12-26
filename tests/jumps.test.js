// Running and jumping on the stairs of a station: up them the steps come up faster than the jump, down them the roof over them
// comes down on the head. Nobody may get through either. The ways on foot between two stations have the same test in walks.js.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FLOOR, STAIR, toWorld } from '../shared/station.js';
import { TALL } from '../src/life/avatar-dress.js';
import { Player } from '../src/life/player.js';
import { Travel } from '../src/transit/travel.js';
import { Solids } from '../src/world/solids.js';
import { built, terrain } from './built.js';
import { passage } from './jamek.js';
import { jumps } from './walker.js';

// One station of each kind, as in leading.test.js
const KINDS = ['KJ37', 'KJ31', 'KJ33', 'KJ22', 'KJ18', 'AG18', 'KT5', 'AG12', 'KJ4', 'MR7'], SPEED = 7.6;

// Runs from one end of the stairs towards the other and jumps on the way. Gives how high above the steps somebody comes, and how
// high they stand in the end.
function jump({ solids }, [ax, ay, az], [bx, by, bz], t, dt) {
  const long = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / long, dz = (bz - az) / long, player = Object.create(Player.prototype);
  const over = () => player.y - (ay + (by - ay) * Math.max(0, Math.min(1, ((player.x - ax) * dx + (player.z - az) * dz) / long)));
  const after = Travel.prototype.after.bind({ game: { player, world: { solids } } });
  Object.assign(player, { turn: 0, step: 0, stride: 0, sit: 0, air: 0 });
  player.place(ax + (bx - ax) * t, 0, az + (bz - az) * t);
  player.y = solids.floor(player.x, player.z, ay + (by - ay) * t + 0.3);
  if (Math.abs(over()) > 0.4) return null; // no steps there
  Object.assign(player, { vx: dx * SPEED, vz: dz * SPEED });
  let high = 0;
  for (let n = 0; n < 3 / dt && !(n > 2 && player.ground); n++) {
    player.walk(dt, { x: 0, y: 1 }, Math.atan2(-dx, -dz), { run: true, jump: !n, solids });
    after();
    high = Math.max(high, over());
  }
  return { high, end: player.ground ? over() : -Infinity };
}

test('who runs on the stairs of a station and jumps lands on the steps', () => {
  for (const code of KINDS) {
    const s = built(code), { st, L } = s, hall = st.y + L.hall.y, stairs = [];
    s.world.underground = false;
    for (const [i, { shape: { foot, top } }] of s.exits.entries()) {
      const [fx, fz] = toWorld(st, ...foot), [tx, tz] = toWorld(st, ...top);
      stairs.push([`stairs to the street ${i}`, [fx, terrain.at(fx, fz), fz], [tx, hall, tz], 2.95 - TALL]); // so high over the steps the roof is
    }
    for (const { platform, u0, u1, v } of L.stairs) {
      const [ax, az] = toWorld(st, u0, v + STAIR / 4), [bx, bz] = toWorld(st, u1, v + STAIR / 4);
      stairs.push([`stairs to platform ${platform}`, [ax, hall, az], [bx, (st.stacked ? st.ys[platform] : st.y) + FLOOR, bz], Infinity]);
    }
    let tries = 0;
    for (const [name, a, b, most] of stairs) {
      if (Math.hypot(b[0] - a[0], b[2] - a[2]) < 3) continue;
      for (const dt of [0.05, 1 / 60]) for (const [way, from, to] of [['up', a, b], ['down', b, a]]) for (let t = 0.1; t < 0.9; t += 0.05) {
        const found = jump(s, from, to, t, dt), where = `${code}, ${name}, ${way} from ${Math.round(t * 100)} %, ${Math.round(1 / dt)} pictures a second`;
        if (!found) continue;
        tries++;
        assert.ok(Math.abs(found.end) < 0.6, `${where}: ends ${found.end.toFixed(1)} m above the steps`);
        assert.ok(found.high < most, `${where}: ${found.high.toFixed(1)} m up, the head is in the roof`);
      }
    }
    assert.ok(tries > 20, `${code}: only ${tries} places tried`);
  }
});

test('a ceiling ends a jump at once, steps lift the feet onto them, and the game knows how high they are then', () => {
  const world = { tiles: new Map(), terrain, underground: true }, solids = (world.solids = new Solids(world)), low = -100, far = 1000;
  const slab = (y) => [-far, -far, y, far, -far, y, 0, far, y];
  solids.add(0, 0, far, [], [...slab(low), ...slab(low + 2.3)]);
  const jumping = (y, vy) => {
    const body = { x: 0, y: low + y, z: 0, vy, high: Math.max(0, y) };
    solids.jumping(body, 1.75);
    return [body.y - low, body.vy, body.high].map((n) => +n.toFixed(2));
  };
  assert.deepEqual(jumping(0.4, 3), [0.4, 3, 0.4], 'there is still room over the head');
  assert.deepEqual(jumping(0.8, 3), [0.55, 0, 0.55], 'the head touches the ceiling');
  assert.deepEqual(jumping(0.8, -2), [0.55, -2, 0.55], 'on the way down, below a ceiling that comes down as well');
  assert.deepEqual(jumping(-0.2, 1), [0, 1, 0], 'the steps came up faster');
});

test('the same on the way at Masjid Jamek', () => assert.deepEqual([...jumps(passage, 0.05), ...jumps(passage, 1 / 60)], []));
