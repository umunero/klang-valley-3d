// How evenly the camera moves: node masjidjamek/jump-probe.mjs [metres in one picture] [from goal pitch]
import * as THREE from 'three';
const R = new URL('../../../', import.meta.url).href;
const { Follow } = await import(R + 'src/life/player.js');
const { passage, stations, world } = await import(R + 'tests/jamek.js');
const { play } = await import(R + 'tests/walker.js');
const own = (st, x, z) => { const dx = x - st.x, dz = z - st.z; return [dx * st.tx + dz * st.tz, -dx * st.tz + dz * st.tx]; };
const f = (l) => l.map((n) => n.toFixed(2)).join(', ');
const [limit = '0.12', ...only] = process.argv.slice(2), PACE = 1.7, DT = 1 / 60;
const ways = only.length ? [[only[0], only[1]]] : [['w0', 'ampang'], ['e0', 'ampang'], ['w0', 'sentul'], ['e0', 'sentul'], ['aw', 'kelana'], ['ae', 'kelana'], ['bw', 'kelana'], ['be', 'kelana'], ['x0', 'kelana'], ['x1', 'kelana']];
let all = 0, pictures = 0;
for (const [from, goal] of ways) for (const pitch of only[2] ? [+only[2]] : [-0.35, -0.12, 0.05, 0.25]) {
  let way;
  try { way = passage.chain(from, goal); } catch { continue; }
  if (!way) continue;
  const game = play(way[0]), { player, travel } = game, follow = new Follow(new THREE.PerspectiveCamera(60, 16 / 9, 0.12, 100)), eye = follow.camera.position;
  let { y } = way[0], yaw = Math.atan2(way[0].x - way[1].x, way[0].z - way[1].z), last = null, group = null;
  const done = () => { if (group) { all++; console.log(`${from}>${goal} ${pitch} ${group.part}: ${group.n} pictures, most ${group.most.toFixed(2)} m, player ${group.at}, now ${group.now}`); } group = null; };
  for (let i = 1; i < way.length; i++) {
    const a = way[i - 1], b = way[i], steps = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / (PACE * DT)), turn = Math.atan2(a.x - b.x, a.z - b.z);
    for (let k = 0; k < steps; k++) {
      const x = a.x + ((b.x - a.x) * k) / steps, z = a.z + ((b.z - a.z) * k) / steps;
      y = world.solids.floor(x, z, y + 0.35, 0.6);
      yaw += Math.atan2(Math.sin(turn - yaw), Math.cos(turn - yaw)) * (1 - Math.exp(-3 * DT));
      player.place(x, y, z);
      game.hints.length = 0;
      travel.update(DT);
      Object.assign(follow, { yaw, pitch });
      const was = follow.now;
      follow.update(DT, x, y, z, { solids: world.solids, ...game.view });
      pictures++;
      const ox = eye.x - x, oz = eye.z - z, now = [ox * Math.cos(yaw) - oz * Math.sin(yaw), eye.y - y, ox * Math.sin(yaw) + oz * Math.cos(yaw)]; // to the right, up, behind
      if (last && (i > 1 || k > 90)) {
        const d = Math.hypot(...now.map((v, j) => v - last[j]));
        if (d > +limit) {
          const part = travel.foot.part?.id, st = passage.stations[passage.parts.find((q) => q.id === part)?.f ?? 0];
          if (group && pictures - group.when < 20) { group.n++; group.most = Math.max(group.most, d); group.when = pictures; }
          else { done(); group = { part, n: 1, most: d, when: pictures, at: f([...own(st, x, z), y]), now: `${was.toFixed(2)} > ${follow.now.toFixed(2)}, right ${(now[0] - last[0]).toFixed(2)}, up ${(now[1] - last[1]).toFixed(2)}, back ${(now[2] - last[2]).toFixed(2)}, lean ${follow.lean.toFixed(2)}, room ${follow.room.toFixed(2)}` }; }
        }
      }
      last = now;
    }
  }
  done();
}
console.log(`${all} jumps in ${pictures} pictures`);
