// node sway.mjs <in or out> <platform 0 or 1> [Pintu letters]: people who do not walk quite straight, with the guide between the street and the train.
// Lists where the arrow turns back to an earlier part of the way by more than TURN degrees (30), and who does not arrive. Without a browser. SEEDS=2: walks for each way.
import { pathToFileURL } from 'node:url';
const at = (p) => import(pathToFileURL(`${process.cwd()}/${p}`).href);
const { toWorld } = await at('shared/station.js'), station = (await at('src/stations/bukitbintang.js')).default, { FLOORS, PLATFORM } = await at('src/stations/bukitbintang/plan.js'), { Planner } = await at('src/transit/planner.js');
const { built, terrain } = await at('tests/built.js'), { legsOf, play } = await at('tests/walker.js');
const s = built('KG18A', undefined, station), { st, passage, solids } = s, { network } = s.all, city = { world: s.world, terrain, stations: s.all, network, planner: new Planner(network) };
const own = ({ x, z }) => { const dx = x - st.x, dz = z - st.z; return [dx * st.tx + dz * st.tz, -dx * st.tz + dz * st.tx].map((n) => n.toFixed(0)).join(' '); };
const [, , way = 'out', plat = '1', letters = 'ACDEF'] = process.argv, out = way === 'out', platform = +plat, limit = +(process.env.TURN ?? 30), seeds = +(process.env.SEEDS ?? 2), dt = 1 / 15;
const found = new Map(), lost = [];
let walks = 0, aside = 0, swings = 0, time = 0, held = 0;
for (const [exit, e] of s.exits.entries()) if (letters.includes(e.name)) for (const door of out ? [0, 3, 6, 9, 12, 15] : [0]) for (let k = 1; k <= seeds * (out ? 1 : 6); k++) {
  let seed = k * 7919 + door, sway = 0, last = null, left = Infinity;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647, doors = s.edges[platform].doors;
  const [x, z] = out ? toWorld(st, doors[door % doors.length], PLATFORM.doors - 0.8) : [e.sx + Math.cos(e.out) * 4, e.sz + Math.sin(e.out) * 4];
  const game = play({ x, z, y: out ? st.ys[platform] + FLOORS.lower : terrain.at(x, z) }, [], city), { guide, player, travel } = game;
  s.world.underground = out;
  if (out) travel.room = s;
  travel.update(dt);
  guide.start(legsOf(s, exit, platform, out));
  const done = out ? () => Math.hypot(player.x - e.sx, player.z - e.sz) < 3 && Math.abs(player.y - terrain.at(player.x, player.z)) < 0.3 : () => travel.at?.on && travel.at.platform === platform;
  let n = 0;
  for (; n < 200 / dt; n++) {
    travel.update(dt); await null; await null; guide.update(dt);
    if (done()) break;
    const { target, path } = guide, d = Math.hypot(target.x - player.x, target.z - player.z), rest = path?.goal ? path.seconds : null;
    if (target !== last && last && rest !== null && d > 0.5) {
      const turn = Math.abs(((Math.atan2(target.x - player.x, target.z - player.z) - Math.atan2(last.x - player.x, last.z - player.z)) * 180 / Math.PI + 540) % 360 - 180);
      if (turn > limit) swings++;
      if (rest > left + 0.5 && turn > limit) {
        if (!passage.points.includes(target)) { aside++; } else { const key = `${travel.foot.part?.id} ${own(last)} -> ${own(target)}`, q = found.get(key) ?? found.set(key, { n: 0, turn: 0, first: `Pintu ${e.name}, door ${door}, walk ${k}, at ${own(player)}` }).get(key);
        q.n++; q.turn = Math.max(q.turn, turn); }
      }
    }
    if (target !== last) left = rest ?? Infinity;
    last = target;
    sway += (((random() * 2 - 1) * 0.5) / Math.sqrt(dt) - sway * 0.8) * dt;
    const { x: x0, z: z0 } = player;
    player.walk(dt, { x: 0, y: d > 0.1 ? 0.5 : 0 }, Math.atan2(player.x - target.x, player.z - target.z) + (d > 1 ? sway : 0), { solids, limit: game.limit });
    if (d > 0.3 && Math.hypot(player.x - x0, player.z - z0) < 0.02) held++;
    travel.after();
  }
  walks++;
  time += n * dt;
  if (n >= 200 / dt) lost.push(`Pintu ${e.name}, door ${door}, walk ${k}: stands at ${own(player)}: ${guide.text}`);
}
const all = [...found].sort((a, b) => b[1].turn - a[1].turn);
console.log(`${way}, platform ${2 - platform}: ${walks} walks, ${all.reduce((sum, [, q]) => sum + q.n, 0)} turns back by more than ${limit} degrees, ${aside} times around something in the way, ${swings} swings of the arrow in all, ${lost.length} do not arrive, ${(time / walks).toFixed(1)} s a walk, ${((held * dt) / walks).toFixed(1)} s of it stopped by something`);
for (const [key, q] of all.slice(0, +(process.env.TOP ?? 8))) console.log(String(q.n).padStart(4), key, `| up to ${q.turn.toFixed(0)} degrees | first: ${q.first}`);
for (const l of lost.slice(0, 5)) console.log('  lost:', l);
