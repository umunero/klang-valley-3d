// What stops the camera: node masjidjamek/hit-probe.mjs from goal pitch part u0 u1
import * as THREE from 'three';
const R = new URL('../../../', import.meta.url).href;
const { Follow } = await import(R + 'src/life/player.js');
const { passage, world } = await import(R + 'tests/jamek.js');
const { play } = await import(R + 'tests/walker.js');
const own = (st, x, z) => { const dx = x - st.x, dz = z - st.z; return [dx * st.tx + dz * st.tz, -dx * st.tz + dz * st.tx]; };
const f = (l) => l.map((n) => n.toFixed(2)).join(', ');
const [from, goal, pitch, part, u0, u1] = process.argv.slice(2);
const way = passage.chain(from, goal), game = play(way[0]), { player, travel } = game, follow = new Follow(new THREE.PerspectiveCamera(60, 16 / 9, 0.12, 100)), eye = follow.camera.position;
const st = passage.stations[passage.parts.find((q) => q.id === part)?.f ?? 0], S = world.solids;
let lines = [];
for (const name of ['between', 'sweep', 'over', 'under']) {
  const old = S[name];
  S[name] = function (...a) { const r = old.apply(this, a); if (name === 'between' && r < 1 || name === 'sweep' && r < 1 || (name === 'over' || name === 'under') && Number.isFinite(r)) lines.push(`${name} ${r.toFixed(2)}`); return r; };
}
// The triangle nearest to the end of the line that a check with this gap meets
function which(x0, y0, z0, x1, y1, z1) {
  let best = 1, at = null;
  for (const e of S.extras) for (let i = 0; i < e.floors.length; i += 9) {
    const one = { extras: new Set([{ on: true, x: e.x, z: e.z, r: e.r, walls: [], floors: e.floors.subarray(i, i + 9) }]) };
    const t = Object.getPrototypeOf(S).between.call(one, x0, y0, z0, x1, y1, z1);
    if (t < best) [best, at] = [t, [0, 3, 6].map((k) => f([...own(st, e.floors[i + k], e.floors[i + k + 1]), e.floors[i + k + 2]])).join(' | ')];
  }
  return at;
}
let { y } = way[0], yaw = Math.atan2(way[0].x - way[1].x, way[0].z - way[1].z), n = 0;
for (let i = 1; i < way.length; i++) {
  const a = way[i - 1], b = way[i], steps = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / (1.7 / 60)), turn = Math.atan2(a.x - b.x, a.z - b.z);
  for (let k = 0; k < steps; k++) {
    const x = a.x + ((b.x - a.x) * k) / steps, z = a.z + ((b.z - a.z) * k) / steps;
    y = S.floor(x, z, y + 0.35, 0.6);
    yaw += Math.atan2(Math.sin(turn - yaw), Math.cos(turn - yaw)) * (1 - Math.exp(-3 / 60));
    player.place(x, y, z);
    game.hints.length = 0;
    travel.update(1 / 60);
    lines = [];
    Object.assign(follow, { yaw, pitch: +pitch });
    follow.update(1 / 60, x, y, z, { solids: S, ...game.view });
    const [u, v] = own(st, x, z);
    if (travel.foot.part?.id === part && u > +u0 && u < +u1 && n++ % 6 === 0) {
      const w = which(x, y + 1.72, z, ...eye.toArray().map((q, j) => [x, y + 1.72, z][j] + ((q - [x, y + 1.72, z][j]) * 3.4) / Math.max(0.3, follow.now)));
      console.log(`${f([u, v, y])} now ${follow.now.toFixed(2)} lean ${follow.lean.toFixed(2)} room ${follow.room.toFixed(2)} camera ${f([...own(st, eye.x, eye.z), eye.y])} ${lines.join(', ')} ${w ?? ''}`);
    }
  }
}
