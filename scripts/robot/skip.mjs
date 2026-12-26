// node skip.mjs v=dist trips=KG14:1:KJ16:Muzium,...: walks on with the guide until "Skip the walk" is offered, presses it, and goes on into the train.
// Then the same place without a guide: where does it lead, and is all as it should be there?
import fs from 'node:fs';
import { open, enter, wait } from './chrome.mjs';
import { serve } from './served.mjs';
const opt = Object.fromEntries(process.argv.slice(2).map((m) => [m.slice(0, m.indexOf('=')), m.slice(m.indexOf('=') + 1)]));
const server = await serve(opt.v), page = await open({ w: 800, h: 450, dpr: 1, url: `http://127.0.0.1:${server.address().port}/?3d`, saved: { 'klang-valley-3d': JSON.stringify({ level: opt.level ?? 'lowest' }) } });
const now = `({ where: W.where(), station: game.travel.station?.name ?? null, y: +game.player.y.toFixed(1), under: game.world.underground, room: game.travel.room?.name ?? null, surface: game.world.surface.visible, deep: game.world.showDeep, dark: game.dark.classList.contains('on'), busy: !!game.busy, text: game.guide.text })`;
try {
  await enter(page);
  await page.run(fs.readFileSync('walker.js', 'utf8'));
  await page.run(`game.time = 720; W.extra = 5; W.every = 1e9; W.last = 1; window.offer = null; const hint = game.hint.bind(game); game.hint = (key, text, fn) => { if (text.startsWith('Skip the walk')) window.offer = { text, where: W.where(), x: game.player.x, y: game.player.y, z: game.player.z, at: performance.now() }; return hint(key, text, fn); };`);
  for (const trip of opt.trips.split(',')) {
    const [from, d, to, via] = trip.split(':');
    await page.run(`Object.assign(W, { parts: [], darks: [], said: [], hints: [], bad: [], rides: [], ended: null, hold: null, via: '${via}' }); window.offer = null; W.last = 9; game.dark.classList.remove('on');`);
    const started = await page.run(`return W.begin('${from}', ${d}, '${to}')`);
    let until = Date.now() + 90000, s;
    do { await wait(40); s = await page.run('if (W.hold) W.hold = null; if (offer) { W.on = false; game.input.held.delete("up"); } return { offer, where: W.where(), ended: W.ended }'); } while (!s.offer && !s.ended && Date.now() < until);
    if (!s.offer) { console.log(`BAD ${trip}: no "Skip the walk" on the way, ends ${s.where}`); continue; }
    const spot = s.offer;
    await page.run('game.input.pressed.add("skip"); await new Promise((r) => setTimeout(r, 1800));');
    const a = await page.run(`return ${now}`);
    await page.run('Object.assign(W, { parts: [], darks: [], said: [], rides: [], last: 1, on: true, still: 0, aside: null, spot: null }); W.lastY = game.player.y;');
    until = Date.now() + 60000;
    do { await wait(60); s = await page.run('if (W.hold) W.hold = null; return { ended: W.ended, where: W.where(), rides: W.rides, bad: W.bad, said: W.said }'); } while (!s.ended && Date.now() < until);
    console.log(`${s.ended === 'on the last train' && !a.dark && !a.busy ? 'ok ' : 'BAD'} ${trip}: "${spot.text}" in ${spot.where} > ${a.where} of ${a.station}, "${a.text}" > ${s.ended ?? 'not there'} at ${s.where}${s.rides[0] ? ' to ' + s.rides[0].to : ''} ${s.bad.join('; ')}`);
    // Without a guide, from the same spot
    await page.run(`W.on = false; game.input.held.delete('up'); if (game.travel.ride) await game.places.go({ x: 60, z: 210, name: 'Park' }); game.guide.stop(); const st = game.stations.list.find((q) => Object.values(q.st.codes).includes('${from}'));`);
    const b = await page.run(`const P = [...game.stations.passages.values()].find((p) => p.stations.some((st) => st.name.includes('${via}'))), lists = P.stations.map((st) => game.stations.list[st.id]); for (const q of lists) game.stations.need(q);
      const deep = ${spot.y} < game.terrain.at(${spot.x}, ${spot.z}) - 3; game.travel.from = null; game.travel.room = deep ? lists[0] : null; game.world.underground = deep; game.travel.inside = deep ? 1 : 0; game.player.place(${spot.x}, ${spot.y}, ${spot.z}, 0); await new Promise((r) => setTimeout(r, 400));
      const before = W.where(), offered = game.hints.filter((h) => h.key === 'skip' || h.text.startsWith('Change to')).map((h) => h.text); if (offered.length) { game.input.pressed.add(game.hints.find((h) => h.key === 'skip') ? 'skip' : 'use'); await new Promise((r) => setTimeout(r, 600)); }
      const asks = document.querySelector('.kv-choose')?.textContent ?? null; const first = document.querySelector('.kv-choose .kv-choices button, .kv-choose button:not([aria-label="Close"])'); if (asks && first) first.click(); await new Promise((r) => setTimeout(r, 1800)); return { before, offered, asks, after: ${now} };`);
    const f = b.after, fine = b.offered.length && !f.dark && !f.busy && (f.under ? f.room && !f.surface : f.surface);
    console.log(`${fine ? 'ok ' : 'BAD'}    without a guide: ${b.before}, offered ${JSON.stringify(b.offered)}${b.asks ? `, asks "${b.asks.slice(0, 90)}"` : ''} > ${f.where} of ${f.station} at ${f.y} m, below ground ${f.under}, room ${f.room}`);
  }
  console.log(page.log.length ? page.log.slice(0, 5) : 'console clean');
} finally { await page.close(); server.close(); }
