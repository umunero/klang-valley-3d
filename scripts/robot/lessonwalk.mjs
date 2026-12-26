// node lessonwalk.mjs v=dist out=sheet.png [w=320 h=568 cols=6] trips=KJ10:KG20,KG20:KJ10,...
// The lesson of such trips: the words of every step, and a picture of the steps on foot between two trains.
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { open, enter } from './chrome.mjs';
import { serve } from './served.mjs';
const { createCanvas, loadImage } = createRequire(import.meta.url)('@napi-rs/canvas');
const opt = Object.fromEntries(process.argv.slice(2).map((m) => [m.slice(0, m.indexOf('=')), m.slice(m.indexOf('=') + 1)])), W = +(opt.w ?? 320), H = +(opt.h ?? 568), cols = +(opt.cols ?? 6);
const server = await serve(opt.v), shots = [];
let page;
try {
  page = await open({ w: W, h: H, dpr: 2, touch: true, url: `http://127.0.0.1:${server.address().port}/?3d`, saved: { 'klang-valley-3d': JSON.stringify({ level: 'lowest' }) } });
  await enter(page);
  for (const trip of opt.trips.split(',')) {
    const [a, b] = trip.split(':');
    const steps = await page.run(`const ui = game.ui, L = ui.screens.get('learn'); if (ui.current !== 'learn') ui.open('learn', {}); L.finder.prepare(); const by = (c) => L.finder.byCode(c);
      L.open({ from: by('${a}'), to: by('${b}') }); await new Promise((r) => setTimeout(r, 300));
      return L.way ? L.way.steps.map((s) => ({ kind: s.kind, title: s.title, text: s.text })) : null;`);
    if (!steps) { console.log(trip, 'no way'); continue; }
    console.log(`\n== ${a} to ${b}`);
    for (const [i, s] of steps.entries()) {
      const walk = s.kind === 'change' || (['out', 'walk', 'in', 'foot'].includes(s.kind) && i > 1 && i < steps.length - 1) || /Change|Walk/.test(s.title);
      if (opt.only && !new RegExp(opt.only).test(s.title)) continue;
      console.log(`${i + 1} [${s.kind}] ${s.title}`); if (!walk) continue;
      console.log('     ' + s.text.join('\n     '));
      const seen = await page.run(`const L = game.ui.screens.get('learn'); L.go(${i}); L.look('step'); if ('${opt.end ?? ''}') L.scroll.scrollTop = 9999; await new Promise((r) => setTimeout(r, 350));
        const wide = []; for (const e of document.querySelectorAll('.kv-learn *')) { if (!e.checkVisibility?.({ checkOpacity: true, checkVisibilityCSS: true }) || ![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue; const r = e.getBoundingClientRect(); if (r.left < -1 || r.right > innerWidth + 1 || (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline')) wide.push(e.textContent.trim().slice(0, 50)); }
        const scrolls = [L.scroll, L.box, L.text].filter((p) => p && p.scrollHeight > p.clientHeight + 2).map((p) => p.className + ' ' + p.scrollHeight + '/' + p.clientHeight); return { wide, scrolls };`);
      if (seen.wide.length || seen.scrolls.length) console.log('     >>', JSON.stringify(seen));
      const { data } = await page.send('Page.captureScreenshot', { format: 'jpeg', quality: 85 });
      shots.push([`${a} to ${b}, step ${i + 1}`, data]);
    }
  }
  if (page.log.length) console.log(page.log.slice(0, 5));
} finally { await page?.close(); server.close(); }
const rows = Math.ceil(shots.length / cols), c = createCanvas(cols * (W + 8), rows * (H + 24)), g = c.getContext('2d'); g.fillStyle = '#111'; g.fillRect(0, 0, c.width, c.height); g.font = '14px Arial';
for (const [i, [label, data]] of shots.entries()) { const x = (i % cols) * (W + 8), y = Math.floor(i / cols) * (H + 24); g.drawImage(await loadImage(Buffer.from(data, 'base64')), x, y + 24, W, H); g.fillStyle = '#fff'; g.fillText(label, x + 4, y + 17); }
writeFileSync(opt.out, c.toBuffer('image/png'));
