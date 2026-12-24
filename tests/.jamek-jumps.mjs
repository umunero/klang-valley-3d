// Pictures around each jump on the walk at Masjid Jamek: node tests/.jamek-jumps.mjs w0 ampang -0.35
import * as THREE from 'three';
import { Follow } from '../src/life/player.js';
import { AG, KJ, passage, stations, world } from './jamek.js';
import { drawn } from './drawn.js';
import { play } from './walker.js';
drawn(KJ, AG);
const [from, goal, p0] = process.argv.slice(2), pitch = +p0, dt = 1 / 60, { solids } = world;
const way = passage.chain(from, goal), game = play(way[0]), { player, travel } = game, follow = new Follow(new THREE.PerspectiveCamera(60, 16 / 9, 0.12, 100)), eye = follow.camera.position;
let { y } = way[0], yaw = Math.atan2(way[0].x - way[1].x, way[0].z - way[1].z), last = null, was = 0, n = 0, show = 0;
const log = [], uv = (f, x, z) => { const st = passage.stations[f], dx = x - st.x, dz = z - st.z; return `${(dx * st.tx + dz * st.tz).toFixed(2)},${(-dx * st.tz + dz * st.tx).toFixed(2)}`; };
for (let i = 1; i < way.length; i++) {
  const a = way[i - 1], b = way[i], steps = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / (1.7 * dt)), turn = Math.atan2(a.x - b.x, a.z - b.z);
  for (let k = 0; k < steps; k++) {
    const x = a.x + ((b.x - a.x) * k) / steps, z = a.z + ((b.z - a.z) * k) / steps;
    y = solids.floor(x, z, y + 0.35, 0.6);
    yaw += Math.atan2(Math.sin(turn - yaw), Math.cos(turn - yaw)) * (1 - Math.exp(-3 * dt));
    player.place(x, y, z); game.hints.length = 0; travel.update(dt);
    Object.assign(follow, { yaw, pitch });
    const asked = [], over = solids.over.bind(solids), under = solids.under.bind(solids), sweep = solids.sweep.bind(solids), between = solids.between.bind(solids);
    solids.over = (...q) => { const r = over(...q); asked.push(`over ${(r - y).toFixed(2)}`); return r; };
    solids.under = (...q) => { const r = under(...q); asked.push(`under ${(r - y).toFixed(2)}`); return r; };
    solids.sweep = (...q) => { const r = sweep(...q); asked.push(`sweep ${r.toFixed(2)}`); return r; };
    solids.between = (...q) => { const r = between(...q); asked.push(`betw ${r.toFixed(2)}`); return r; };
    const place = passage.place.bind(passage); passage.place = (...q) => { const r = place(...q); asked.push(`place ${uv(1, q[0], q[1])} ceil ${(r.ceiling - y).toFixed(2)} rail ${r.rail}`); return r; };
    follow.update(dt, x, y, z, { solids, ...game.view });
    Object.assign(solids, { over, under, sweep, between }); passage.place = place;
    const c = Math.cos(yaw), q = Math.sin(yaw), at = [(eye.x - x) * c - (eye.z - z) * q, eye.y - y, (eye.x - x) * q + (eye.z - z) * c], free = follow.now > follow.want - 0.05, d = last ? Math.hypot(...at.map((v, j) => v - last[j])) : 0, f = travel.foot.part?.f ?? 1;
    const line = `${travel.foot.part?.id} [${f}] at ${uv(f, x, z)} y ${y.toFixed(2)} eye ${uv(f, eye.x, eye.z)} up ${at[1].toFixed(2)} right ${at[0].toFixed(2)} back ${at[2].toFixed(2)} now ${follow.now.toFixed(2)}/${follow.want.toFixed(2)} room ${follow.room.toFixed(2)} lean ${follow.lean.toFixed(2)} side ${follow.side.toFixed(2)} d ${d.toFixed(2)}\n     ${asked.join(' | ')}`;
    log.push(line);
    if (++n > 60 && d > (free && was ? 0.15 : 1)) { console.log(`--- jump ${from} ${goal} ${pitch}`); console.log(log.slice(-4).join('\n')); show = 2; } else if (show-- > 0) console.log(line);
    last = at; was = free;
  }
}
