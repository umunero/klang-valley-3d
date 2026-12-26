// node overlap.mjs v=dist trip=KG14:0:KJ16:Muzium [limit=60]: plays one trip with the lesson on and says which panels and buttons cover each other, on several
// sizes of phones at once (the page is only given another size at every step of the lesson).
import { readFileSync } from 'node:fs';
import { open, enter, wait } from './chrome.mjs';
import { serve } from './served.mjs';
const opt = Object.fromEntries(process.argv.slice(2).map((m) => [m.slice(0, m.indexOf('=')), m.slice(m.indexOf('=') + 1)]));
const SIZES = [[320, 568], [360, 560], [360, 640], [375, 667], [390, 844], [568, 320], [844, 390]], server = await serve(opt.v), found = new Map(), seen = new Map();
const page = await open({ w: 320, h: 568, dpr: 1, touch: true, url: `http://127.0.0.1:${server.address().port}/?3d`, saved: { 'klang-valley-3d': JSON.stringify({ level: 'lowest' }) } });
const size = (w, h) => page.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: true });
try {
  await enter(page);
  await page.run(readFileSync('walker.js', 'utf8'));
  const [from, d, to, via] = opt.trip.split(':'), until = Date.now() + (opt.limit ?? 60) * 1000;
  await page.run(`W.on = false; W.extra = 3; W.every = 1e9; W.last = 2; W.via = ${via ? `'${via}'` : 'null'}; W.begin('${from}', ${d}, '${to}'); game.ui.coach.start('token');`);
  for (let last = ''; ;) {
    const s = await page.run(`W.hold = null; return { where: W.where(), key: game.ui.coach.title.textContent + '|' + game.guide.text + '|' + W.where(), ended: W.ended, dark: game.dark.classList.contains('on') }`);
    if (s.key !== last && !s.dark) {
      last = s.key;
      await page.run('W.on = false;');
      for (const [w, h] of SIZES) {
        await size(w, h);
        await wait(140);
        const list = await page.run(`const show = (n) => n && n.offsetParent && getComputedStyle(n).visibility !== 'hidden' && +getComputedStyle(n).opacity > 0.05;
          const all = [['guide', '.kv-guide'], ['lesson', '.kv-coach'], ['small map', '.kv-minimap'], ['trains', '.kv-dep-list, .kv-side'], ['name', '.kv-place'], ['tools', '.kv-tools'], ...[...document.querySelectorAll('.kv-round, .kv-pad button')].map((n) => [n.textContent.trim(), n])]
            .flatMap(([k, q]) => (typeof q === 'string' ? [...document.querySelectorAll(q)] : [q]).filter(show).map((n) => { const r = n.getBoundingClientRect(); return [k, r.left, r.top, r.right, r.bottom]; }));
          const out = []; for (const [i, a] of all.entries()) { if (a[1] < -1 || a[2] < -1 || a[3] > innerWidth + 1 || a[4] > innerHeight + 1) out.push(a[0] + ' leaves the screen'); for (const b of all.slice(i + 1)) { const x = Math.min(a[3], b[3]) - Math.max(a[1], b[1]), y = Math.min(a[4], b[4]) - Math.max(a[2], b[2]); if (x > 2 && y > 2 && a[0] !== b[0]) out.push(a[0] + ' and ' + b[0] + ' ' + Math.round(y) + ' px'); } } return { out, map: !!document.querySelector('.kv-minimap')?.offsetParent };`);
        const k = `${w} x ${h}`; if (opt.shots && list.out.length && (seen.get("s" + k) ?? 0) < 3) { seen.set("s" + k, (seen.get("s" + k) ?? 0) + 1); await page.shot(`${opt.shots}-${w}x${h}-${seen.get("s" + k)}.jpg`); }
        seen.set(k, (seen.get(k) ?? 0) + 1);
        for (const o of list.out) { const q = `${k}: ${o.replace(/ \d+ px/, '')}`; const had = found.get(q); const px = +(o.match(/(\d+) px/)?.[1] ?? 0); if (!had || had.px < px) found.set(q, { px, n: (had?.n ?? 0) + 1, at: s.where }); else had.n++; }
      }
      await size(320, 568);
      await wait(100);
      await page.run('W.on = !W.ended;');
    }
    if (s.ended || Date.now() > until) { console.log('END', s.ended ?? 'too long', s.where); break; }
    await wait(60);
  }
} finally { await page.close(); server.close(); }
console.log(opt.v, opt.trip, 'looked at', [...seen].map(([k, n]) => `${k}: ${n} times`).join(', '));
for (const [k, { px, n, at }] of [...found].sort()) console.log(`  ${k}: up to ${px} px, ${n} times, such as ${at}`);
if (!found.size) console.log('  nothing covers anything');
