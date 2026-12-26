// node cross.mjs a=before b=dist [level=lowest] [night] [out=folder]: the same places in two versions of the game. How many dots differ, and where?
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
    await Promise.all(pages.map((p) => p.run(`game.still = false; ${PLACES[place]} game.time = ${minute}; game.cover = 0.4; await new Promise((r) => setTimeout(r, ${opt.wait ?? 5000})); game.still = true;`)));
    let clock = +(opt.clock ?? 0) || undefined; const said = [];
    for (const turn of [0, 2.1, 4.2]) {
      const seen = [];
      for (const p of pages) seen.push(await p.run(`if (!window.eye0 || ${turn} === 0) window.eye0 = game.follow.yaw;
        game.follow.yaw = window.eye0 + ${turn}; game.time = ${minute}; game.clock = 500; game.cover = 0.4;
        for (let i = 0; i < 240; i++) { game.update(1 / 60); game.time = ${minute}; }
        return [...game.camera.position.toArray(), ...game.camera.quaternion.toArray()];`));
      const eye = JSON.stringify(seen[0]); clock ??= await pages[0].run('return game.network.clock');
      const shots = await Promise.all(pages.map((p) => p.run(`if (!window.eye0 || ${turn} === 0) window.eye0 = game.follow.yaw;
        game.network.clock = ${clock}; game.follow.yaw = window.eye0 + ${turn}; game.time = ${minute}; game.clock = 500; game.cover = 0.4; game.sky.clouds.piece = -1; game.sky.clouds.fading = undefined; game.sky.clouds.fresh = false;
        for (let i = 0; i < 90; i++) { game.update(1 / 60); game.time = ${minute}; game.gone = 1 / 60; if (i > 60) game.render(); }
        { const e = ${eye}; game.camera.position.fromArray(e); game.camera.quaternion.fromArray(e, 3); game.camera.updateMatrixWorld(); }
        game.clock = 500; game.time = ${minute}; game.gone = 0; game.picture.count = 0; game.render();
        const url = game.renderer.domElement.toDataURL('image/png'); return { url, x: game.player.x, z: game.player.z, calls: game.renderer.info.render.calls };`)));
      const [a, b] = await Promise.all(shots.map((s) => pixels(s.url)));
      let n = 0, most = 0, x0 = 1e9, y0 = 1e9, x1 = 0, y1 = 0, far = 0; const c = createCanvas(a.c.width, a.c.height), g = c.getContext('2d'), im = g.createImageData(a.c.width, a.c.height);
      for (let i = 0; i < a.d.length; i += 4) {
        const d = Math.max(Math.abs(a.d[i] - b.d[i]), Math.abs(a.d[i + 1] - b.d[i + 1]), Math.abs(a.d[i + 2] - b.d[i + 2]));
        im.data[i] = im.data[i + 1] = im.data[i + 2] = Math.min(255, d * 8); im.data[i + 3] = 255;
        if (d > 2) { n++; most = Math.max(most, d); if (d > 12) far++; const x = (i / 4) % a.c.width, y = Math.floor(i / 4 / a.c.width); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      }
      said.push(n ? `${(n / a.d.length * 400).toFixed(2)} % (over 12: ${(far / a.d.length * 400).toFixed(2)} %), most ${most}, ${x0}-${x1} x ${y0}-${y1}` : 'the same');
      if (out && n) { g.putImageData(im, 0, 0); const s = createCanvas(a.c.width * 3, a.c.height), h = s.getContext('2d'); h.drawImage(a.c, 0, 0); h.drawImage(b.c, a.c.width, 0); h.drawImage(c, a.c.width * 2, 0); writeFileSync(`${out}/${place}-${turn}.jpg`, s.toBuffer('image/jpeg', 85)); }
    }
    console.log(place.padEnd(10), said.join(' | '));
  }
  pages.forEach((p, i) => p.log.length && console.log(versions[i], p.log.slice(0, 3)));
} finally { await Promise.all(pages.map((p) => p.close())); servers.forEach((s) => s.close()); }
