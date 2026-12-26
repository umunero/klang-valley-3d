// node eyeshots.mjs v=dist out=x.png spots=file.json [level=high] [night=1] [w=640 h=400 cols=3]: pictures through the eyes of somebody who stands there, below the ground.
// spots: [[label, code, u, v, degrees to the right of +u, up/down in degrees, height of the eyes above the rails, field of view], ...]
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { open, enter } from './chrome.mjs';
import { serve } from './served.mjs';
const { createCanvas, loadImage } = createRequire(import.meta.url)('@napi-rs/canvas');
const opt = Object.fromEntries(process.argv.slice(2).map((m) => m.split('='))), W = +(opt.w ?? 640), H = +(opt.h ?? 400), cols = +(opt.cols ?? 3), minute = 'night' in opt ? 1290 : 720;
const spots = JSON.parse(readFileSync(opt.spots, 'utf8')), server = await serve(opt.v), shots = [];
let page;
try {
  page = await open({ w: W, h: H, url: `http://127.0.0.1:${server.address().port}/?3d`, saved: { 'klang-valley-3d': JSON.stringify({ level: opt.level ?? 'high' }) } });
  await enter(page);
  for (const [i, [label, id, u, v, deg = 0, tilt = 0, high = 22.6, fov = 50]] of spots.entries()) { const pitch = -0.1, up = high - 1.6;
    const seen = await page.run(`game.still = false; game.time = ${minute}; game.cover = 0.3;
      const s = game.stations.list.find((q) => Object.values(q.st.codes).includes('${id}')), { st } = s; game.stations.need(s);
      const tx = st.tx, tz = st.tz, x = st.x + tx * ${u} - tz * ${v}, z = st.z + tz * ${u} + tx * ${v}, part = null, under = st.kind === 'under' && ${up} < 90;
      const y = ${up} < 90 ? st.y + ${up} : game.terrain.at(x, z);
      game.travel.room = under ? s : null; if (under) game.travel.inside = 1; game.world.underground = under;
      game.player.place(x, y + 0.05, z, 0); game.follow.yaw = Math.atan2(-tx, -tz) - ${(deg * Math.PI) / 180}; game.follow.pitch = ${pitch};
      await new Promise((r) => setTimeout(r, ${i ? 1500 : 5000}));
      const t0 = performance.now(); while (performance.now() - t0 < 70000 && (!s.inner?.ready || (s.inner.own && s.inner.own[0].material === game.stations.room))) await new Promise((r) => setTimeout(r, 100));
      const waited = Math.round(performance.now() - t0) + ${i ? 1500 : 5000}, mirror = !!s.inner?.own && s.inner.own[0].material !== game.stations.room; if (${i} === 0) await new Promise((r) => setTimeout(r, 600));
      game.still = true; game.player.visible = false; for (let k = 0; k < 90; k++) { game.follow.yaw = Math.atan2(-tx, -tz) - ${(deg * Math.PI) / 180}; game.follow.pitch = ${pitch}; game.update(1 / 60); game.time = ${minute}; } { const c = game.camera, a = ${(deg * Math.PI) / 180}, e = ${(tilt * Math.PI) / 180}, du = Math.cos(a), dv = Math.sin(a), dx = tx * du - tz * dv, dz = tz * du + tx * dv; c.up.set(0, 1, 0); c.fov = ${fov}; c.updateProjectionMatrix(); c.position.set(x, st.y + ${high}, z); c.lookAt(x + dx * Math.cos(e), st.y + ${high} + Math.sin(e), z + dz * Math.cos(e)); c.updateMatrixWorld(); } game.player.avatar.mesh.visible = false; game.render(); game.renderer.info.autoReset = false; game.renderer.info.reset(); game.render(); game.renderer.info.autoReset = true;
      return { waited, mirror, url: game.renderer.domElement.toDataURL('image/jpeg', 0.92), at: game.travel.foot?.part?.id ?? null, y: game.player.y - y, dx: Math.hypot(game.player.x - x, game.player.z - z), under: game.world.underground, calls: game.renderer.info.render.calls, tri: game.renderer.info.render.triangles };`);
    shots.push([label, seen]);
    console.log(label.padEnd(26), 'in', seen.at, 'moved', seen.dx.toFixed(2), 'y', seen.y.toFixed(2), 'under', seen.under, 'calls', seen.calls, 'triangles', seen.tri, 'mirror', seen.mirror, 'waited', seen.waited);
  }
  if (page.log.length) console.log(page.log.slice(0, 5));
} finally { await page?.close(); server.close(); }
const rows = Math.ceil(shots.length / cols), c = createCanvas(cols * W, rows * (H + 26)), g = c.getContext('2d'); g.fillStyle = '#111'; g.fillRect(0, 0, c.width, c.height); g.font = '17px Arial';
for (const [i, [label, { url }]] of shots.entries()) { const x = (i % cols) * W, y = Math.floor(i / cols) * (H + 26); g.drawImage(await loadImage(Buffer.from(url.split(',')[1], 'base64')), x, y + 26, W, H); g.fillStyle = '#fff'; g.fillText(label, x + 8, y + 19); }
writeFileSync(opt.out, c.toBuffer('image/png'));
