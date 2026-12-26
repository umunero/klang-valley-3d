// node trip.mjs name from d to [night|day] [phone] [level=..] [extra=..]
import fs from 'node:fs';
import { open, enter, wait, emptyFolder } from './chrome.mjs';
const [name, from, d, to, ...more] = process.argv.slice(2), opt = Object.fromEntries(more.map((m) => m.includes('=') ? m.split('=') : [m, true]));
const phone = !!opt.phone, size = opt.small ? { w: 320, h: 568, dpr: 2, touch: true } : phone ? { w: 390, h: 844, dpr: 2, touch: true } : { w: 1366, h: 768, dpr: 1 };
const saved = opt.level ? { 'klang-valley-3d': JSON.stringify({ level: opt.level }) } : {};
const dir = emptyFolder(name), page = await open({ ...size, url: opt.url ?? process.env.GAME ?? 'http://localhost:5180/?3d', saved });
try {
  const start = await enter(page);
  await page.run(fs.readFileSync('walker.js', 'utf8'));
  if (opt.probe) await page.run(fs.readFileSync('probe.js', 'utf8'));
  if (opt.slow) await page.send('Emulation.setCPUThrottlingRate', { rate: +opt.slow });
  if (opt.night) await page.run('game.time = 21 * 60 + 30;');
  if (opt.clock) await page.run(`game.time = ${opt.clock} * 60;`);
  if (size.touch) await page.run('W.thumb = true');
  if (opt.ride) await page.run('W.patient = true');
  await page.run(`W.extra = ${opt.extra ?? 3}; W.every = ${opt.every ?? 7}; W.last = 2;`);
  if (opt.via) await page.run(`W.via = '${opt.via}';`);
  const trip = await page.run(`return W.begin('${from}', ${d}, '${to}')`);
  console.log(name, JSON.stringify(start), JSON.stringify(trip));
  if (opt.track) await page.run(`window.TR = []; const A = (st, x, z) => { const dx = x - st.x, dz = z - st.z; return [dx * st.tx + dz * st.tz, -dx * st.tz + dz * st.tx]; }; const P = [...game.stations.passages.values()][0]; const log = () => { requestAnimationFrame(log); const q = game.travel.foot.part; if (!q || TR.length > 20000) return; const st = P.stations[q.f], c = game.camera.position, p = game.player; TR.push([q.id, ...A(st, p.x, p.z), p.y, ...A(st, c.x, c.z), c.y, game.follow.now, game.follow.room, performance.now()].map((v) => typeof v === 'number' ? +v.toFixed(2) : v)); }; log(); return 1;`);
  const thumb = [Math.round(size.w * 0.22), Math.round(size.h * 0.78)];
  let down = false;
  const taps = [];
  const until = Date.now() + (opt.limit ?? 70) * 1000;
  for (;;) {
    const s = await page.run('return { hold: W.hold, ended: W.ended, going: W.going, busy: game.busy, tap: W.tap }');
    if (size.touch && !!s.going !== down) {
      down = !!s.going;
      if (down) { await page.finger('touchStart', [thumb]); await page.finger('touchMove', [[thumb[0], thumb[1] - 52]]); }
      else await page.finger('touchEnd', []);
    }
    if (s.tap) {
      if (!s.tap[2].startsWith('Skip')) await page.shot(`${dir}/tap ${s.tap[2].replace(/[^\w ]/g, '')}.jpg`);
      await page.finger('touchStart', [[s.tap[0], s.tap[1], 2]]);
      await page.finger('touchEnd', []);
      await page.run('await new Promise((r) => setTimeout(r, 250)); W.tap = null;');
      taps.push(s.tap[2]);
      down = false;
    }
    if (s.hold) {
      await wait(opt.settle ?? 350);
      await page.shot(`${dir}/${s.hold}.jpg`);
      await page.run('W.hold = null');
    }
    // ride=2: a picture every two seconds in the train.
    if (opt.ride && Date.now() > (opt.next ?? 0) && await page.run('return !!game.travel.ride')) { opt.next = Date.now() + opt.ride * 1000; opt.n = (opt.n ?? 0) + 1; if (opt.n > (opt.seats ?? 30)) await page.run('W.patient = false'); await page.shot(`${dir}/ride ${String(opt.n).padStart(2, '0')}.jpg`); }
    if (s.ended || Date.now() > until) break;
    await wait(25);
  }
  await wait(600);
  await page.shot(`${dir}/99 end.jpg`);
  const r = await page.run('return { ended: W.ended, parts: W.parts, darks: W.darks, menus: W.menus, said: W.said, hints: W.hints, bad: W.bad.slice(0, 8), metres: Math.round(W.metres), rides: W.rides, where: W.where(), text: game.guide.text, y: game.player.y, level: game.level, gaps: W.gaps }');
  const { gaps, ...rest } = r;
  for (const [k, v] of Object.entries(rest)) console.log('  ' + k + ':', Array.isArray(v) ? v.map((x) => typeof x === 'string' ? x : JSON.stringify(x)).join(' | ') : v);
  if (gaps.length) {
    const by = {};
    for (const [g, p] of gaps) (by[p] ??= []).push(g);
    for (const [p, l] of Object.entries(by)) { l.sort((a, b) => a - b); console.log(p.padEnd(24), l.length, 'pictures, half below', l[l.length >> 1], 'ms, 99 % below', l[Math.floor(l.length * 0.99)], 'ms, longest', l.at(-1)); }
  }
  if (opt.track) fs.writeFileSync(`${dir}/track.json`, JSON.stringify(await page.run('return TR')));
  if (size.touch) console.log('  taps: ' + taps.join(' | '), '| stick used:', await page.run('return game.ui.touch?.on'));
  if (opt.probe) { const j = await page.run('return { ...J, looks: J.looks.slice(0, 40) }'); console.log('  single steps over 25 cm:', JSON.stringify(j.steps.slice(0, 20)), ' greatest', j.most.toFixed(3), 'of', j.walks); console.log('  put somewhere:', JSON.stringify(j.places)); console.log('  long looks:', JSON.stringify(j.looks)); }
  console.log('console:', page.log.length ? page.log.slice(0, 10) : 'clean');
} finally {
  await page.close();
}
