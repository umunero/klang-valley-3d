// Where the camera jumps at the stations of street.test.js: 6 pictures around each jump. node tests/.jumps-probe.mjs AG7 0 -0.35 in
import * as THREE from 'three';
import { Follow } from '../src/life/player.js';
import { by, stations, terrain, world } from './jamek.js';
import { play } from './walker.js';
const { solids } = world, [code, exit = '0', p0 = '-0.35', dir = 'in'] = process.argv.slice(2), pitch = +p0, st = by(code);
const { drawn } = await import('./drawn.js'); drawn(st);
const s = stations.list[st.id], dt = 1 / 60, soft = 1 - Math.exp(-3 * dt);
let way = stations.way(s, +exit, 0); { const [a, b] = way, l = Math.hypot(b.x - a.x, b.z - a.z), x = a.x + ((a.x - b.x) / l) * 5, z = a.z + ((a.z - b.z) / l) * 5; way = [{ x, y: terrain.at(x, z), z }, ...way]; }
if (dir === 'out') way.reverse();
const game = play(way[0]), { player, travel } = game, follow = new Follow(new THREE.PerspectiveCamera(60, 16 / 9, 0.12, 100));
world.underground = false;
let { y } = way[0], yaw = Math.atan2(way[0].x - way[1].x, way[0].z - way[1].z), last = null, was = false, n = 0, show = 0;
const log = [], uv = (x, z) => { const dx = x - st.x, dz = z - st.z; return `${(dx * st.tx + dz * st.tz).toFixed(2)},${(-dx * st.tz + dz * st.tx).toFixed(2)}`; };
for (let i = 1; i < way.length; i++) {
  const a = way[i - 1], b = way[i], dx = b.x - a.x, dz = b.z - a.z, long = Math.hypot(dx, dz), steps = Math.ceil(long / (1.4 * dt)), turn = Math.atan2(-dx, -dz);
  for (let k = 0; k < steps; k++) {
    const t = k / steps, p = solids.push(a.x + dx * t, a.z + dz * t, 0.32, y + 0.45, y + 1.75);
    y = solids.floor(p.x, p.z, y + 0.35, 0.6);
    yaw += Math.atan2(Math.sin(turn - yaw), Math.cos(turn - yaw)) * soft;
    player.place(p.x, y, p.z); game.hints.length = 0; travel.update(dt);
    Object.assign(follow, { yaw, pitch });
    follow.update(dt, p.x, y, p.z, { solids, ...game.view });
    const eye = follow.camera.position, c = Math.cos(yaw), q = Math.sin(yaw), at = [(eye.x - p.x) * c - (eye.z - p.z) * q, eye.y - y, (eye.x - p.x) * q + (eye.z - p.z) * c], free = follow.now > follow.want - 0.05;
    const d = last ? Math.hypot(...at.map((v, j) => v - last[j])) : 0;
    const line = `leg ${i} at ${uv(p.x, p.z)} y ${(y - st.y).toFixed(2)} eye ${uv(eye.x, eye.z)} up ${at[1].toFixed(2)} right ${at[0].toFixed(2)} back ${at[2].toFixed(2)} now ${follow.now.toFixed(2)}/${follow.want.toFixed(2)} room ${follow.room.toFixed(2)} lean ${follow.lean.toFixed(2)} side ${follow.side.toFixed(2)} part ${game.view?.rooms ? s.rooms.part(p.x, y, p.z)?.id : '-'} d ${d.toFixed(2)}`;
    log.push(line);
    if (++n > 60 && d > (free && was ? 0.15 : 1)) { console.log('--- jump'); console.log(log.slice(-4).join('\n')); show = 3; } else if (show-- > 0) console.log(line);
    [last, was] = [at, free];
  }
}
