// node cost.mjs versions=before,dist [level=lowest] [slow=1] [rounds=5] [places=park,crossing,monorail,klcc]: how long update() and render() take, in turns.
import { open, enter } from './chrome.mjs';
import { PLACES, serve } from './served.mjs';
const opt = Object.fromEntries(process.argv.slice(2).map((m) => m.split('='))), slow = +(opt.slow ?? 1), rounds = +(opt.rounds ?? 5), versions = (opt.versions ?? 'dist').split(',');
const middle = (l) => [...l].sort((a, b) => a - b)[l.length >> 1], pages = {}, servers = {}, n = slow > 1 ? 80 : 200;
try {
  await Promise.all(versions.map(async (v) => {
    servers[v] = await serve(v);
    pages[v] = await open({ w: 390, h: 844, dpr: 2, touch: true, url: `http://127.0.0.1:${servers[v].address().port}/?3d`, saved: { 'klang-valley-3d': JSON.stringify({ level: opt.level ?? 'lowest' }) } });
    await enter(pages[v]);
    await pages[v].run('game.time = 720; window.usual = game.input.move.bind(game.input); game.still = true;');
  }));
  for (const place of (opt.places ?? 'park,crossing,monorail,klcc').split(',')) {
    await Promise.all(versions.map((v) => pages[v].run(`game.input.move = usual; game.still = false; ${PLACES[place]} await new Promise((r) => setTimeout(r, 3000)); game.time = 720; game.still = true;`)));
    const all = Object.fromEntries(versions.map((v) => [v, { u: [], d: [] }]));
    for (let r = 0; r < rounds; r++) for (let k = 0; k < versions.length; k++) {
      const v = versions[(k + r) % versions.length], page = pages[v];
      if (slow > 1) await page.send('Emulation.setCPUThrottlingRate', { rate: slow });
      const q = await page.run(`game.input.move = () => ({ x: 0, y: 0.6 }); const f = game.follow; let u = 0, d = 0, on = 0;
        for (let i = -20; i < ${n}; i++) { f.yaw += 0.012; if (++on === 40) { on = 0; f.yaw += Math.PI; } const a = performance.now(); game.update(1 / 60); game.input.endFrame(); const b = performance.now(); game.gone = 1 / 60; game.render(); if (i >= 0) { u += b - a; d += performance.now() - b; } }
        game.renderer.getContext().finish(); game.input.move = usual; return { u: u / ${n}, d: d / ${n}, calls: game.renderer.info.render.calls };`);
      if (slow > 1) await page.send('Emulation.setCPUThrottlingRate', { rate: 1 });
      all[v].u.push(q.u); all[v].d.push(q.d); all[v].calls = q.calls;
    }
    console.log(place.padEnd(9), versions.map((v) => `${v}: update ${middle(all[v].u).toFixed(2)} draw ${middle(all[v].d).toFixed(2)} ms (${Math.min(...all[v].d).toFixed(2)} to ${Math.max(...all[v].d).toFixed(2)})`).join('   '));
  }
  for (const v of versions) if (pages[v].log.length) console.log(v, pages[v].log.slice(0, 3));
} finally {
  await Promise.all(Object.values(pages).map((p) => p.close()));
  for (const s of Object.values(servers)) s.close();
}
