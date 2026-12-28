// Counts the triangles of one picture before Lot 10 (issue 27): the street and both platforms of the monorail station, from eight directions, main picture and
// shadows of the sun together, and whose they are. See docs/handover/bukitbintang.md 22.
//
//   node scripts/weigh.mjs medium lowest

import { openGame } from './lib/hidden.mjs';

async function begin() {
  const { game } = window, { input, stations, tracks, landmarks, world } = game;
  game.ui.intro.begin();
  game.still = true;
  Object.assign(game.pace, { draw: 0, work: 0 });
  game.pace.change = () => {};
  game.adapt();
  game.time = 11 * 60;
  input.free = true;
  input.move = () => ({ x: 0, y: 0 });
  input.holds = input.hit = () => false;
  const s = stations.list.find((x) => Object.values(x.st.codes).includes('MR6')), { x, z } = s.st;
  for (let i = 0; i < 600 && !(i > 3 && !world.waiting && s.inner?.ready); i++) {
    for (let k = 0; k < 10; k++) {
      for (const part of [world, tracks, stations, landmarks]) part.update(x, z);
      stations.need(s);
      world.chores.run(20);
    }
    await new Promise((r) => setTimeout(r, 0));
  }
  for (let i = 0; i < 40 && !s.own?.dress; i++) await new Promise((r) => setTimeout(r, 50));
  await s.own?.dress;
}

async function count({ place, detail }) {
  const { game } = window, { player, stations, world, travel, follow, renderer: R, camera, terrain } = game;
  const s = stations.list.find((x) => Object.values(x.st.codes).includes('MR6')), { st } = s;
  let x = -60, z = 1270, y = terrain.at(x, z), eye = 1.7;
  if (place !== 'street') { const v = place === 'left' ? -6.16 : 6.08; x = st.x - st.tz * v; z = st.z + st.tx * v; y = st.y + 1.15; eye = 2.75 - 1.15; }
  world.underground = false;
  travel.room = null;
  travel.inside = 0;
  player.place(x, y, z, 0);
  for (let i = 0; i < 200 && !(i > 30 && !world.waiting); i++) {
    follow.first = true;
    game.update(1 / 30);
    world.chores.run(20);
    await new Promise((r) => setTimeout(r, 0));
  }
  const tris = (g, o, grp) => {
    if (g.parts && !grp) { // see src/world/squares.js
      let all = 0;
      for (let i = 0; i < g.parts.n; i++) all += g.parts.at[i * 2 + 1];
      return all / 3;
    }
    const n = g.index ? g.index.count : g.attributes.position.count, r = g.drawRange;
    let a = r.start, b = Math.min(r.start + r.count, n);
    if (grp) { a = Math.max(a, grp.start); b = Math.min(b, grp.start + grp.count); }
    return (Math.max(0, b - a) / 3) * (o.isInstancedMesh ? o.count : 1);
  };
  const owner = new Map();
  for (const t of stations.streets.list) for (const p of ['far', 'near']) (t[p]?.objects ?? []).forEach((o) => owner.set(o, `street ${p}`));
  for (const t of stations.list) for (const p of ['outer', 'inner']) (t[p]?.objects ?? []).forEach((o) => owner.set(o, `station ${p === 'outer' ? 'outer' : 'inner'} ${t.st.name ?? ''} ${Object.values(t.st.codes).join('/')}`));
  const names = new Map(Object.entries(game).filter(([, v]) => v && typeof v === 'object').map(([k, v]) => [v, k]));
  // Whose mesh of the city this is: its shape says it.
  const kind = (o) => {
    const chain = [];
    for (let p = o; p && p !== game.scene; p = p.parent) chain.push(p.name || names.get(p) || p.type);
    const m = Array.isArray(o.material) ? o.material[0] : o.material;
    return `city ${chain.join('<')} ${o.isInstancedMesh ? `instanced x${o.count}` : ''} ${m.name || m.type} ${o.geometry.boundingSphere ? Math.round(o.geometry.boundingSphere.radius) : ''}`;
  };
  const log = new Map(), was = R.renderBufferDirect;
  R.renderBufferDirect = function (cam, scene, g, m, o, grp) { if (log.on) log.set(o, (log.get(o) ?? 0) + tris(g, o, grp)); return was.call(this, cam, scene, g, m, o, grp); };
  R.info.autoReset = false;
  const out = [];
  for (let d = 0; d < 8; d++) {
    const a = (d * Math.PI) / 4;
    camera.position.set(x, y + eye, z);
    camera.lookAt(x + Math.sin(a), y + eye, z + Math.cos(a));
    camera.updateMatrixWorld(true);
    game.gone = 0.3;
    game.render(); // the eyes get used to the light, and the programs are there
    log.clear(); R.info.reset(); log.on = true; game.render(); log.on = false;
    const by = {}, detail = {};
    for (const [o, n] of log) {
      const k = owner.get(o) ?? 'city and the rest'; by[k] = (by[k] ?? 0) + n;
      if (!owner.get(o) && detail) { const c = kind(o).replace(/ x\d+/, ' x').replace(/ \d+$/, ''); detail[c] = (detail[c] ?? 0) + n; }
    }
    out.push({ total: R.info.render.triangles, calls: R.info.render.calls, by, detail });
  }
  R.renderBufferDirect = was;
  return out;
}

for (const level of process.argv.slice(2).length ? process.argv.slice(2) : ['medium', 'lowest']) {
  const page = await openGame({ level, w: 1024, h: 768 });
  try {
    await page.run(begin);
    for (const place of ['street', 'left', 'right']) {
      const out = await page.run(count, { place, detail: !!process.env.DETAIL });
      const max = out.reduce((m, e) => (e.total > m.total ? e : m)), mean = (f) => Math.round(out.reduce((a, e) => a + f(e), 0) / 8);
      const parts = Object.fromEntries([...new Set(out.flatMap((e) => Object.keys(e.by)))].map((k) => [k, mean((e) => e.by[k] ?? 0)]));
      console.log(`${level} ${place}: biggest ${max.total}, mean ${mean((e) => e.total)}, calls ${mean((e) => e.calls)}, eight: ${out.map((e) => e.total).join(' ')}`);
      console.log(`  mean by owner ${JSON.stringify(parts)}`);
      console.log(`  biggest by owner ${JSON.stringify(max.by)}`);
      if (process.env.DETAIL) console.log(Object.entries(max.detail).sort((a, b) => b[1] - a[1]).slice(0, 25).map(([k, n]) => `    ${Math.round(n)} ${k}`).join('\n'));
    }
    if (page.problems.size) console.log([...page.problems].join('\n'));
  } finally {
    await page.close();
  }
}
process.exit(0);
