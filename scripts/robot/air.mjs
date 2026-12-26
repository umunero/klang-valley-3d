// node air.mjs v=dist out=x.png spots=file.json [level=high] [night=1] [w=640 h=400 cols=3]: as spotshots.mjs, but the camera hangs where it is told.
// spots: [[label, code, u, v of the camera, metres above the ground, u, v it looks at, metres above the ground there], ...]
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
  for (const [i, [label, id, u, v, high, u2, v2, low = 0]] of spots.entries()) { const deg = 0, pitch = -0.1, up = 99;
    const seen = await page.run(`game.still = false; game.time = ${minute}; game.cover = 0.3;
      const s = game.stations.list.find((q) => Object.values(q.st.codes).includes('${id}')), { st } = s; game.stations.need(s);
      const tx = st.tx, tz = st.tz, x = st.x + tx * ${u} - tz * ${v}, z = st.z + tz * ${u} + tx * ${v}, part = null, under = st.kind === 'under' && ${up} < 90;
      const y = ${up} < 90 ? st.y + ${up} : game.terrain.at(x, z);
      game.travel.room = under ? s : null; if (under) game.travel.inside = 1; game.world.underground = under;
      game.player.place(x, y + 0.05, z, 0); game.follow.yaw = Math.atan2(-tx, -tz) - ${(deg * Math.PI) / 180}; game.follow.pitch = ${pitch};
      await new Promise((r) => setTimeout(r, ${i ? 1500 : 5000}));
      game.still = true; for (let k = 0; k < 90; k++) { game.follow.yaw = Math.atan2(-tx, -tz) - ${(deg * Math.PI) / 180}; game.follow.pitch = ${pitch}; game.update(1 / 60); game.time = ${minute}; } { const X = st.x + tx * ${u2} - tz * ${v2}, Z = st.z + tz * ${u2} + tx * ${v2}, c = game.camera; c.up.set(0, 1, 0); if (Math.hypot(X - x, Z - z) < 0.5) c.up.set(-tz, 0, tx).negate(); c.position.set(x, game.terrain.at(x, z) + ${high}, z); c.lookAt(X, game.terrain.at(X, Z) + ${low}, Z); c.updateMatrixWorld(); } game.render(); game.renderer.info.autoReset = false; game.renderer.info.reset(); game.render(); game.renderer.info.autoReset = true;
      return { url: game.renderer.domElement.toDataURL('image/jpeg', 0.92), at: game.travel.foot?.part?.id ?? null, y: game.player.y - y, dx: Math.hypot(game.player.x - x, game.player.z - z), under: game.world.underground, calls: game.renderer.info.render.calls, tri: game.renderer.info.render.triangles };`);
    shots.push([label, seen]);
    console.log(label.padEnd(26), 'in', seen.at, 'moved', seen.dx.toFixed(2), 'y', seen.y.toFixed(2), 'under', seen.under, 'calls', seen.calls, 'triangles', seen.tri);
  }
  if (page.log.length) console.log(page.log.slice(0, 5));
} finally { await page?.close(); server.close(); }
const rows = Math.ceil(shots.length / cols), c = createCanvas(cols * W, rows * (H + 26)), g = c.getContext('2d'); g.fillStyle = '#111'; g.fillRect(0, 0, c.width, c.height); g.font = '17px Arial';
for (const [i, [label, { url }]] of shots.entries()) { const x = (i % cols) * W, y = Math.floor(i / cols) * (H + 26); g.drawImage(await loadImage(Buffer.from(url.split(',')[1], 'base64')), x, y + 26, W, H); g.fillStyle = '#fff'; g.fillText(label, x + 8, y + 19); }
writeFileSync(opt.out, c.toBuffer('image/png'));
