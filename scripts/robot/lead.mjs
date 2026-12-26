// node lead.mjs name CODE u v out|in exit [goal=CODE] [night] [phone] [small] [every=6] [limit=75] [extra=3] [far=40] [level=..] [trace=1]: the guide leads out of the platform to a shop by that exit, or in from the street.
import fs from 'node:fs';
import { open, enter, wait, emptyFolder } from './chrome.mjs';
import { open as inTheOpen } from './free.mjs';
const [name, code, u, v, way, exit, ...more] = process.argv.slice(2), opt = Object.fromEntries(more.map((m) => (m.includes('=') ? [m.slice(0, m.indexOf('=')), m.slice(m.indexOf('=') + 1)] : [m, true])));
const size = opt.small ? { w: 320, h: 568, dpr: 2, touch: true } : opt.phone ? { w: 390, h: 844, dpr: 2, touch: true } : { w: 1366, h: 768, dpr: 1 };
const dir = emptyFolder(name), page = await open({ ...size, url: opt.url ?? process.env.GAME ?? 'http://localhost:5180/?3d', saved: opt.level ? { 'klang-valley-3d': JSON.stringify({ level: opt.level }) } : {} });
try {
  await enter(page);
  await page.run(fs.readFileSync('walker.js', 'utf8'));
  await page.run(`game.time = ${opt.night ? 21.5 * 60 : 12 * 60}; W.all = true; W.extra = ${opt.extra ?? 3}; W.every = ${opt.every ?? 6}; W.last = 1;`);
  // The other end of the walk: in the open, 40 m from the foot of the stairs. side=1 or -1: beside them, behind: back past them.
  const foot = await page.run(`const s = game.stations.list.find((q) => Object.values(q.st.codes).includes('${code}')), e = s.exits[${exit}]; return { x: e.sx, z: e.sz, out: e.out }`);
  const spot = inTheOpen(foot.x, foot.z, foot.out + (opt.side ? +opt.side * 1.57 : opt.behind ? +(opt.behind === true ? 1 : opt.behind) * 2.6 : 0), +(opt.far ?? 40));
  const said = await page.run(`
    const { list } = game.stations, s = list.find((q) => Object.values(q.st.codes).includes('${code}')), { st } = s;
    const at = (u, v) => [st.x + st.tx * u - st.tz * v, st.z + st.tz * u + st.tx * v];
    game.world.underground = false; game.travel.room = null; game.travel.inside = 0;
    const [x0, z0] = at(0, 0); game.player.place(x0, st.y + 1.05, z0, 0);
    for (let n = 0; n < 200 && !s.inner?.ready; n++) await new Promise((r) => setTimeout(r, 100));
    const e = s.exits[${exit}], side = e.side ?? 1, shop = { x: ${spot.x}, z: ${spot.z}, name: 'a shop' };
    const planned = game.planner.exits[s.id][${exit}], spot = { ...planned, name: st.name, station: s.id, exit: ${exit} }, mid = { x: st.x, z: st.z, name: st.name, station: s.id }, walk = { kind: 'walk', seconds: 60, metres: 60 };
    let route;
    if ('${way}' === 'out') {
      const [x, z] = at(${u}, ${v}); game.player.place(x, st.y + 1.05, z, 0);
      route = { from: mid, to: shop, end: shop, seconds: 200, legs: [{ ...walk, part: 'out', from: mid, to: spot }, { ...walk, part: 'street', from: spot, to: shop }] };
    } else {
      game.player.place(shop.x, game.world.terrain.at(shop.x, shop.z), shop.z, 0);
      const goal = list.find((q) => Object.values(q.st.codes).includes('${opt.goal ?? 'KJ10'}'));
      route = game.planner.routes(shop, { station: goal.id })[0];
    }
    // bridge or stairs: they ask for a way while they stand there, as in the menu.
    // hall=u,v: they stand in the ticket hall there and ask for the way out by that exit, or (in) to a train. HALLAT
    const hallAt = ${opt.hall ? `[${opt.hall}]` : 'null'};
    if (hallAt) {
      const hallY = st.y + s.L.hall.y, [hx, hz] = at(...hallAt);
      game.player.place(hx, hallY, hz, 0);
      for (let n = 0; n < 12; n++) await new Promise((r) => requestAnimationFrame(r));
      if ('${way}' === 'in') route = game.planner.routes(game.guide.from(), { station: list.find((q) => Object.values(q.st.codes).includes('${opt.goal ?? 'KJ10'}')).id })[0];
      window.BEGUN = { at: hallAt, where: JSON.stringify({ ...game.guide.where(), edges: undefined, exit: game.guide.where().exit?.name }) };
    }
    const on = '${opt.bridge ? 'bridge' : opt.stairs ? 'stairs' : ''}';
    if (on) {
      const { start, corner, top, foot } = e.shape, hall = st.y + s.L.hall.y, mid = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      const [u, v] = on === 'bridge' ? mid(start, corner, 0.5) : mid(top, foot, 0.5), [x, z] = at(u, v), low = game.world.terrain.at(...at(...foot));
      game.player.place(x, on === 'bridge' ? hall : (hall + low) / 2 + 0.2, z, 0);
      for (let n = 0; n < 12; n++) await new Promise((r) => requestAnimationFrame(r));
      route = game.planner.routes(game.guide.from(), shop)[0];
      window.BEGUN = { at: [u, v].map((q) => +q.toFixed(1)), up: +(game.player.y - low).toFixed(2), exit: game.guide.where().exit?.name, legs: route?.legs.map((g) => g.kind + ' ' + (g.part ?? '')).join(', ') };
    }
    game.guide.start(route);
    window.SEEN = []; let last = ''; const shown = new Map();
    const uvw = (x, z) => ((x - st.x) * st.tx + (z - st.z) * st.tz).toFixed(1) + ',' + ((z - st.z) * st.tx - (x - st.x) * st.tz).toFixed(1); window.TRACE = []; let lw = null, lt = '';
    const log = () => { requestAnimationFrame(log); { const gu = game.guide, tt = gu.target ? uvw(gu.target.x, gu.target.z) : '-', me = uvw(game.player.x, game.player.z);
      if (gu.way !== lw) { lw = gu.way; if (lw) TRACE.push('WAY at ' + me + ' v' + lw.version + ' open ' + lw.open + ' exit ' + lw.exit + ': ' + lw.points.map((p) => uvw(p.x, p.z) + (p.near === 1 ? '!' : '')).join(' ')); }
      if (tt !== lt) { lt = tt; TRACE.push('to ' + tt + ' from ' + me + ' leg ' + (gu.leg.part ?? gu.leg.kind) + ' i ' + gu.way?.i + ' off ' + gu.way?.off?.toFixed?.(1)); } } const t = game.guide.target; if (!t) return; const n = t.x.toFixed(1) + ',' + t.z.toFixed(1); if (n !== last) { if (shown.has(n)) SEEN.push([W.where(), game.guide.text]); shown.set(n, 1); last = n; } };
    log();
    W.on = true;
    return { begun: window.BEGUN, exit: e.name, u: e.u, legs: route.legs.map((g) => g.kind + ' ' + (g.part ?? '')).join(', ') };`);
  console.log(name, JSON.stringify(said));
  if (size.touch) await page.run('W.thumb = true');
  const until = Date.now() + (opt.limit ?? 75) * 1000, thumb = [Math.round(size.w * 0.22), Math.round(size.h * 0.78)];
  let down = false, n = 0, lastX = 0, lastZ = 0, frame = 0, still = 0;
  while (Date.now() < until) {
    const s = await page.run('return { frame: game.renderer.info.render.frame, hold: W.hold, ended: W.ended, going: W.going, done: game.guide.done || !game.guide.route, leg: game.guide.leg?.kind, on: !!game.travel.at?.on, door: !!game.guide.target && game.guide.away(game.guide.target) < 0.6, x: game.player.x, z: game.player.z }');
    if (size.touch && !!s.going !== down) {
      down = !!s.going;
      if (down) { await page.finger('touchStart', [thumb]); await page.finger('touchMove', [[thumb[0], thumb[1] - 52]]); } else await page.finger('touchEnd', []);
    }
    if (s.hold) { await wait(350); await page.shot(`${dir}/${s.hold}.jpg`); await page.run('W.hold = null'); n++; still = 0; }
    else if (Math.hypot(s.x - lastX, s.z - lastZ) >= 0.02) still = 0;
    else if (s.frame !== frame) still++; // only a new picture counts: without a graphics chip one takes a while
    [lastX, lastZ, frame] = [s.x, s.z, s.frame];
    if (s.ended || s.done || (way === 'in' && s.leg === 'wait' && s.on && s.door)) break; // on: the game counts the escalator to a platform as the platform
    if (still > 160) {
      console.log('stands still', JSON.stringify(await page.run(`
        const s = game.stations.list.find((q) => Object.values(q.st.codes).includes('${code}')), { st } = s, { player: p, guide: g } = game, uv = (x, z) => [((x - st.x) * st.tx + (z - st.z) * st.tz).toFixed(2), ((z - st.z) * st.tx - (x - st.x) * st.tz).toFixed(2)].map(Number);
        const near = []; game.world.solids.near(p.x, p.z, 1.6, (ax, az, bx, bz, lo, hi) => { if (hi > p.y + 0.45 && lo < p.y + 1.75) near.push([uv(ax, az), uv(bx, bz), +(lo - p.y).toFixed(2), +(hi - p.y).toFixed(2)]); });
        const e = s.exits[${exit}];
        return { me: uv(p.x, p.z), up: +(p.y - game.terrain.at(p.x, p.z)).toFixed(2), to: uv(g.target.x, g.target.z), away: +g.away(g.target).toFixed(2), foot: uv(e.sx, e.sz), step: e.shape?.step, leg: g.leg.part ?? g.leg.kind, aside: W.aside, path: (g.path?.points ? [...g.path.points].slice(0, 12).map((v) => +v.toFixed(1)) : Object.keys(g)), near };`)));
      break;
    }
    await wait(25);
  }
  // At the train door the robot skips the wait, and the game goes dark for a moment: the last picture comes after that.
  await page.run('W.on = false; for (let k = 0; k < 80 && (game.busy || game.dark.classList.contains("on")); k++) await new Promise((r) => setTimeout(r, 100));');
  await wait(900);
  await page.shot(`${dir}/99 end.jpg`);
  if (opt.trace) fs.writeFileSync(`${dir}/trace.txt`, (await page.run('return TRACE.slice(0, 400)')).join('\n'));
  console.log(JSON.stringify(await page.run('return { ended: W.ended, where: W.where(), text: game.guide.text, metres: Math.round(W.metres), back: SEEN.length, backAt: SEEN.slice(0, 6), bad: W.bad.slice(0, 5), said: W.said, parts: W.parts, title: document.querySelector(".kv-hud, .kv-place")?.textContent?.slice(0, 80) }')), n, 'pictures', page.log.length ? page.log.slice(0, 5) : 'console clean');
} finally {
  await page.close();
}
