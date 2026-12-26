// node odd.mjs v=dist low=KG15 goals=KJ16,KG14 [extra=7] [limit=60]: somebody stands in the middle of a piece of the way and only then asks the guide.
// From every piece, to every goal: does it lead into the right train? Then from every piece: away with the map, is everything as in the street?
import fs from 'node:fs';
import { open, enter, wait } from './chrome.mjs';
import { serve } from './served.mjs';
const opt = Object.fromEntries(process.argv.slice(2).map((m) => [m.slice(0, m.indexOf('=')), m.slice(m.indexOf('=') + 1)]));
const server = await serve(opt.v), page = await open({ w: 800, h: 450, dpr: 1, url: `http://127.0.0.1:${server.address().port}/?3d`, saved: { 'klang-valley-3d': JSON.stringify({ level: opt.level ?? 'lowest' }) } });
let bad = 0, good = 0;
try {
  await enter(page);
  await page.run(fs.readFileSync('walker.js', 'utf8'));
  await page.run(`game.time = 720; W.extra = ${opt.extra ?? 7}; W.every = 1e9; W.last = 1; const P = window.P = [...game.stations.passages.values()].find((p) => Object.values(p.stations[0].codes).includes('${opt.low}')); window.L = P.stations.map((st) => game.stations.list[st.id]);
    window.stand = async (id, share) => { W.on = false; game.input.held.delete('up'); game.guide.stop?.(); game.travel.ride && game.travel.leave?.(); for (const s of L) game.stations.need(s);
      const l = P.plan.legs.find((q) => q.id === id), u = l.long * share, f = l.frame, y = l.stairs ? l.y + (l.y2 - l.y) * share : l.y, x = f.x + f.tx * u, z = f.z + f.tz * u;
      game.travel.room = l.deep ? L[0] : null; game.world.underground = !!l.deep; game.travel.inside = l.deep ? 1 : 0; game.player.place(x, y + 0.05, z, 0); await new Promise((r) => setTimeout(r, 250)); return W.where(); };`);
  const legs = await page.run('return P.plan.legs.map((l) => l.id)');
  for (const id of legs) for (const goal of opt.goals.split(',')) {
    const at = await page.run(`game.dark.classList.remove('on'); return stand('${id}', 0.5)`);
    const from = await page.run(`const by = (c) => game.stations.list.find((s) => Object.values(s.st.codes).includes(c)), from = game.guide.from(), [route] = game.planner.routes(from, { station: by('${goal}').id });
      Object.assign(W, { parts: [], darks: [], menus: [], said: [], hints: [], bad: [], rides: [], ended: null, metres: 0, hold: null, lastY: game.player.y, still: 0, aside: null, spot: null });
      game.guide.start(route); W.on = true; return { legs: route.legs.map((l) => l.kind + (l.line !== undefined ? ' ' + game.network.lines[l.line].id : '')) };`);
    const until = Date.now() + (opt.limit ?? 60) * 1000; let s;
    do { await wait(60); s = await page.run(`if (W.hold) W.hold = null; return { ended: W.ended, bad: W.bad.slice(0, 3), rides: W.rides, parts: W.parts, said: W.said, darks: W.darks, where: W.where() };`); } while (!s.ended && Date.now() < until);
    const ok = s.ended === 'on the last train' && !s.bad.length && at === id;
    ok ? good++ : bad++;
    const want = from.legs.find((l) => l.startsWith('ride'))?.slice(5), got = s.where.replace('ride ', '');
    console.log(`${ok && want === got ? 'ok ' : 'BAD'} ${id} (${at}) to ${goal}: route ${from.legs.join(', ')} | ${s.ended ?? 'not there'} at ${s.where}${s.rides[0] ? ` to ${s.rides[0].to}` : ''}${s.bad.length ? ' | ' + s.bad.join('; ') : ''}${ok ? '' : ' | ' + s.parts.join(' > ') + ' | ' + s.said.slice(-3).join(' / ')} ${s.darks.length ? '| dark in ' + s.darks.join(', ') : ''}`);
    await page.run(`W.on = false; game.input.held.delete('up'); if (game.travel.ride) { await game.places.go({ x: 60, z: 210, name: 'Park' }); }`);
  }
  for (const id of legs) {
    await page.run(`return stand('${id}', 0.5)`);
    const s = await page.run(`await game.places.go({ station: 'KJ10' }); await new Promise((r) => setTimeout(r, 700)); const { x, y, z } = game.player; return { part: game.travel.foot.part?.id ?? null, room: game.travel.room?.name ?? null, under: game.world.underground, high: +(y - game.terrain.at(x, z)).toFixed(2), surface: game.world.surface.visible, deep: game.world.showDeep, dark: game.dark.classList.contains('on'), busy: !!game.busy, inside: +game.travel.inside.toFixed(2) };`);
    const ok = !s.part && !s.room && !s.under && Math.abs(s.high) < 0.4 && s.surface && !s.dark && !s.busy && s.inside < 0.05; ok ? good++ : bad++;
    if (!ok) console.log('BAD away from', id, JSON.stringify(s));
  }
  console.log(`${good} good, ${bad} bad`, page.log.length ? page.log.slice(0, 5) : 'console clean');
} finally { await page.close(); server.close(); }
