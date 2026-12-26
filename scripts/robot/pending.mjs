// node pending.mjs versions=before,dist [level=lowest] [slow=6] [place=trx]: what is still being made after a jump to another place, over time.
import { open, enter } from './chrome.mjs';
import { PLACES, serve } from './served.mjs';
const opt = Object.fromEntries(process.argv.slice(2).map((m) => m.split('='))), versions = (opt.versions ?? 'dist').split(','), level = opt.level ?? 'lowest', slow = +(opt.slow ?? 6), place = opt.place ?? 'trx';
const pages = {}, servers = {};
try {
  for (const v of versions) {
    servers[v] = await serve(v);
    pages[v] = await open({ w: 390, h: 844, url: `http://127.0.0.1:${servers[v].address().port}/?3d`, saved: { 'klang-valley-3d': JSON.stringify({ level }) } });
    await enter(pages[v]);
    if (slow > 1) await pages[v].send('Emulation.setCPUThrottlingRate', { rate: slow });
    await pages[v].run(`game.time = 720; const until = performance.now() + 60000; while ((game.world.waiting || game.world.chores.busy) && performance.now() < until) await new Promise((r) => setTimeout(r, 50));
      const { chores } = game.world; window.log = []; let base = 0; window.zero = () => { base = performance.now(); log.length = 0; };
      const add = chores.add.bind(chores); chores.add = (gen, o = {}) => { const e = { n: 0, ms: 0, most: 0, from: performance.now(), rank: o.rank ?? 0, name: gen[Symbol.toStringTag], where: new Error().stack.split('\\n').slice(2, 4).map((l) => l.trim().replace(/\\(.*/, '')).join(' < ') }; log.push(e);
        const next = gen.next.bind(gen); gen.next = () => { const a = performance.now(); const r = next(); const d = performance.now() - a; e.n++; e.ms += d; e.most = Math.max(e.most, d); if (r.done) e.to = performance.now(); return r; }; return add(gen, o); };
      window.base = () => base; game.still = true;`);
  }
  for (let r = 0; r < +(opt.rounds ?? 2); r++) for (const v of versions) {
    await pages[v].send('Page.bringToFront');
    await pages[v].run(`game.still = false; ${PLACES.park} await new Promise((r) => setTimeout(r, 4000)); zero();`);
    const t = await pages[v].run(`${PLACES[place]}
      const from = performance.now(); let quiet = 0, at = 0, waited = 0; const shown = game.shown;
      while (performance.now() - from < 60000) { await new Promise((r) => requestAnimationFrame(r)); if (game.world.waiting) waited = performance.now() - from; if (game.world.waiting || game.world.chores.busy) quiet = 0; else if (!quiet++) at = performance.now(); else if (quiet > 20) break; }
      game.still = true; return { ms: at - from, waited, shown: game.shown - shown, log: log.map((e) => ({ ...e, from: e.from - from, to: (e.to ?? NaN) - from })) };`);
    console.log(`\n== ${v}: ${Math.round(t.ms)} ms, tiles until ${Math.round(t.waited)} ms, ${t.shown} pictures`);
    for (const e of t.log) console.log(`  ${String(Math.round(e.from)).padStart(6)} to ${String(Math.round(e.to)).padStart(6)}  rank ${e.rank}  ${String(e.n).padStart(4)} pieces ${e.ms.toFixed(0).padStart(5)} ms, longest ${e.most.toFixed(0).padStart(3)}  ${e.where.slice(0, 90)}`);
  }
} finally { await Promise.all(Object.values(pages).map((p) => p.close())); Object.values(servers).forEach((s) => s.close()); }
