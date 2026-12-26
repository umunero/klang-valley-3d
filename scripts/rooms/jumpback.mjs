// node jumpback.mjs <platform 0 or 1> [exits]: in the folder of the game. Walks from every door to every Pintu as the guide says, at several picture rates, and lists where the arrow goes back.
import path from 'node:path'; import { pathToFileURL } from 'node:url';
const at = (p) => import(pathToFileURL(`${process.cwd()}/${p}`).href);
const { toWorld } = await at('shared/station.js'), station = (await at('src/stations/bukitbintang.js')).default, { FLOORS, PLATFORM } = await at('src/stations/bukitbintang/plan.js'), { Planner } = await at('src/transit/planner.js');
const { built, terrain } = await at('tests/built.js'), { legsOf, play } = await at('tests/walker.js');
const s = built('KG18A', undefined, station), { st, passage, solids } = s, { network } = s.all, planner = new Planner(network), city = { world: s.world, terrain, stations: s.all, network, planner };
const own = ({ x, z }) => { const dx = x - st.x, dz = z - st.z; return [dx * st.tx + dz * st.tz, -dx * st.tz + dz * st.tx]; };
const platform = +process.argv[2], names = (process.argv[3] ?? 'ACDEF').split(''), found = new Map(); let walks = 0, back = 0;
for (const name of names) {
  const exit = s.exits.findIndex((e) => e.name === name), e = s.exits[exit];
  for (const dt of [1 / 30, 1 / 10, 1 / 5]) for (const speed of [0.5, 1]) for (let door = 0; door < s.edges[platform].doors.length; door += 1) {
    const [x, z] = toWorld(st, s.edges[platform].doors[door], PLATFORM.doors - 0.8), from = { x, z, y: st.ys[platform] + FLOORS.lower };
    const game = play(from, [], city), { guide, player, travel } = game; s.world.underground = true; travel.room = s; travel.update(dt); guide.start(legsOf(s, exit, platform, true)); walks++;
    let least = Infinity, last = null, count = 0;
    for (let n = 0; n < 60 / dt; n++) {
      travel.update(dt); await null; await null; guide.update(dt);
      const p = player, { target } = guide; if (!target || !travel.foot.part || travel.foot.part.id === 'out') break;
      const goal = guide.path?.goal, way = goal && passage.to(goal), point = guide.path?.points?.[0], left = point && point.i !== undefined ? way.seconds[point.i] : null;
      if (left !== null && target !== last) {
        if (left > least + 0.5) { count++; const [u, v] = own(p), [a, b] = own(target), turn = Math.abs(((Math.atan2(target.x - p.x, target.z - p.z) - Math.atan2(last.x - p.x, last.z - p.z)) * 180 / Math.PI + 540) % 360 - 180), key = `${travel.foot.part.id}: back to ${a.toFixed(1)} ${b.toFixed(1)}`, q = found.get(key) ?? found.set(key, { n: 0, turn: 0, first: `door ${door} to ${name}, ${Math.round(1 / dt)} pictures, speed ${speed}, at ${u.toFixed(1)} ${v.toFixed(1)} ${(p.y - st.ys[0]).toFixed(1)}` }).get(key); q.n++; q.turn = Math.max(q.turn, turn); }
        least = Math.min(least, left); last = target;
      }
      const d = Math.hypot(target.x - p.x, target.z - p.z);
      p.walk(dt, { x: 0, y: d > 0.1 ? speed : 0 }, Math.atan2(p.x - target.x, p.z - target.z), { solids, limit: game.limit }); travel.after();
    }
    if (count) back++;
  }
}
console.log(`platform ${2 - platform}, ${names.join('')}: ${walks} walks, ${back} with a jump back`);
for (const [key, { n, first, turn }] of [...found].sort((a, b) => b[1].n - a[1].n).slice(0, 12)) console.log(String(n).padStart(5), key, `| turns by up to ${turn.toFixed(1)} degrees | first:`, first);
