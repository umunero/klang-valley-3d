// The robot stands somewhere on the way, plans a trip from "Where I am" and follows the guide. node masjidjamek/where.mjs place:goal place:goal ...
import fs from 'node:fs';
import { open, enter, wait } from '../chrome.mjs';
const page = await open({ url: process.env.GAME ?? 'http://localhost:5180/?3d' });
try {
  await enter(page);
  await page.run(fs.readFileSync('walker.js', 'utf8'));
  await page.run(`W.extra = 3; W.every = 1e9; W.last = 1; W.thumb = false; Object.defineProperty(W, 'hold', { get: () => null, set() {} }); const s = game.stations.list.find((s) => s.st.codes.AG === 'AG7' || s.st.codes.SP === 'SP7'); window.P = game.planner.passages.get(s.st.id); for (const st of P.stations) game.stations.need(game.stations.list[st.id]);`);
  for (const [id, goal] of process.argv.slice(2).map((a) => a.split(':'))) {
    const start = await page.run(`const g = game, p = P.at.get('${id}'), part = P.part(p.x, p.y, p.z);
      Object.assign(W, { parts: [], darks: [], menus: [], said: [], hints: [], bad: [], metres: 0, since: 0, ended: null, rides: [], holds: 0, hold: null });
      g.guide.stop?.(); g.travel.ride = null; g.world.underground = !!part.deep; g.travel.room = part.deep ? g.stations.list[P.stations[0].id] : null; g.travel.inside = part.deep ? 1 : 0; g.player.place(p.x, p.y, p.z, 0); W.lastY = p.y;
      for (let k = 0; k < 100 && !g.travel.foot.part; k++) await new Promise((r) => setTimeout(r, 100)); window.partAtStart = g.travel.foot.part?.id ?? null;
      const to = g.stations.list.find((s) => Object.values(s.st.codes).includes('${goal}')), [route] = g.planner.routes({ ...g.guide.from(), x: g.player.x, z: g.player.z, name: 'Where I am' }, { station: to.id });
      g.guide.start(route); W.on = true; return { to: to.name, legs: route.legs.map((l) => l.kind).join(' ') };`);
    let s;
    for (const from = Date.now(); Date.now() - from < 45000; ) { await wait(250); s = await page.run('return { ended: W.ended, ride: W.rides[0], metres: Math.round(W.metres), parts: W.parts.join(" > "), said: W.said, darks: W.darks, bad: W.bad, text: game.guide.text }'); if (s.ended || s.ride) break; }
    await page.run('W.on = false; game.input.held.clear?.();');
    console.log('part at the start', await page.run('return window.partAtStart'), 'ends at', JSON.stringify(await page.run('return [game.player.x, game.player.y, game.player.z].map((n) => +n.toFixed(1))'))); console.log(`${id} to ${start.to} (${start.legs}): ${s.ride ? 'on the train ' + s.ride.line + ' to ' + s.ride.to : 'NOT ON A TRAIN, ' + (s.ended ?? 'time is up')}, ${s.metres} m\n   ${s.parts}\n   said: ${s.said.join(' | ')}\n   dark: ${s.darks.join(', ')}   bad: ${s.bad.join(' | ')}`);
    if (s.ride) { await page.run(`const t = game.travel; t.ride = null; t.foot.clear();`); }
    if (page.log.length) console.log('   console:', page.log.splice(0).join(' | '));
  }
} finally { await page.close(); }
