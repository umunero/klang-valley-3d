// node pieces.mjs v=dist [level=lowest] [rounds=3] codes=KG15,KJ15,...: how long the longest pieces of work take while a station is made, in ms
import { open, enter } from './chrome.mjs';
import { serve } from './served.mjs';
const opt = Object.fromEntries(process.argv.slice(2).map((m) => m.split('='))), rounds = +(opt.rounds ?? 3), middle = (l) => [...l].sort((a, b) => a - b)[opt.least ? 0 : l.length >> 1];
const out = await Promise.all(opt.v.split(',').map(async (v) => {
  const server = await serve(v), page = await open({ w: 390, h: 844, dpr: 1, touch: true, url: `http://127.0.0.1:${server.address().port}/?3d`, saved: { 'klang-valley-3d': JSON.stringify({ level: opt.level ?? 'lowest' }) } }), lines = {};
  try {
    await enter(page);
    await page.run(`game.time = 720; const c = game.world.chores, old = c.step.bind(c); window.pieces = []; c.step = (job) => { const t = performance.now(); old(job); pieces.push([performance.now() - t, job.kind ?? job.rank]); };`);
    for (const code of opt.codes.split(',')) {
      const all = [];
      for (let r = -1; r < rounds; r++) {
        const seen = await page.run(`game.travel.room = null; game.world.underground = false; game.player.place(60, game.terrain.at(60, 210), 210, 0); await new Promise((r) => setTimeout(r, 1500));
          const s = game.stations.list.find((q) => Object.values(q.st.codes).includes('${code}')), e = s.exits[0]; pieces.length = 0;
          game.player.place(e.sx, game.terrain.at(e.sx, e.sz) + 0.1, e.sz, 0); const from = performance.now();
          await new Promise((r) => setTimeout(r, 1500)); game.stations.need(s); while (!(s.inner?.ready && s.outer?.ready) && performance.now() - from < 12000) await new Promise((r) => setTimeout(r, 50));
          const l = pieces.map((p) => p[0]).sort((a, b) => b - a); return { most: l.slice(0, 3), sum: l.reduce((a, b) => a + b, 0), n: l.length, ready: !!(s.inner?.ready && s.outer?.ready) };`);
        if (r >= 0) all.push(seen);
      }
      lines[code] = `${v}: longest ${middle(all.map((q) => q.most[0])).toFixed(1)}, second ${middle(all.map((q) => q.most[1])).toFixed(1)}, third ${middle(all.map((q) => q.most[2])).toFixed(1)}; all ${middle(all.map((q) => q.sum)).toFixed(0)} in ${middle(all.map((q) => q.n))} pieces${all.every((q) => q.ready) ? '' : ' NOT READY'}`;
    }
  } finally { await page.close(); server.close(); }
  return lines;
}));
for (const code of opt.codes.split(',')) console.log(code.padEnd(5), out.map((l) => l[code]).join('   '));
