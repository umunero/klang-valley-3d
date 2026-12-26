// node streetstuck.mjs v=dist [n=40] [seed=1] [limit=25] [codes=..] [far=250]: out of the exits of stations below the ground to places around them, with the guide.
// Where does somebody who walks straight to the arrow stand still, because a wall lies between?
import fs from 'node:fs';
import { open, enter, wait } from './chrome.mjs';
import { serve } from './served.mjs';
const opt = Object.fromEntries(process.argv.slice(2).map((m) => [m.slice(0, m.indexOf('=')), m.slice(m.indexOf('=') + 1)]));
const server = await serve(opt.v), page = await open({ w: 640, h: 360, dpr: 1, url: `http://127.0.0.1:${server.address().port}/?3d`, saved: { 'klang-valley-3d': JSON.stringify({ level: 'lowest' }) } });
let r = +(opt.seed ?? 1) * 7919; const random = () => (r = (r * 16807) % 2147483647) / 2147483647;
const out = { ok: 0, stuck: [], slow: 0 };
try {
  await enter(page);
  await page.run(fs.readFileSync('walker.js', 'utf8'));
  await page.run('game.time = 720; W.extra = 7; W.every = 1e9; W.last = 1;');
  const list = await page.run('return game.stations.list.filter((s) => s.kind === "under" || s.exits.length).map((s) => ({ id: s.id, code: Object.values(s.st.codes)[0], name: s.name, exits: s.exits.length }))');
  const some = opt.codes ? list.filter((s) => opt.codes.split(',').includes(s.code)) : list;
  const just = opt.just?.split(',').map((q) => q.split(':'));
  for (let n = 0; n < (just?.length ?? opt.n ?? 40); n++) {
    let s = some[Math.floor(random() * some.length)], exit = Math.floor(random() * s.exits), a = random() * Math.PI * 2, d = 80 + random() * (opt.far ?? 250);
    if (just) [s, exit, a, d] = [list.find((q) => q.code === just[n][0]), +just[n][1], +just[n][2], +just[n][3]];
    await page.run(`W.on = false; game.input.held.delete('up'); game.guide.stop?.(); await game.places.go({ station: ${s.id}, exit: ${exit} }); await new Promise((q) => setTimeout(q, 300));`);
    await page.run(`const e = game.stations.list[${s.id}].exits[${exit}], goal = { x: e.sx + Math.cos(${a}) * ${d}, z: e.sz + Math.sin(${a}) * ${d}, name: 'a place' }, from = { x: game.player.x, z: game.player.z, name: 'Here' }; window.goal = goal;
      Object.assign(W, { parts: [], darks: [], menus: [], said: [], hints: [], bad: [], rides: [], ended: null, metres: 0, hold: null, lastY: game.player.y, still: 0, aside: null, spot: null });
      const metres = Math.hypot(goal.x - from.x, goal.z - from.z); game.guide.start({ legs: [{ kind: 'walk', part: 'street', from, to: goal, seconds: metres, metres }], from, to: goal, start: from, end: goal, total: metres }); for (let k = 0; k < 40 && !game.guide.way; k++) await new Promise((q) => setTimeout(q, 100)); W.on = true;`);
    const until = Date.now() + (opt.limit ?? 25) * 1000; let q, last = null, since = Date.now();
    do {
      await wait(150);
      q = await page.run('const { player, guide } = game; return { done: !!guide.done, x: player.x, y: player.y, z: player.z, t: guide.target && [guide.target.x, guide.target.z], left: guide.way?.left ?? null, i: guide.way?.i, n: guide.way?.points.length, real: guide.way?.real, open: guide.way?.open, over: !!guide.way?.over, off: guide.way?.off }');
      if (last && Math.hypot(q.x - last.x, q.z - last.z) > 0.6) { last = q; since = Date.now(); }
      last ??= q;
    } while (!q.done && Date.now() < until && Date.now() - since < 4000);
    if (q.done) out.ok++;
    else if (Date.now() - since >= 4000) { const text = `${s.code} ${s.name}, exit ${exit}, to ${a.toFixed(2)} ${d.toFixed(0)} m: stands at ${[q.x, q.y, q.z].map((k) => k.toFixed(1))}, point ${q.i} of ${q.n} is ${q.t ? Math.hypot(q.t[0] - q.x, q.t[1] - q.z).toFixed(1) : '?'} m away, ${q.left?.toFixed(0)} m left, open ${q.open}, over ${q.over}`; out.stuck.push(text); console.log(text); if (just) { console.log(JSON.stringify(await page.run('const { player, guide, travel } = game, near = (p) => p && [p.x, p.y, p.z].map((k) => +k.toFixed(1)); return { text: guide.text, leg: guide.leg?.part, index: guide.index, target: near(guide.target), path: guide.path && { i: guide.path.i, points: guide.path.points.map(near), goal: guide.path.goal }, way: guide.way && { i: guide.way.i, points: guide.way.points.slice(Math.max(0, guide.way.i - 2), guide.way.i + 3).map(near) }, at: !!travel.at, room: !!travel.room, yaw: game.player.yaw }'))); await page.shot(`shots/street-${opt.v}-${just[n].join("-")}.jpg`); } }
    else out.slow++;
  }
  console.log(`${out.ok} arrive, ${out.stuck.length} stand still, ${out.slow} not there in time`, page.log.length ? page.log.slice(0, 3) : 'console clean');
} finally { await page.close(); server.close(); }
