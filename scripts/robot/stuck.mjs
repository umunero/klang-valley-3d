// node stuck.mjs v=dist at=x,y,z to=KT1: where the guide wants to go from there, and a picture from above
import { open, enter, wait } from './chrome.mjs';
import { serve } from './served.mjs';
const opt = Object.fromEntries(process.argv.slice(2).map((m) => [m.slice(0, m.indexOf('=')), m.slice(m.indexOf('=') + 1)]));
const server = await serve(opt.v), page = await open({ w: 900, h: 600, dpr: 1, url: `http://127.0.0.1:${server.address().port}/?3d`, saved: { 'klang-valley-3d': JSON.stringify({ level: opt.level ?? 'low' }) } });
try {
  await enter(page);
  console.log(JSON.stringify(await page.run(`const by = (c) => game.stations.list.find((s) => Object.values(s.st.codes).includes(c)), A = by('${opt.from ?? 'KG15'}'), B = by('${opt.to}'); game.time = 720; const [x, y, z] = [${opt.at}];
    await game.places.go({ x, z, name: 'there' }); game.stations.need(A); game.player.place(x, y, z, 0); await new Promise((r) => setTimeout(r, 1500));
    const near = B.lines[0].stops[0].concat(B.lines[0].stops[1]).filter((o) => o.station.id === B.id).map((o) => B.lines[0].stops[o.d][o.i + 1]).filter(Boolean)[0].station;
    const base = game.planner.routes({ station: B.id, platform: true }, { station: near.id })[0]; game.guide.start({ ...base, legs: [game.planner.changeLeg(A.st, B.st), ...base.legs.slice(base.legs.findIndex((l) => l.kind === 'wait'))] });
    await new Promise((r) => setTimeout(r, 6000)); const g = game.guide, w = g.way;
    return { exits: A.exits.map((e) => [e.name, +e.sx.toFixed(1), +e.sz.toFixed(1), +e.out.toFixed(2)]), goalExits: B.exits.map((e) => [e.name, +e.sx.toFixed(1), +e.sz.toFixed(1)]), here: [game.player.x, game.player.y, game.player.z], target: g.target, way: w && { i: w.i, real: w.real, open: w.open, points: w.points.slice(0, 12).map((p) => [+p.x.toFixed(1), +p.y.toFixed(1), +p.z.toFixed(1), p.near]) , n: w.points.length, left: w.left } };`), null, 0));
  await page.shot(`${opt.out ?? 'stuck'}.jpg`);
} finally { await page.close(); server.close(); }
