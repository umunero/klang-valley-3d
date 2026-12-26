// node crossover.mjs v=dist trips=AG14:1:AG18:20,AG14:0:AG18:-20 out=x.jpg : starts on the platform of direction d at u, follows the arrow to the right platform, says how far it got
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { open, enter, wait } from './chrome.mjs';
import { serve } from './served.mjs';
const { createCanvas, loadImage } = createRequire(import.meta.url)('@napi-rs/canvas');
const opt = Object.fromEntries(process.argv.slice(2).map((m) => [m.slice(0, m.indexOf('=')), m.slice(m.indexOf('=') + 1)]));
const server = await serve(opt.v), page = await open({ w: 640, h: 400, url: `http://127.0.0.1:${server.address().port}/?3d`, saved: { 'klang-valley-3d': JSON.stringify({ level: 'low' }) } }), shots = [];
try {
  await enter(page);
  await page.run(readFileSync('walker.js', 'utf8'));
  for (const trip of opt.trips.split(',')) {
    const [from, d, to, at] = trip.split(':');
    await page.run(`W.parts = []; W.darks = []; W.rides = []; W.bad = []; W.ended = null; W.on = false; W.extra = 0; W.every = 1e9; W.last = 9; W.via = null; W.patient = false; game.time = 720;`);
    await page.run(`return W.begin('${from}', ${d}, '${to}', ${at});`);
    const until = Date.now() + 25000; let last = null, still = 0, s;
    for (;;) {
      s = await page.run(`const p = game.player, a = game.travel.at, st = (a?.station !== undefined ? game.stations.list[a.station] : null)?.st; return { u: st ? +((p.x - st.x) * st.tx + (p.z - st.z) * st.tz).toFixed(1) : null, v: st ? +((p.z - st.z) * st.tx - (p.x - st.x) * st.tz).toFixed(1) : null, high: st ? +(p.y - st.y).toFixed(1) : null, x: p.x, z: p.z, y: p.y, at: a && a.platform !== undefined ? 'platform ' + (a.platform + 1) : (a ? 'at' : 'none'), said: game.guide.text, ended: W.ended, legs: game.guide.now?.kind ?? null };`);
      const done = await page.run(`const t = game.guide.target, p = game.player, a = game.travel.at; return !!(t && a?.on && a.platform !== undefined && Math.hypot(t.x - p.x, t.z - p.z) < 1.2 && !/^(Cross|Go)/.test(game.guide.text));`);
      if (done) { break; }
      still = last && Math.hypot(s.x - last.x, s.z - last.z) < 0.03 ? still + 1 : 0; last = s;
      if (s.ended || still > 30 || Date.now() > until) break;
      await wait(100);
    }
    await page.run('W.on = false; game.follow.pitch = -0.1;'); await wait(400);
    const url = await page.run(`game.update(1 / 60); game.draw?.(); return game.renderer.domElement.toDataURL('image/jpeg', 0.9);`);
    shots.push([`${opt.v} ${trip}  ${s.said}`, url]);
    console.log(opt.v.padEnd(4), trip.padEnd(18), (still > 30 ? 'STUCK' : Date.now() > until ? 'LATE' : 'ok') + ' ' + ((25000 - (until - Date.now())) / 1000).toFixed(1) + ' s', s.at, 'at', s.u, s.v, s.high, JSON.stringify(s.said), s.ended ? 'ended ' + JSON.stringify(s.ended).slice(0, 100) : '');
  }
  console.log('console:', page.log.length ? page.log.slice(0, 5) : 'clean');
  const c = createCanvas(640 * Math.min(3, shots.length), 424 * Math.ceil(shots.length / 3)), g = c.getContext('2d'); g.fillStyle = '#111'; g.fillRect(0, 0, c.width, c.height); g.font = '15px sans-serif';
  for (const [i, [label, url]] of shots.entries()) { const x = (i % 3) * 640, y = Math.floor(i / 3) * 424; g.fillStyle = '#fff'; g.fillText(label, x + 6, y + 17); g.drawImage(await loadImage(url), x, y + 24); }
  writeFileSync(opt.out, c.toBuffer('image/jpeg'));
} finally { await page.close(); server.close(); }
