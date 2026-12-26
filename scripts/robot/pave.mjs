// node pave.mjs v=dist code=AG7 u=-35 v0=13 r=14 : the pavements of the map near a place, in the coordinates of the station
import { open, enter } from './chrome.mjs';
import { serve } from './served.mjs';
const opt = Object.fromEntries(process.argv.slice(2).map((m) => m.split('='))), server = await serve(opt.v);
let page;
try {
  page = await open({ w: 640, h: 400, url: `http://127.0.0.1:${server.address().port}/?3d`, saved: { 'klang-valley-3d': JSON.stringify({ level: 'high' }) } });
  await enter(page);
  console.log(JSON.stringify(await page.run(`const s = game.stations.list.find((q) => Object.values(q.st.codes).includes('${opt.code}')), { st } = s, U = ${opt.u}, V = ${opt.v0}, R = ${opt.r ?? 14};
    const x = st.x + U * st.tx - V * st.tz, z = st.z + U * st.tz + V * st.tx; game.player.place(x, game.terrain.at(x, z), z, 0); await new Promise((r) => setTimeout(r, 6000));
    const out = [];
    for (const t of game.world.tiles.values()) { if (!t.pavements) continue; const a = t.pavements.segs; for (let i = 0; i + 7 < a.length; i += 8) {
      const q = [0, 2, 4, 6].map((k) => { const dx = a[i + k] + t.ox - st.x, dz = a[i + k + 1] + t.oz - st.z; return [+(dx * st.tx + dz * st.tz).toFixed(2), +(dz * st.tx - dx * st.tz).toFixed(2)]; });
      if (q.some(([u, v]) => Math.hypot(u - U, v - V) < R)) out.push(q.map((c) => c.join(',')).join('  ')); } }
    return { keys: [...game.world.tiles.values()].filter((t) => t.pavements).slice(0, 1).map((t) => Object.entries(t.pavements).map(([k, v]) => k + " " + (v.length ?? v))), out };`), null, 1));
} finally { await page?.close(); server.close(); }
