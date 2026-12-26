// node same.mjs [version=dist] [level=lowest] [night]: is the picture of the quick way the same as that of the long way?
import { open, enter } from './chrome.mjs';
import { PLACES, serve } from './served.mjs';
const opt = Object.fromEntries(process.argv.slice(2).map((m) => m.split('='))), server = await serve(opt.version ?? 'dist');
const page = await open({ w: 800, h: 600, url: `http://127.0.0.1:${server.address().port}/?3d`, saved: { 'klang-valley-3d': JSON.stringify({ level: opt.level ?? 'lowest' }) } });
try {
  const { level } = await enter(page);
  console.log('level', level, 'night' in opt ? 'by night' : 'by day');
  await page.run(`game.time = ${'night' in opt ? 1290 : 720}; const R = game.renderer; window.quick = { renderBufferDirect: R.renderBufferDirect, render: R.render };
    const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true });
    window.grab = (way) => { Object.assign(game.renderer, { renderBufferDirect: way.renderBufferDirect, render: way.render }); game.gone = 0; game.picture.count = 0; game.render(); game.picture.count = 0; game.render(); const r = game.renderer.domElement; c.width = r.width; c.height = r.height; g.drawImage(r, 0, 0); return g.getImageData(0, 0, c.width, c.height).data; };
    window.off = (a, b) => { let n = 0, most = 0; for (let i = 0; i < a.length; i++) { const d = Math.abs(a[i] - b[i]); if (d) n++; if (d > most) most = d; } return n ? n + ' numbers, at most ' + most : 'the same'; };`);
  for (const [name, go] of Object.entries(PLACES)) {
    await page.run(`game.still = false; ${go} await new Promise((r) => setTimeout(r, 2200)); game.still = true; game.time = ${'night' in opt ? 1290 : 720};`);
    const out = [];
    for (const turn of [0, 2.1, 4.2]) {
      out.push(await page.run(`game.follow.yaw += ${turn ? 2.1 : 0}; for (let i = 0; i < 25; i++) game.update(1 / 60); const long1 = grab(game.longWay), calls = game.renderer.info.render.calls, a = grab(quick), b = grab(quick), long2 = grab(game.longWay); Object.assign(game.renderer, quick);
        let sum = 0; for (let i = 0; i < a.length; i += 997) sum += a[i]; return { quick: off(long1, b), again: off(long1, long2), bright: Math.round(sum / (a.length / 997)) };`));
    }
    console.log(name.padEnd(10), out.map((o) => `${o.quick}${o.again === 'the same' ? '' : ` (long twice: ${o.again})`} [${o.bright}]`).join(' | '));
  }
  console.log(page.log.length ? page.log.slice(0, 4) : 'console clean');
} finally {
  await page.close();
  server.close();
}
