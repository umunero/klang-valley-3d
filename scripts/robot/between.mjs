// node between.mjs [k/n] [CODE]: at every station above the ground, from many places on each platform over to every other platform with the guide. k/n: part k of n.
// AT=<u> takes only one place, TRACE=<step> writes down 60 steps. The test person goes straight to each point of the guide and slides along what is in the way,
// like the player, but takes a quarter of a metre at once: a walk needs a few thousandths of a second. Out to the street and in again: tests/everyway.test.js.

import { FLOOR, toWorld } from '../../shared/station.js';

await import('../../tests/looks.js');
const { network, stations, terrain, world } = await import('../../tests/place.js'), { legsOf, play } = await import('../../tests/walker.js');
const { solids } = world, WIDE = 0.32, TALL = 1.75, STEP = 0.25, EVERY = 8, BLINK = 1 / 30; // metres, metres between two places on a platform, seconds

// Follows the arrow until done(game). Gives what is wrong, or null.
function follow(s, game, done) {
  const { guide, player, travel } = game, { st } = s;
  const where = (q) => `${((q.x - st.x) * st.tx + (q.z - st.z) * st.tz).toFixed(1)}, ${((q.z - st.z) * st.tx - (q.x - st.x) * st.tz).toFixed(1)}, ${(q.y - st.y).toFixed(1)} high`;
  let last = null, least = Infinity, still = 0;
  for (let n = 0; n < 1200; n++) {
    travel.update(BLINK);
    guide.update(BLINK);
    if (process.env.TRACE && n >= +process.env.TRACE && n < +process.env.TRACE + 60) console.log(n, where(player), '->', guide.target ? where({ ...guide.target, y: guide.target.y ?? player.y }) : '-', guide.leg?.kind, guide.leg?.part ?? '', guide.text.slice(0, 40), travel.at ? `on ${travel.at.on} platform ${travel.at.platform}` : 'nowhere');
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


const [k, n] = (process.argv[2] ?? '0/1').split('/').map(Number), only = process.argv[3];
let ways = 0, bad = 0;
for (const [i, st] of network.stations.entries()) {
  const s = stations.list[st.id];
  if (i % n !== k || st.kind === 'under' || s.passage || (only && !Object.values(st.codes).includes(only))) continue;
  stations.need(s);
  for (const from of s.L.platforms.keys()) for (const to of s.L.platforms.keys()) {
    const edge = s.edges.find((q) => q.platform === from && q.stops.length), goal = s.edges.find((q) => q.platform === to && q.stops.length);
    if (from === to || !edge || !goal) continue;
    const base = (st.stacked ? st.ys[from] : st.y) + FLOOR, end = s.L.long - 1.5;
    for (let u = -end; u <= end; u += EVERY) {
      if (process.env.AT && u.toFixed(0) !== process.env.AT) continue;
      const [x, z] = toWorld(st, u, edge.side < 0 ? edge.p.a(u) + 1.2 : edge.p.b(u) - 1.2);
      if (solids.push(x, z, WIDE, base + 0.45, base + TALL).hit) continue;
      world.underground = false;
      const game = play({ x, y: base, z });
      game.travel.update(BLINK);
      game.guide.start(legsOf(s, 0, to, false));
      const fault = follow(s, game, ({ guide, player, travel }) => travel.at?.on && travel.at.platform === to && guide.target && Math.hypot(guide.target.x - player.x, guide.target.z - player.z) < 1);
      ways++;
      if (fault) { bad++; console.log(`${Object.values(st.codes)[0]} ${st.name} from ${from + 1} to ${to + 1}, ${u.toFixed(0)}: ${fault}`); }
    }
  }
  s.away = 1000;
}
console.log(JSON.stringify({ ways, bad }));
