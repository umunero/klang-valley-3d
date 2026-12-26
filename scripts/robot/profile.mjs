// node profile.mjs versions=before,dist [places=street,platform] [n=3000] [top=14]: which functions cost the time of a game step, while somebody walks up and
// down and looks round. Take builds with readable names: npx vite build --minify false. No drawing, full speed.
import { open, enter } from './chrome.mjs';
import { serve } from './served.mjs';
const opt = Object.fromEntries(process.argv.slice(2).map((m) => m.split('='))), versions = (opt.versions ?? 'dist').split(','), n = +(opt.n ?? 3000), top = +(opt.top ?? 14);
const at = (code, u, v, y) => `const s = game.stations.list.find((q) => Object.values(q.st.codes).includes('${code}')), T = s.st; const X = T.x + T.tx * ${u} - T.tz * ${v}, Z = T.z + T.tz * ${u} + T.tx * ${v}; `;
const PLACES = {
  park: `game.player.place(60, game.terrain.at(60, 210), 210, 0);`,
  street: `game.player.place(-34, game.terrain.at(-34, 1262), 1262, 0);`,
  platform: `${at('MR6', 6, 2.2)} game.stations.need(s); await new Promise((r) => setTimeout(r, 2500)); game.player.place(X, T.y + 1.1, Z, 0);`,
  hall: `${at('MR6', 6, 0)} game.stations.need(s); await new Promise((r) => setTimeout(r, 2500)); game.player.place(X, T.y - 5.3, Z, 0);`,
};
const names = (opt.places ?? 'street,platform').split(','), servers = {}, pages = {};
try {
  await Promise.all(versions.map(async (v) => {
    servers[v] = await serve(v);
    pages[v] = await open({ w: 390, h: 844, dpr: 2, touch: true, url: `http://127.0.0.1:${servers[v].address().port}/?3d`, saved: { 'klang-valley-3d': JSON.stringify({ level: opt.level ?? 'lowest' }) } });
    await enter(pages[v]);
    await pages[v].run('game.time = 720; window.usual = game.input.move.bind(game.input); game.still = true;');
    await pages[v].send('Profiler.enable');
    await pages[v].send('Profiler.setSamplingInterval', { interval: 100 });
  }));
  for (const place of names) {
    const all = {};
    await Promise.all(versions.map((v) => pages[v].run(`game.input.move = usual; game.still = false; ${PLACES[place]} ${opt.goal ? `await game.guide?.start?.(${opt.goal});` : ''} await new Promise((r) => setTimeout(r, 3500)); game.still = true;`)));
    if (opt.rounds) { // only times, in turns
      const LOOP = (n) => `game.input.move = () => ({ x: 0, y: 1 }); const f = game.follow; let on = 0; const go = (n) => { for (let i = 0; i < n; i++) { f.yaw += 0.01 * Math.sin(i / 60); if (++on === 150) { on = 0; f.yaw += Math.PI; } game.update(1 / 60); game.input.endFrame(); } }; go(300); const a = performance.now(); go(${n}); const all = performance.now() - a; game.input.move = usual; return all / ${n};`;
      const times = Object.fromEntries(versions.map((v) => [v, []]));
      for (let r = 0; r < +opt.rounds; r++) for (let k = 0; k < versions.length; k++) { const v = versions[(k + r) % versions.length]; times[v].push(await pages[v].run(LOOP(n))); }
      const mid = (l) => [...l].sort((a, b) => a - b)[l.length >> 1];
      console.log(place.padEnd(10), versions.map((v) => `${v} ${(mid(times[v]) * 1000).toFixed(0)} us (${Math.round(Math.min(...times[v]) * 1000)} to ${Math.round(Math.max(...times[v]) * 1000)})`).join('   '));
      continue;
    }
    for (const v of versions) {
      const page = pages[v];
      await page.send('Profiler.start');
      const t = await page.run(`game.input.move = () => ({ x: 0, y: 1 }); const f = game.follow; let on = 0; const a = performance.now(); for (let i = 0; i < ${n}; i++) { f.yaw += 0.01 * Math.sin(i / 60); if (++on === 150) { on = 0; f.yaw += Math.PI; } game.update(1 / 60); game.input.endFrame(); } const all = performance.now() - a; game.input.move = usual; return { ms: all / ${n}, x: game.player.x, y: game.player.y, z: game.player.z };`);
      const { profile } = await page.send('Profiler.stop'), byId = new Map(profile.nodes.map((q) => [q.id, q])), own = new Map(), dt = profile.timeDeltas;
      profile.samples.forEach((id, i) => { const q = byId.get(id), k = `${q.callFrame.functionName || '(anonymous)'}:${q.callFrame.lineNumber}`; own.set(k, (own.get(k) ?? 0) + dt[i] / 1000 / n); });
      // Everything below a function, for the direct children of update().
      const parent = new Map(); for (const q of profile.nodes) for (const c of q.children ?? []) parent.set(c, q.id);
      const below = new Map();
      profile.samples.forEach((id, i) => { let q = id, before = null; while (q !== undefined) { const { functionName: f } = byId.get(q).callFrame; if (f === 'update' && before && byId.get(parent.get(q))?.callFrame.functionName !== 'update') { below.set(before, (below.get(before) ?? 0) + dt[i] / 1000 / n); break; } before = `${f || '(anonymous)'}:${byId.get(q).callFrame.lineNumber}`; q = parent.get(q); } });
      all[v] = { t, own, below };
    }
    console.log(`\n== ${place}: ` + versions.map((v) => `${v} ${all[v].t.ms.toFixed(3)} ms at ${all[v].t.x.toFixed(0)},${all[v].t.y.toFixed(1)},${all[v].t.z.toFixed(0)}`).join('   '));
    for (const v of versions) {
      const list = (m, k) => [...m].filter(([q]) => !/^\((program|idle|garbage)/.test(q) || /garbage/.test(q)).sort((a, b) => b[1] - a[1]).slice(0, k).map(([q, t]) => `${q.replace(/:\d+$/, '')} ${(t * 1000).toFixed(0)}`).join(', ');
      console.log(`${v} in microseconds, below update(): ${list(all[v].below, 9)}\n   own: ${list(all[v].own, top)}`);
    }
  }
  for (const v of versions) if (pages[v].log.length) console.log(v, pages[v].log.slice(0, 3));
} finally {
  await Promise.all(Object.values(pages).map((p) => p.close()));
  for (const s of Object.values(servers)) s.close();
}
