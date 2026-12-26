// node jumpone.mjs <platform> <Pintu> <door> <pictures a second> <speed>: every new target of the arrow on one walk
import path from 'node:path'; import { pathToFileURL } from 'node:url';
const at = (p) => import(pathToFileURL(`${process.cwd()}/${p}`).href);
const { toWorld } = await at('shared/station.js'), station = (await at('src/stations/bukitbintang.js')).default, { FLOORS, PLATFORM } = await at('src/stations/bukitbintang/plan.js'), { Planner } = await at('src/transit/planner.js');
const { built, terrain } = await at('tests/built.js'), { legsOf, play } = await at('tests/walker.js');
const s = built('KG18A', undefined, station), { st, passage, solids } = s, { network } = s.all, planner = new Planner(network), city = { world: s.world, terrain, stations: s.all, network, planner };
const own = ({ x, z }) => { const dx = x - st.x, dz = z - st.z; return [dx * st.tx + dz * st.tz, -dx * st.tz + dz * st.tx]; }, f1 = (n) => n.toFixed(1).padStart(6);
const [, , plat, name, door, rate, speed] = process.argv, platform = +plat, dt = 1 / +rate, exit = s.exits.findIndex((e) => e.name === name);
const [x, z] = toWorld(st, s.edges[platform].doors[+door], PLATFORM.doors - 0.8), from = { x, z, y: st.ys[platform] + FLOORS.lower };
const game = play(from, [], city), { guide, player, travel } = game; s.world.underground = true; travel.room = s; travel.update(dt); guide.start(legsOf(s, exit, platform, true));
let last = null;
for (let n = 0; n < 60 / dt; n++) {
  travel.update(dt); await null; await null; guide.update(dt);
  const { target } = guide; if (!target || !travel.foot.part) break;
  const goal = guide.path?.goal, way = goal && passage.to(goal), point = guide.path?.points?.[0];
  if (target !== last) { last = target; const [u, v] = own(player), [a, b] = own(target); console.log(`${(n * dt).toFixed(1).padStart(5)} s in ${travel.foot.part.id.padEnd(10)} at ${f1(u)}${f1(v)}${f1(player.y - st.ys[0])}  -> ${f1(a)}${f1(b)}${f1(target.y - st.ys[0])}  ${point?.id ?? '-'}  ${point && way ? way.seconds[point.i]?.toFixed(1) : ''} s left  ${guide.text}`); }
  const d = Math.hypot(target.x - player.x, target.z - player.z);
  player.walk(dt, { x: 0, y: d > 0.1 ? +speed : 0 }, Math.atan2(player.x - target.x, player.z - target.z), { solids, limit: game.limit }); travel.after();
}
