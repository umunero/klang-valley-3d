// The robot comes along the street from every side of a station and follows the guide until it is in the station. node around.mjs AG7 AG18 k/n [metres]
import fs from 'node:fs';
import { open, enter, wait } from './chrome.mjs';
const [code, goal, part = '0/1', far = '150'] = process.argv.slice(2), [k0, n0] = part.split('/').map(Number);
const page = await open({ url: process.env.GAME ?? 'http://localhost:5180/?3d' }), stop = setTimeout(() => { console.log('time is up'); page.close().then(() => process.exit(1)); }, 100000);
fs.mkdirSync('shots/around', { recursive: true });
try {
  await enter(page);
  await page.run(fs.readFileSync('walker.js', 'utf8'));
  await page.run(`W.extra = 3; W.every = 1e9; W.last = 1; W.thumb = false; Object.defineProperty(W, 'hold', { get: () => null, set() {} }); window.S = game.stations.list.find((s) => Object.values(s.st.codes).includes('${code}')); window.G = game.stations.list.find((s) => Object.values(s.st.codes).includes('${goal}'));`);
  for (let k = k0; k < 12; k += n0) {
    const a = (k * Math.PI) / 6, start = await page.run(`const g = game, x = S.st.x + Math.cos(${a}) * ${far}, z = S.st.z + Math.sin(${a}) * ${far};
      Object.assign(W, { on: false, parts: [], darks: [], menus: [], said: [], hints: [], bad: [], metres: 0, since: 0, ended: null, rides: [], holds: 0 });
      g.input.held.clear?.(); g.guide.stop?.(); g.travel.foot.clear(); g.travel.ride = null; g.world.underground = false; g.travel.room = null; g.travel.inside = 0;
      const y = g.world.heightAt?.(x, z) ?? g.guide.ground(x, z).y; g.player.place(x, y, z, 0); W.lastY = y;
      await new Promise((r) => setTimeout(r, 1500));
      const doors = g.planner.exits[S.st.id].map((e) => ({ x: e.x, z: e.z })), found = await g.world.findWay(g.player, doors), p = found?.points;
      let q = { x, z, y }; if (p && p.length > 5) q = { x: p[3], z: p[4], y: p[5] };
      g.player.place(q.x, q.y + 0.05, q.z, 0); W.lastY = q.y;
      await new Promise((r) => setTimeout(r, 300));
      const [route] = g.planner.routes({ x: g.player.x, z: g.player.z, name: 'Here' }, { station: G.st.id });
      g.guide.start(route); W.on = true; return { at: [g.player.x, g.player.z].map(Math.round), legs: route.legs.map((l) => l.kind).join(' ') };`);
    let s, still = 0, last = 0;
    for (const from = Date.now(); Date.now() - from < 22000; ) {
      await wait(300);
      s = await page.run('return { part: game.travel.foot.part?.id ?? null, below: game.world.underground, metres: W.metres, at: [game.player.x, game.player.y, game.player.z].map((n) => +n.toFixed(1)), text: game.guide.text, exit: game.guide.way?.exit, bad: W.bad, busy: game.busy }');
      if ((s.part && s.part !== 'out') || s.below || s.busy) break;
      still = s.metres - last < 0.3 ? still + 1 : 0; last = s.metres;
      if (still > 14) break;
    }
    const fine = (s.part && s.part !== 'out') || s.below || s.busy;
    await page.run('W.on = false; game.input.held.clear?.();');
    if (!fine) await page.shot(`shots/around/${code}-${goal}-${k * 30}.jpg`, 80);
    console.log(`${String(k * 30).padStart(3)} deg from ${start.at} (${start.legs}): ${fine ? 'in ' + (s.part ?? (s.below ? 'below ground' : 'at the door')) : 'STUCK at ' + s.at}, ${Math.round(s.metres)} m, exit ${s.exit}, "${s.text}"${s.bad.length ? ' BAD ' + s.bad.slice(0, 2) : ''}`);
  }
  if (page.log.length) console.log('console:', page.log.splice(0).join(' | '));
} finally { clearTimeout(stop); await page.close(); }
