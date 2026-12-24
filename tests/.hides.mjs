// What hides the player: node tests/.hides.mjs AG9 0 0 out beside=0.35 pitch=-0.35 aside=0.14
import * as THREE from 'three';
import { readFileSync, writeFileSync } from 'node:fs';
import { Follow } from '../src/life/player.js';
import { by, stations, terrain, world } from './jamek.js';
import { play } from './walker.js';
writeFileSync('tests/.drawn2.mjs', readFileSync('tests/drawn.js', 'utf8').replace('return found < 0 ? null : {', 'return found < 0 ? null : { tri: [...C.slice(found * 9, found * 9 + 9)],'));
const { drawn } = await import('./.drawn2.mjs');
const { solids } = world, [code, exit, platform, dir, ...more] = process.argv.slice(2), opt = Object.fromEntries(more.map((m) => m.split('=')).map(([k, v]) => [k, +v]));
const { beside = 0, aside = 0, pitch = -0.12 } = opt, st = by(code), { around, seen } = drawn(st), s = stations.list[st.id], STEP = 0.3;
let way = stations.way(s, +exit, +platform); { const [a, b] = way, l = Math.hypot(b.x - a.x, b.z - a.z), x = a.x + ((a.x - b.x) / l) * 5, z = a.z + ((a.z - b.z) / l) * 5; way = [{ x, y: terrain.at(x, z), z }, ...way]; }
if (dir === 'out') way.reverse();
const uv = (x, y, z) => { const dx = x - st.x, dz = z - st.z; return `(${(dx * st.tx + dz * st.tz).toFixed(2)} ${(-dx * st.tz + dz * st.tx).toFixed(2)} ${(y - st.y).toFixed(2)})`; };
const game = play(way[0]), { player, travel } = game, follow = new Follow(new THREE.PerspectiveCamera(60, 16 / 9, 0.12, 100)), dt = STEP / 1.4;
world.underground = false;
let { y } = way[0], yaw = Math.atan2(way[0].x - way[1].x, way[0].z - way[1].z);
for (let i = 1; i < way.length; i++) {
  const a = way[i - 1], b = way[i], dx = b.x - a.x, dz = b.z - a.z, long = Math.hypot(dx, dz), steps = Math.ceil(long / STEP), turn = Math.atan2(-dx, -dz);
  for (let k = 0; k < steps; k++) {
    const t = k / steps, p = solids.push(a.x + dx * t - (dz / long) * beside, a.z + dz * t + (dx / long) * beside, 0.32, y + 0.45, y + 1.75);
    y = solids.floor(p.x, p.z, y + 0.35, 0.6);
    yaw += Math.atan2(Math.sin(turn - yaw), Math.cos(turn - yaw)) * 0.2;
    player.place(p.x, y, p.z); game.hints.length = 0; travel.update(dt);
    Object.assign(follow, { yaw: yaw + aside, pitch });
    follow.update(dt, p.x, y, p.z, { solids, ...game.view });
    const eye = follow.camera.position; stations.aside(dt, eye, player); around(eye, 5);
    const h = seen(eye.x, eye.y, eye.z, p.x, y + 1.6, p.z), c = seen(eye.x, eye.y, eye.z, p.x, y + 1.2, p.z);
    if (h?.at < 0.95 && c?.at < 0.95) console.log(`leg ${i} at ${uv(p.x, y, p.z)} eye ${uv(eye.x, eye.y, eye.z)} now ${follow.now.toFixed(2)}/${follow.want.toFixed(2)} room ${follow.room.toFixed(2)} part ${s.rooms.part(p.x, y, p.z)?.id} | ${h.what}, there ${[0, 3, 6].map((q) => uv(h.tri[q], h.tri[q + 1], h.tri[q + 2])).join(' ')} at ${h.at.toFixed(2)}`);
  }
}
