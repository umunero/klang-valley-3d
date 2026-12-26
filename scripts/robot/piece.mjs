// node piece.mjs v=dist code=KJ14 [level=lowest] [over=2.5] [rounds=3]: which functions fill the long pieces of work while a station is made
import { open, enter } from './chrome.mjs';
import { serve } from './served.mjs';
const opt = Object.fromEntries(process.argv.slice(2).map((m) => m.split('='))), rounds = +(opt.rounds ?? 3), over = +(opt.over ?? 2.5);
const server = await serve(opt.v), page = await open({ w: 390, h: 844, dpr: 1, touch: true, url: `http://127.0.0.1:${server.address().port}/?3d`, saved: { 'klang-valley-3d': JSON.stringify({ level: opt.level ?? 'lowest' }) } });
try {
  await enter(page);
  await page.send('Profiler.enable'); await page.send('Profiler.setSamplingInterval', { interval: 100 });
  await page.run(`game.time = 720; const c = game.world.chores, old = c.step.bind(c); window.pieces = []; c.step = (job) => { const t = performance.now(); old(job); pieces.push([t, performance.now() - t]); };`);
  for (let r = -1; r < rounds; r++) {
    await page.run(`game.travel.room = null; game.world.underground = false; game.player.place(60, game.terrain.at(60, 210), 210, 0); await new Promise((r) => setTimeout(r, 1500)); pieces.length = 0;`);
    await page.send('Profiler.start');
    const seen = await page.run(`const mark = performance.now(); const s = game.stations.list.find((q) => Object.values(q.st.codes).includes('${opt.code}')), e = s.exits[0];
      game.player.place(e.sx, game.terrain.at(e.sx, e.sz) + 0.1, e.sz, 0); await new Promise((r) => setTimeout(r, 3000)); game.stations.need(s); await new Promise((r) => setTimeout(r, 300));
      return { origin: performance.timeOrigin, pieces: pieces.filter((p) => p[1] > ${over}) };`);
    const { profile } = await page.send('Profiler.stop');
    if (r < 0) continue;
    // The clock of the profile and that of the page are the same clock with another beginning: found from the longest piece
    const nodes = new Map(profile.nodes.map((n) => [n.id, n])), up = new Map(); for (const n of profile.nodes) for (const k of n.children ?? []) up.set(k, n.id);
    let t = profile.startTime; const samples = profile.samples.map((id, i) => [t += profile.timeDeltas[i], id]);
    const chain = (id) => { const l = []; for (let k = id; k !== undefined; k = up.get(k)) l.push(nodes.get(k).callFrame.functionName || '(anonymous)'); return l; };
    // Runs of samples below step()
    const runs = []; let run = null;
    for (const [at, id] of samples) { const l = chain(id), k = l.lastIndexOf('c.step') >= 0 ? l.lastIndexOf('c.step') : l.lastIndexOf('step'); const inside = l.includes('old') || k >= 0; if (inside) { run ??= { from: at, funcs: new Map() }; run.to = at; for (const f of new Set(l.slice(0, 14))) run.funcs.set(f, (run.funcs.get(f) ?? 0) + 1); } else if (run) { runs.push(run); run = null; } }
    console.log(`round ${r}: long pieces ${seen.pieces.map((p) => p[1].toFixed(1)).join(', ')}`);
    const top = new Map(); for (const [at, id] of samples) for (const f of new Set(chain(id).slice(0, 20))) top.set(f, (top.get(f) ?? 0) + 1);
    for (const q of runs.sort((a, b) => b.to - b.from - a.to + a.from).slice(0, 2)) console.log(`   run of ${((q.to - q.from) / 1000).toFixed(1)} ms: ${[...q.funcs].sort((a, b) => b[1] - a[1]).slice(0, 16).map(([f, n]) => `${f} ${(n / 10).toFixed(1)}`).join(', ')}`);
  }
} finally { await page.close(); server.close(); }
