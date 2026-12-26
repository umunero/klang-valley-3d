// node building.mjs versions=before,dist [level=lowest] [rounds=6]: how long it takes in all to build stations, how many pieces it is, and how long the longest one.
import { open, enter } from './chrome.mjs';
import { serve } from './served.mjs';
const opt = Object.fromEntries(process.argv.slice(2).map((m) => m.split('='))), versions = (opt.versions ?? 'dist').split(','), level = opt.level ?? 'lowest', rounds = +(opt.rounds ?? 6);
const codes = (opt.codes ?? 'KG20,KJ10,MR6,KJ16,AG11,AG9').split(','), pages = {}, servers = {}, all = {};
const mid = (l) => [...l].sort((a, b) => a - b)[l.length >> 1];
try {
  for (const v of versions) {
    servers[v] = await serve(v);
    pages[v] = await open({ w: 390, h: 844, url: `http://127.0.0.1:${servers[v].address().port}/?3d`, saved: { 'klang-valley-3d': JSON.stringify({ level }) } });
    await enter(pages[v]);
    await pages[v].run(`game.time = 720; const until = performance.now() + 30000; while ((game.world.waiting || game.world.chores.busy) && performance.now() < until) await new Promise((r) => setTimeout(r, 50)); game.still = true;`);
  }
  for (let r = 0; r < rounds; r++) for (let k = 0; k < versions.length; k++) {
    const v = versions[(k + r) % versions.length];
    const t = await pages[v].run(`const out = {}, { stations, world: { chores } } = game;
      for (const code of ${JSON.stringify(codes)}) for (const part of ['outer', 'inner']) {
        const s = stations.list.find((q) => Object.values(q.st.codes).includes(code));
        if (s[part]) { chores.cancel(s[part].job); stations.drop(s, part); }
        stations.begin(s, part); const job = s[part].job, a = performance.now(); let n = 0, most = 0;
        while (!job.over) { const b = performance.now(); chores.step(job); n++; most = Math.max(most, performance.now() - b); }
        out[code + ' ' + part] = [performance.now() - a, n, most]; stations.drop(s, part);
      } return out;`);
    for (const [q, l] of Object.entries(t)) ((all[q] ??= {})[v] ??= []).push(l);
  }
  for (const [q, by] of Object.entries(all)) console.log(q.padEnd(12), versions.map((v) => `${v}: ${mid(by[v].map((l) => l[0])).toFixed(1).padStart(6)} ms, ${String(by[v][0][1]).padStart(3)} pieces, longest ${mid(by[v].map((l) => l[2])).toFixed(2)}`).join('    '));
} finally { await Promise.all(Object.values(pages).map((p) => p.close())); Object.values(servers).forEach((s) => s.close()); }
