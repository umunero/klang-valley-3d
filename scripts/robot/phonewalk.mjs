// node phonewalk.mjs v=dist low=KG16 line=KJ d=0 goal=KJ10 spots=file.json out=sheet.png [w=320 h=568 cols=6 level=lowest night=1]
// The screen of a phone along a way on foot, with the guide on: everything one sees there, words and buttons too.
// spots: [[label, part, u, v, degrees to the right of +u], ...]. Says which words do not fit.
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { open, enter, wait } from './chrome.mjs';
import { serve } from './served.mjs';
const { createCanvas, loadImage } = createRequire(import.meta.url)('@napi-rs/canvas');
const opt = Object.fromEntries(process.argv.slice(2).map((m) => m.split('='))), W = +(opt.w ?? 320), H = +(opt.h ?? 568), cols = +(opt.cols ?? 6), minute = opt.night ? 1290 : 720;
const spots = JSON.parse(readFileSync(opt.spots, 'utf8')), server = await serve(opt.v), shots = [];
let page;
try {
  page = await open({ w: W, h: H, dpr: 2, touch: true, url: `http://127.0.0.1:${server.address().port}/?3d`, saved: { 'klang-valley-3d': JSON.stringify({ level: opt.level ?? 'lowest' }) } });
  await enter(page);
  for (const [i, [label, id, u, v, deg = 0]] of spots.entries()) {
    const seen = await page.run(`game.time = ${minute};
      const P = [...game.stations.passages.values()].find((p) => Object.values(p.stations[0].codes).includes('${opt.low}')), lists = P.stations.map((st) => game.stations.list[st.id]); lists.forEach((s) => game.stations.need(s));
      for (let n = 0; n < 300 && !lists.every((s) => s.inner?.ready); n++) await new Promise((r) => setTimeout(r, 100));
      const all = P.parts.filter((p) => p.id === '${id}'), part = all.find((p) => ${u} >= p.u0 - 0.01 && ${u} <= p.u1 + 0.01) ?? all[0], f = P.frames[part.f], { tx, tz } = f, x = f.x + tx * ${u} - tz * ${v}, z = f.z + tz * ${u} + tx * ${v};
      const y = part.y2 === undefined ? part.y : part.y + (part.y2 - part.y) * Math.max(0, Math.min(1, ((part.along === 'v' ? ${v} : ${u}) - part.foot) / (part.head - part.foot)));
      game.travel.room = part.f === 0 || (part.home === 0 && part.deep) ? lists[0] : null; game.world.underground = !!game.travel.room;
      game.player.place(x, y + 0.05, z, 0); game.follow.yaw = Math.atan2(-tx, -tz) - ${(deg * Math.PI) / 180}; game.follow.pitch = -0.05;
      const network = game.stations.network, line = network.lines.find((l) => l.id === '${opt.line}'), here = P.stations.find((st) => st.codes['${opt.line}']), there = P.stations.find((st) => st !== here), goal = network.stations.find((s) => Object.values(s.codes).includes('${opt.goal}')), d = ${opt.d ?? 0};
      const at = line.stops[d].findIndex((o) => o.station.id === here.id);
      const legs = [{ kind: 'change', seconds: 120, metres: 100, from: game.planner.platformSpot(there), to: game.planner.platformSpot(here) }, { kind: 'wait', station: here.id, line: line.index, d, towards: line.ends[d], seconds: 60 }, { kind: 'ride', line: line.index, d, i: at, j: line.stops[d].findIndex((o) => o.station.id === goal.id), stations: line.stops[d].slice(at).map((o) => o.station.id), seconds: 600 }];
      await new Promise((r) => setTimeout(r, ${i ? 700 : 3000}));
      game.guide.start({ legs, to: { station: goal.id }, end: { name: goal.name }, total: 1000 });
      const yaw = Math.atan2(-tx, -tz) - ${(deg * Math.PI) / 180}, until = performance.now() + 1500;
      while (performance.now() < until) { await new Promise((r) => requestAnimationFrame(r)); game.follow.yaw = yaw; game.follow.pitch = -0.05; }
      // Words that are cut off or run out of the screen, and things on top of each other.
      const wide = [];
      for (const e of document.querySelectorAll('body *')) {
        if (!e.checkVisibility?.({ checkOpacity: true, checkVisibilityCSS: true }) || ![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
        const r = e.getBoundingClientRect(); if (!r.width || !r.height) continue;
        if (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline') wide.push(e.textContent.trim().slice(0, 60) + ' ' + [r.left, r.top, r.right, r.bottom].map(Math.round));
      }
      return { at: game.travel.foot?.part?.id ?? null, text: game.guide.text, wide };`);
    const { data } = await page.send('Page.captureScreenshot', { format: 'jpeg', quality: 85 });
    shots.push([label, data]);
    console.log(label.padEnd(24), 'in', seen.at, '|', seen.text, seen.wide.length ? '| DOES NOT FIT ' + JSON.stringify(seen.wide.slice(0, 3)) : '');
  }
  if (page.log.length) console.log(page.log.slice(0, 5));
} finally { await page?.close(); server.close(); }
const rows = Math.ceil(shots.length / cols), c = createCanvas(cols * (W + 8), rows * (H + 24)), g = c.getContext('2d'); g.fillStyle = '#111'; g.fillRect(0, 0, c.width, c.height); g.font = '14px Arial';
for (const [i, [label, data]] of shots.entries()) { const x = (i % cols) * (W + 8), y = Math.floor(i / cols) * (H + 24); g.drawImage(await loadImage(Buffer.from(data, 'base64')), x, y + 24, W, H); g.fillStyle = '#fff'; g.fillText(label, x + 4, y + 16); }
writeFileSync(opt.out, c.toBuffer('image/png'));
