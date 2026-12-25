// At every station above the ground, with the looks they have in the game: from many places on each platform out by every exit and over
// to the other platform, and in from the street to the door of the train. The test person goes straight to each point of the guide and slides along what is in the way,
// like the player, but takes a quarter of a metre at once: a walk needs a few thousandths of a second. Run: node --test tests/everyway.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import { FLOOR, toWorld } from '../shared/station.js';

await import('./looks.js');
const { network, stations, terrain, world } = await import('./place.js'), { legsOf, play } = await import('./walker.js');
const { solids } = world, WIDE = 0.32, TALL = 1.75, STEP = 0.25, EVERY = 8, BLINK = 1 / 30; // metres, metres between two places on a platform, seconds

// Follows the arrow until done(game). Gives what is wrong, or null.
function follow(s, game, done) {
  const { guide, player, travel } = game, { st } = s;
  const where = (q) => `${((q.x - st.x) * st.tx + (q.z - st.z) * st.tz).toFixed(1)}, ${((q.z - st.z) * st.tx - (q.x - st.x) * st.tz).toFixed(1)}, ${(q.y - st.y).toFixed(1)} high`;
  let last = null, least = Infinity, still = 0;
  for (let n = 0; n < 1200; n++) {
    travel.update(BLINK);
    guide.update(BLINK);
    if (done(game)) return null;
    const { target } = guide;
    if (!target) return `no arrow at ${where(player)}: ${guide.text}`;
    const dx = target.x - player.x, dz = target.z - player.z, d = Math.hypot(dx, dz), y = target.y ?? player.y;
    if (target !== last) [last, least, still] = [target, Infinity, 0];
    if (d < least - 0.02) [least, still] = [d, 0];
    else if (++still > 12) return `stuck at ${where(player)}, the arrow shows ${where({ ...target, y })}`;
    if (y < player.y - d - 1) return `the arrow at ${where(player)} shows through the floor to ${where({ ...target, y })}`;
    const go = Math.min(STEP, d), p = solids.push(player.x + (dx / (d || 1)) * go, player.z + (dz / (d || 1)) * go, WIDE, player.y + 0.45, player.y + TALL);
    const floor = solids.floor(p.x, p.z, player.y, 0.55);
    if (floor > player.y + 0.55) continue; // too high for a step
    if (floor < player.y - 0.7) return `falls at ${where(player)}`;
    player.place(p.x, floor, p.z);
  }
  return `no end, at ${where(player)}: ${guide.text}`;
}

for (const st of network.stations) {
  const s = stations.list[st.id];
  if (st.kind === 'under' || s.passage) continue; // these have tests of their own

  test(`${Object.values(st.codes)[0]} ${st.name}: the arrow leads out by every exit, in to the train and over to the other platform`, () => {
    stations.need(s);
    const wrong = [], known = new Set(); // known: the places on stairs somebody has gone on from, all the way
    let ways = 0;
    // From many places on a platform, as the route says, to where done(game) holds
    const away = (platform, legs, how, done) => {
      const edge = s.edges.find((q) => q.platform === platform && q.stops.length), base = floorOf(platform), end = s.L.long - 1.5;
      for (let u = -end; u <= end; u += EVERY) {
        const [x, z] = toWorld(st, u, edge.side < 0 ? edge.p.a(u) + 1.2 : edge.p.b(u) - 1.2);
        if (solids.push(x, z, WIDE, base + 0.45, base + TALL).hit) continue; // something stands there
        world.underground = false;
        const game = play({ x, y: base, z });
        game.travel.update(BLINK);
        game.guide.start(legs);
        let stairs = null;
        const fault = follow(s, game, (g) => {
          if (done(g)) return true;
          if (stairs || Math.abs(g.player.y - base) < 2.5) return false;
          stairs = `${how} ${Math.round(g.player.x * 8)} ${Math.round(g.player.z * 8)}`;
          return known.has(stairs);
        });
        known.add(stairs);
        ways++;
        if (fault) wrong.push(`${how}, ${u.toFixed(0)}: ${fault}`);
      }
    };
    const floorOf = (platform) => (st.stacked ? st.ys[platform] : st.y) + FLOOR;
    // Where trains stop: at the end of some lines not at the second one
    const used = [...s.L.platforms.keys()].filter((p) => s.edges.some((q) => q.platform === p && q.stops.length));
    // At the door of the train, and up on the platform
    const there = (platform) => ({ guide: { target }, player, travel: { at } }) => at?.on && at.platform === platform && Math.abs(player.y - floorOf(platform)) < 0.1 && target && Math.hypot(target.x - player.x, target.z - player.z) < 1;
    for (const platform of used) for (const to of used) if (to !== platform) away(platform, legsOf(s, 0, to, false), `from platform ${platform + 1} to ${to + 1}`, there(to));
    for (const [exit, e] of s.exits.entries()) for (const platform of used) {
      away(platform, legsOf(s, exit, platform, true), `out by ${e.name ?? exit} from platform ${platform + 1}`, ({ guide }) => !guide.leg || guide.leg.part === 'street');
      const [x, z] = [e.sx + Math.cos(e.out) * 4, e.sz + Math.sin(e.out) * 4], game = play({ x, y: terrain.at(x, z), z });
      game.travel.update(BLINK);
      game.guide.start(legsOf(s, exit, platform, false));
      const fault = follow(s, game, there(platform));
      ways++;
      if (fault) wrong.push(`in by ${e.name ?? exit} to platform ${platform + 1}: ${fault}`);
    }
    // Around the stairs nothing stands between one point and the next: the walks above would slip past a post.
    for (const q of s.L.stairs) for (const side of [-1, 1]) {
      const points = stations.climb(s, q, { u: q.u0 - Math.sign(q.u1 - q.u0) * 3, v: q.v + side });
      for (const [i, b] of points.entries()) {
        const a = points[i - 1], y = b.y + 0.5;
        if (a && solids.sweep(a.x, y, a.z, b.x, y, b.z, WIDE) < 1) wrong.push(`around the stairs of platform ${q.platform + 1} at ${q.u1.toFixed(1)}: something stands on the way`);
      }
    }
    s.away = 1000; // nobody has to look for it any more
    assert.ok(ways >= s.exits.length * 4, `${ways} ways`);
    assert.equal(wrong.length, 0, `${wrong.length} of ${ways}, such as ${wrong.slice(0, 3).join(' | ')}`);
  });
}
