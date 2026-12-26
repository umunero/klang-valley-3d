// node drawprofile.mjs version=dist [level=lowest] [place=crossing] [n=1500] [top=26]: which functions cost the time of a picture (own time, in µs per picture).
import { open, enter } from './chrome.mjs';
import { PLACES, serve } from './served.mjs';
const opt = Object.fromEntries(process.argv.slice(2).map((m) => m.split('='))), n = +(opt.n ?? 1500), v = opt.version ?? 'dist', server = await serve(v);
const page = await open({ w: 390, h: 844, dpr: 1, touch: true, url: `http://127.0.0.1:${server.address().port}/?3d`, saved: { 'klang-valley-3d': JSON.stringify({ level: opt.level ?? 'lowest' }) } });
try {
  await enter(page);
  for (const place of (opt.place ?? 'crossing').split(',')) {
    await page.run(`game.still = false; ${PLACES[place]} await new Promise((r) => setTimeout(r, 4000)); game.time = 720; game.still = true;`);
    const loop = (n) => page.run(`const f = game.follow; for (let i = 0; i < ${n}; i++) { f.yaw += 0.004; f.update?.(0.016); game.gone = 1 / 60; game.camera.updateMatrixWorld(); game.render(); }`);
    await loop(200);
    await page.send('Profiler.enable');
    await page.send('Profiler.setSamplingInterval', { interval: 100 });
    await page.send('Profiler.start');
    await loop(n);
    const { profile } = await page.send('Profiler.stop'), own = new Map(), byId = new Map(profile.nodes.map((q) => [q.id, q])), dt = profile.timeDeltas;
    profile.samples.forEach((id, i) => { const { callFrame: c } = byId.get(id), key = `${c.functionName || '(no name)'} ${c.url.split('/').at(-1).replace(/-.*/, '')}:${c.lineNumber + 1}`; own.set(key, (own.get(key) ?? 0) + dt[i]); });
    const all = [...own].sort((a, b) => b[1] - a[1]), sum = all.reduce((t, [k, x]) => (k.startsWith('(idle)') || k.startsWith('(program)') ? t : t + x), 0);
    console.log(`${v} ${place}: ${(sum / n).toFixed(0)} µs per picture without idle`);
    for (const [k, x] of all.slice(0, +(opt.top ?? 26))) console.log('  ', (x / n).toFixed(1).padStart(7), k);
  }
} finally { await page.close(); server.close(); }
