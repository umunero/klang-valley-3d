// node walkshots.mjs v=dist low=KG16 out=sheet.png [level=high] [night] [w=640 h=400 cols=3] spots=file.json
// Pictures along a way on foot. spots: [[label, part, u, v, degrees to the right of +u, up/down in radians, metres above the floor], ...]; part "street" takes x, z of the world.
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
  for (const [i, [label, id, u, v, deg = 0, pitch = -0.05, up = 0]] of spots.entries()) {
    const seen = await page.run(`game.still = false; game.time = ${minute}; game.cover = 0.3;
      const P = [...game.stations.passages.values()].find((p) => Object.values(p.stations[0].codes).includes('${opt.low}')), lists = P.stations.map((st) => game.stations.list[st.id]); lists.forEach((s) => game.stations.need(s));
      let x, y, z, tx = 1, tz = 0, part = null;
      if ('${id}' === 'street') { [x, z] = [${u}, ${v}]; y = game.terrain.at(x, z); game.travel.room = null; game.world.underground = false; }
      else {
        const all = P.parts.filter((p) => p.id === '${id}'); part = all.find((p) => ${u} >= p.u0 - 0.01 && ${u} <= p.u1 + 0.01) ?? all[0]; const f = P.frames[part.f]; ({ tx, tz } = f);
        x = f.x + tx * ${u} - tz * ${v}; z = f.z + tz * ${u} + tx * ${v};
        y = part.y2 === undefined ? part.y : part.y + (part.y2 - part.y) * (((part.along === 'v' ? ${v} : ${u}) - part.foot) / (part.head - part.foot));
        game.travel.room = part.f === 0 || (part.home === 0 && part.deep) ? lists[0] : null; game.world.underground = !!game.travel.room;
      }
      game.player.place(x, y + 0.05, z, 0); game.follow.yaw = Math.atan2(-tx, -tz) - ${(deg * Math.PI) / 180}; game.follow.pitch = ${pitch};
      await new Promise((r) => setTimeout(r, ${i ? 1500 : 5000}));
      game.still = true; for (let k = 0; k < 90; k++) { game.follow.yaw = Math.atan2(-tx, -tz) - ${(deg * Math.PI) / 180}; game.follow.pitch = ${pitch}; game.update(1 / 60); game.time = ${minute}; } game.render(); game.renderer.info.autoReset = false; game.renderer.info.reset(); game.render(); game.renderer.info.autoReset = true;
      return { url: game.renderer.domElement.toDataURL('image/jpeg', 0.92), at: game.travel.foot?.part?.id ?? null, y: game.player.y - y, dx: Math.hypot(game.player.x - x, game.player.z - z), under: game.world.underground, calls: game.renderer.info.render.calls, tri: game.renderer.info.render.triangles };`);
    shots.push([label, seen]);
    console.log(label.padEnd(26), 'in', seen.at, 'moved', seen.dx.toFixed(2), 'y', seen.y.toFixed(2), 'under', seen.under, 'calls', seen.calls, 'triangles', seen.tri);
  }
  if (page.log.length) console.log(page.log.slice(0, 5));
} finally { await page?.close(); server.close(); }
const rows = Math.ceil(shots.length / cols), c = createCanvas(cols * W, rows * (H + 26)), g = c.getContext('2d'); g.fillStyle = '#111'; g.fillRect(0, 0, c.width, c.height); g.font = '17px Arial';
for (const [i, [label, { url }]] of shots.entries()) { const x = (i % cols) * W, y = Math.floor(i / cols) * (H + 26); g.drawImage(await loadImage(Buffer.from(url.split(',')[1], 'base64')), x, y + 26, W, H); g.fillStyle = '#fff'; g.fillText(label, x + 8, y + 19); }
writeFileSync(opt.out, c.toBuffer('image/png'));
