// node cpu.mjs versions=before,dist [level=lowest] [rounds=4] [n=150] [places=park,crossing,monorail,klcc]: how much processor time a step and a picture cost the
// game's own thread. That is no clock: other programs on the computer hardly change it. In turns, the middle of all rounds, in microseconds.
import { open, enter } from './chrome.mjs';
import { PLACES, serve } from './served.mjs';
const opt = Object.fromEntries(process.argv.slice(2).map((m) => m.split('='))), rounds = +(opt.rounds ?? 4), versions = (opt.versions ?? 'dist').split(','), n = +(opt.n ?? 150);
const middle = (l) => { const s = [...l].sort((a, b) => a - b); return (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2; }, pages = {}, servers = {};
const spent = async (page) => (await page.send('Performance.getMetrics')).metrics.find((m) => m.name === 'ThreadTime').value * 1e6;
const loop = (draw) => `game.player.place(...home); game.follow.yaw = turn; game.input.move = () => ({ x: 0, y: 0.6 }); const f = game.follow; let on = 0;
  const { info } = game.renderer; for (let i = 0; i < ${n}; i++) { if (i === ${n} - 1) { info.autoReset = false; info.reset(); } f.yaw += 0.012; if (++on === 40) { on = 0; f.yaw += Math.PI; } game.update(1 / 60); game.input.endFrame(); ${draw ? 'game.gone = 1 / 60; game.render();' : ''} }
  info.autoReset = true; game.input.move = usual; return info.render.calls;`;
try {
  await Promise.all(versions.map(async (v) => {
    servers[v] = await serve(v.split('+')[0]);
    pages[v] = await open({ w: 390, h: 844, dpr: 1, touch: true, url: `http://127.0.0.1:${servers[v].address().port}/?3d`, saved: { 'klang-valley-3d': JSON.stringify({ level: opt.level ?? 'lowest' }) } });
    await enter(pages[v]);
    await pages[v].send('Performance.enable');
    await pages[v].run('game.time = 720; window.usual = game.input.move.bind(game.input); game.still = true;');
    if (v.includes('+long')) await pages[v].run('Object.assign(game.renderer, game.longWay);');
  }));
  for (const place of (opt.places ?? 'park,crossing,monorail,klcc').split(',')) {
    await Promise.all(versions.map((v) => pages[v].run(`game.input.move = usual; game.still = false; ${PLACES[place]} await new Promise((r) => setTimeout(r, 4000)); game.time = 720; game.still = true; window.home = [game.player.x, game.player.y, game.player.z, 0]; window.turn = game.follow.yaw;`)));
    const all = Object.fromEntries(versions.map((v) => [v, { step: [], draw: [] }]));
    for (let r = -1; r < rounds; r++) for (let k = 0; k < versions.length; k++) {
      const v = versions[(k + r + versions.length) % versions.length], page = pages[v], a = await spent(page);
      await page.run(loop(false));
      const b = await spent(page), calls = await page.run(loop(true)), c = await spent(page);
      if (r < 0) continue; // the first round is for the browser to get to know the code
      all[v].step.push((b - a) / n);
      all[v].draw.push((c - b - (b - a)) / n);
      all[v].calls = calls;
    }
    console.log(place.padEnd(9), versions.map((v) => `${v}: step ${middle(all[v].step).toFixed(0)} draw ${middle(all[v].draw).toFixed(0)} (${Math.min(...all[v].draw).toFixed(0)}-${Math.max(...all[v].draw).toFixed(0)}, ${all[v].calls})`).join('  '));
  }
  for (const v of versions) if (pages[v].log.length) console.log(v, pages[v].log.slice(0, 3));
} finally {
  await Promise.all(Object.values(pages).map((p) => p.close()));
  for (const s of Object.values(servers)) s.close();
}
