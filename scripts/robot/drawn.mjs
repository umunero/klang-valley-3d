// node drawn.mjs v=dist place=sentralP [level=lowest]: every thing that is drawn in one picture there, with its triangles
import { open, enter } from './chrome.mjs';
import { PLACES, serve } from './served.mjs';
const opt = Object.fromEntries(process.argv.slice(2).map((m) => m.split('=')));
await Promise.all(opt.v.split(',').map(async (v) => {
  const server = await serve(v), page = await open({ w: 390, h: 844, dpr: 1, touch: true, url: `http://127.0.0.1:${server.address().port}/?3d`, saved: { 'klang-valley-3d': JSON.stringify({ level: opt.level ?? 'lowest' }) } });
  try {
    await enter(page);
    await page.run(`game.time = 720; ${PLACES[opt.place]} await new Promise((r) => setTimeout(r, 5000));`);
    const seen = await page.run(`const gl = game.renderer.getContext(), names = new Map(), r = game.renderer, usual = r.renderBufferDirect.bind(r); let list = [];
      const way = (o) => { const n = []; for (let p = o; p; p = p.parent) if (p.name) n.push(p.name); return n.join(' < ') || o.type; };
      r.renderBufferDirect = (camera, scene, geometry, material, object, group) => { list.push([way(object), Math.round((geometry.index?.count ?? geometry.attributes.position?.count ?? 0) / 3) * (object.count ?? 1), material.name || material.type]); usual(camera, scene, geometry, material, object, group); };
      game.render(); r.renderBufferDirect = usual; return list;`);
    console.log(`== ${v}: ${seen.length} things, ${seen.reduce((a, s) => a + s[1], 0)} triangles`);
    const sums = new Map(); for (const [n, t] of seen) { const s = sums.get(n) ?? [0, 0]; s[0]++; s[1] += t; sums.set(n, s); }
    for (const [n, [c, t]] of sums) console.log(`   ${v} ${n}: ${c} x, ${t}`);
  } finally { await page.close(); server.close(); }
}));
