// node pairs.mjs v=dist hub=KJ15,KG15,MR1,KT1 [only=KG15>KT1,...] [limit=100] [shots=name]: at a place where several lines meet, from every platform to every
// other line, with the guide. A menu is answered as somebody would who reads the guide: the line it names. Says how far they walk and how often it goes dark.
import fs from 'node:fs';
import { open, enter, wait } from './chrome.mjs';
import { serve } from './served.mjs';
const opt = Object.fromEntries(process.argv.slice(2).map((m) => [m.slice(0, m.indexOf('=')), m.slice(m.indexOf('=') + 1)]));
const server = await serve(opt.v), page = await open({ w: +(opt.w ?? 800), h: +(opt.h ?? 450), dpr: 1, touch: !!opt.touch, url: `http://127.0.0.1:${server.address().port}/?3d`, saved: { 'klang-valley-3d': JSON.stringify({ level: opt.level ?? 'lowest' }) } });
const codes = opt.hub.split(','), only = opt.only?.split(',');
if (opt.shots) fs.mkdirSync(`shots/${opt.shots}`, { recursive: true });
try {
  await enter(page);
  await page.run(fs.readFileSync('walker.js', 'utf8'));
  await page.run(`game.time = 720; W.extra = ${opt.extra ?? 7}; W.every = 1e9; W.last = 1; W.changes = ${opt.at ? `'${opt.at}'` : true}; window.by = (c) => game.stations.list.find((s) => Object.values(s.st.codes).includes(c)); window.lineOf = (s, c) => s.lines.find((l) => s.st.codes[l.id] === c);
    window.picked = []; const ask = game.ui.choose.bind(game.ui), own = game.choose; const answer = async (title, options) => { const g = game.guide, wait = g.coming?.(), name = wait ? game.network.lines[wait.line].name : ''; const text = g.text ?? '';
      let i = options.findIndex((o) => name && o.text.includes(name.replace(/^(LRT|MRT) /, ''))); if (i < 0) i = options.findIndex((o) => text.includes(o.text)); if (i < 0) i = options.findIndex((o) => o.text.includes(g.towards?.(wait) ?? '-')); picked.push(title + ' > ' + (options[i]?.text ?? 'nothing fits: ' + options.map((o) => o.text).join(', '))); await new Promise((r) => setTimeout(r, 30)); return i; };
    game.choose = answer; game.ui.choose = answer;`);
  for (const a of codes) for (const b of codes) {
    if (a === b || (only && !only.includes(`${a}>${b}`))) continue;
    const from = await page.run(`W.on = false; game.input.held.delete('up'); if (game.travel.ride) await game.places.go({ x: 60, z: 210, name: 'Park' }); game.dark.classList.remove('on'); game.guide.stop?.(); game.network.clock += 0; picked.length = 0;
      const A = by('${a}'), B = by('${b}'), la = lineOf(A, '${a}'), lb = lineOf(B, '${b}'); game.stations.need(A); const d = la.stops[0].find((o) => o.station.id === A.id) ? 0 : 1, q = la.stops[d].find((o) => o.station.id === A.id), p = game.stations.standAt(q, 20);
      game.world.underground = A.kind === 'under'; game.travel.room = A.kind === 'under' ? A : null; game.travel.inside = A.kind === 'under' ? 1 : 0; game.player.place(p.x, p.y, p.z, 0); await new Promise((r) => setTimeout(r, 300));
      const near = lb.stops[0].concat(lb.stops[1]).filter((o) => o.station.id === B.id).map((o) => lb.stops[o.d][o.i + 2] ?? lb.stops[o.d][o.i + 1]).filter(Boolean)[0].station;
      let route = null; for (const typical of [false, true]) route ??= game.planner.routes({ station: A.id, platform: true }, { station: near.id }, { typical, trains: true }).find((r) => r.legs.some((l) => l.kind === 'change' && l.to.station === B.id) && r.legs.find((l) => l.kind === 'ride').line === lb.index);
      if (!route) { const base = game.planner.routes({ station: B.id, platform: true }, { station: near.id })[0]; route = { ...base, legs: [game.planner.changeLeg(A.st, B.st), ...base.legs.slice(base.legs.findIndex((l) => l.kind === 'wait'))] }; route.made = true; }
      Object.assign(W, { parts: [], darks: [], menus: [], said: [], hints: [], bad: [], rides: [], ended: null, metres: 0, hold: null, lastY: game.player.y, still: 0, aside: null, spot: null });
      game.guide.start(route); W.on = true; return { to: near.name, made: !!route.made, legs: route.legs.map((l) => l.kind + (l.line !== undefined ? ' ' + game.network.lines[l.line].id : '')), change: Math.round(route.legs.find((l) => l.kind === 'change')?.metres ?? 0) };`);
    const until = Date.now() + (opt.limit ?? 100) * 1000; let s, n = 0, next = 0;
    do {
      await wait(60);
      s = await page.run('if (W.hold) W.hold = null; return { ended: W.ended, where: W.where(), text: game.guide.text, metres: Math.round(W.metres), parts: W.parts, darks: W.darks, rides: W.rides, bad: W.bad.slice(0, 2), said: W.said, picked, still: W.still, at: [game.player.x, game.player.y, game.player.z].map((q) => +q.toFixed(1)) }');
      if (opt.shots && Date.now() > next) { next = Date.now() + (opt.every ?? 4) * 1000; await page.shot(`shots/${opt.shots}/${a}-${b} ${String(++n).padStart(2, '0')}.jpg`); }
    } while (!s.ended && Date.now() < until);
    if (opt.shots) await page.shot(`shots/${opt.shots}/${a}-${b} 99.jpg`);
    const want = lineName(from.legs), got = s.where.replace('ride ', '');
    console.log(`${s.ended === 'on the last train' && want === got ? 'ok ' : 'BAD'} ${a} > ${b}, ${from.legs.join(', ')}${from.made ? ' (made)' : ''}, change of ${from.change} m | walked ${s.metres} m, dark ${s.darks.length} (${s.darks.join(', ')}) | ${s.ended ?? `not there: "${s.text}" at ${s.at}`}, ${s.where}${s.picked.length ? ' | menu: ' + s.picked.join('; ') : ''}${s.bad.length ? ' | ' + s.bad.join('; ') : ''}`);
    if (opt.more) console.log(`      ${s.parts.join(' > ')}\n      ${s.said.join(' / ')}`);
  }
  console.log(page.log.length ? page.log.slice(0, 5) : 'console clean');
} finally { await page.close(); server.close(); }
function lineName(legs) { return legs.find((l) => l.startsWith('ride'))?.slice(5); }
