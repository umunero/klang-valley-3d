// node masjidjamek/afterjump.mjs v=dist: puts somebody on a platform of Merdeka, then on one of Masjid Jamek with a new trip, and writes down what the guide says.
import fs from 'node:fs';
import { open, enter, wait } from '../chrome.mjs';
import { serve } from '../served.mjs';
const opt = Object.fromEntries(process.argv.slice(2).map((m) => [m.slice(0, m.indexOf('=')), m.slice(m.indexOf('=') + 1)])), server = await serve(opt.v);
const page = await open({ w: 900, h: 600, dpr: 1, url: `http://127.0.0.1:${server.address().port}/?3d`, saved: { 'klang-valley-3d': JSON.stringify({ level: 'low' }) } });
try {
  await enter(page);
  await page.run(fs.readFileSync('walker.js', 'utf8'));
  await page.run(`W.extra = 0; W.every = 1e9; W.last = 9; const st = game.stations.list.find((q) => Object.values(q.st.codes).includes('KG17')); game.stations.need(st);
    const P = game.stations.passages.get(st.id), p = P.parts.find((q) => q.id === '${opt.part ?? 'platform'}').points[0]; game.travel.room = st; game.world.underground = true; game.travel.inside = 1; game.player.place(p.x, p.y, p.z, 0); await new Promise((r) => setTimeout(r, 1500));`);
  console.log('before:', JSON.stringify(await page.run('return { where: W.where(), from: game.travel.from?.name ?? null, at: game.travel.at?.s?.name ?? null }')));
  console.log(JSON.stringify(await page.run(`W.said = []; return W.begin('KJ13', 0, 'KG17')`)));
  for (let n = 0, last = ''; n < 200; n++) {
    const s = await page.run(`W.hold = null; const g = game.guide; return { where: W.where(), at: game.travel.at && { s: game.travel.at.s?.name, on: !!game.travel.at.on, part: game.travel.at.part?.id, under: game.travel.at.under }, room: game.travel.room?.name ?? null, text: g.text, index: g.index, leg: g.leg && [g.leg.kind, g.leg.part ?? '', g.leg.to?.station ?? g.leg.station], legs: g.route?.legs.map((l) => l.kind).join(), goal: g.path?.goal, y: +game.player.y.toFixed(1) }`);
    const k = JSON.stringify(s);
    if (k !== last) console.log(k);
    last = k;
    if (s.where.startsWith('ride') || s.where === 'out') break;
    await wait(60);
  }
  console.log(page.log.length ? page.log.slice(0, 3) : 'console clean');
} finally { await page.close(); server.close(); }
