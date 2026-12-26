// node crosstrains.mjs a=before b=dist [level=lowest] [night] [eyes] [out=folder] [places=..]: as cross.mjs, but with all trains and the body of the player in the same
// place in both versions, at three times. Says how many cars are in the picture. eyes: looking through the eyes of the player.
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { open, enter } from './chrome.mjs';
import { PLACES, serve } from './served.mjs';
const { createCanvas, loadImage } = createRequire(import.meta.url)('@napi-rs/canvas');
const opt = Object.fromEntries(process.argv.slice(2).map((m) => m.split('='))), versions = [opt.a ?? 'dist', opt.b ?? 'dist'], W = 800, H = 600, minute = 'night' in opt ? 1290 : 720;
const pages = [], servers = [], out = opt.out; if (out) mkdirSync(out, { recursive: true });
const pixels = async (url) => { const img = await loadImage(Buffer.from(url.split(',')[1], 'base64')), c = createCanvas(img.width, img.height), g = c.getContext('2d'); g.drawImage(img, 0, 0); return { c, d: g.getImageData(0, 0, img.width, img.height).data }; };
try {
  await Promise.all(versions.map(async (v, i) => {
    servers[i] = await serve(v);
    pages[i] = await open({ w: W, h: H, url: `http://127.0.0.1:${servers[i].address().port}/?3d`, saved: { 'klang-valley-3d': JSON.stringify({ level: opt.level ?? 'lowest' }) } });
    await enter(pages[i]);
  }));
  for (const place of (opt.places ?? Object.keys(PLACES).join()).split(',')) {
    await Promise.all(pages.map((p) => p.run(`game.still = false; ${PLACES[place]} await new Promise((r) => setTimeout(r, 5000)); for (let i = 0, calm = 0; i < 200 && calm < 5; i++) { calm = game.world.pending.size || game.world.ready.length ? 0 : calm + 1; await new Promise((r) => setTimeout(r, 200)); } game.still = true;`)));
    if ('same' in opt) {
      const p = await pages[0].run('const { x, y, z, turn } = game.player; return { x, y, z, turn, yaw: game.follow.yaw };');
      await Promise.all(pages.map((q) => q.run(`game.player.place(${p.x}, ${p.y}, ${p.z}, ${p.turn}); game.follow.yaw = ${p.yaw}; game.follow.reset?.();`)));
    }
    const said = [];
    for (const [turn, clock] of [[0, 30000], [2.1, 30047], [4.2, 30095], [0.6, 30140], [3.4, 30201]]) {
      const shots = await Promise.all(pages.map((p) => p.run(`if (!window.eye0 || ${turn} === 0) window.eye0 = game.follow.yaw;
        game.follow.yaw = window.eye0 + ${turn}; game.time = ${minute}; game.clock = 500; game.cover = 0.4; game.sky.clouds.piece = -1; game.sky.clouds.fading = undefined; game.sky.clouds.fresh = false; game.network.clock = ${clock}; game.player.avatar.reset(); game.follow.first = ${'eyes' in opt};
        for (let i = 0; i < 240; i++) { game.update(1 / 60); game.time = ${minute}; game.gone = 1 / 60; if (i > 210) game.render(); }
        game.clock = 500; game.time = ${minute}; game.gone = 0; game.picture.count = 0; game.render();
        const url = game.renderer.domElement.toDataURL('image/png'); return { url, where: [game.player.x, game.player.y, game.player.z, game.camera.position.x, game.camera.position.y, game.camera.position.z], x: game.player.x, z: game.player.z, calls: game.renderer.info.render.calls, cars: Object.values(game.trains.fleets).flatMap((f) => [...f.end, ...f.mid]).reduce((n, f) => n + (f.meshes[0].visible ? f.meshes[0].geometry.instanceCount : 0), 0) };`)));
      const [a, b] = await Promise.all(shots.map((s) => pixels(s.url)));
      let n = 0, most = 0, x0 = 1e9, y0 = 1e9, x1 = 0, y1 = 0, far = 0; const c = createCanvas(a.c.width, a.c.height), g = c.getContext('2d'), im = g.createImageData(a.c.width, a.c.height);
      for (let i = 0; i < a.d.length; i += 4) {
        const d = Math.max(Math.abs(a.d[i] - b.d[i]), Math.abs(a.d[i + 1] - b.d[i + 1]), Math.abs(a.d[i + 2] - b.d[i + 2]));
        im.data[i] = im.data[i + 1] = im.data[i + 2] = Math.min(255, d * 8); im.data[i + 3] = 255;
        if (d > 2) { n++; most = Math.max(most, d); if (d > 12) far++; const x = (i / 4) % a.c.width, y = Math.floor(i / 4 / a.c.width); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      }
      const off = shots[0].where.map((v, i) => Math.abs(v - shots[1].where[i])), moved = Math.max(...off.slice(0, 3)), eye = Math.max(...off.slice(3)); if (moved || eye) said.push(`[player ${(moved * 1000).toFixed(3)} mm, camera ${(eye * 1000).toFixed(3)} mm apart]`);
      said.push(`${shots[0].cars}/${shots[1].cars} cars: ` + (n ? `${(n / a.d.length * 400).toFixed(2)} % (over 12: ${(far / a.d.length * 400).toFixed(2)} %), most ${most}, ${x0}-${x1} x ${y0}-${y1}` : 'the same'));
      if (out && n) { g.putImageData(im, 0, 0); const s = createCanvas(a.c.width * 3, a.c.height), h = s.getContext('2d'); h.drawImage(a.c, 0, 0); h.drawImage(b.c, a.c.width, 0); h.drawImage(c, a.c.width * 2, 0); writeFileSync(`${out}/${place}-${clock}.jpg`, s.toBuffer('image/jpeg', 85)); }
    }
    console.log(place.padEnd(10), said.join(' | '));
  }
  pages.forEach((p, i) => p.log.length && console.log(versions[i], p.log.slice(0, 3)));
} finally { await Promise.all(pages.map((p) => p.close())); servers.forEach((s) => s.close()); }
