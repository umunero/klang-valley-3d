// node early.mjs v=dist trip=KG29:0:KG33 [w=320 h=568 touch=1] out=x.jpg : rides on a practice trip until getting off would be too early, and takes a picture
import { readFileSync } from 'node:fs';
import { open, enter, wait } from './chrome.mjs';
import { serve } from './served.mjs';
const opt = Object.fromEntries(process.argv.slice(2).map((m) => [m.slice(0, m.indexOf('=')), m.slice(m.indexOf('=') + 1)])), W = +(opt.w ?? 320), H = +(opt.h ?? 568);
const server = await serve(opt.v), page = await open({ w: W, h: H, dpr: 2, touch: opt.touch !== '0', url: `http://127.0.0.1:${server.address().port}/?3d`, saved: { 'klang-valley-3d': JSON.stringify({ level: opt.level ?? 'low' }) } });
try {
  await enter(page);
  await page.run(readFileSync('walker.js', 'utf8'));
  const [from, d, to] = opt.trip.split(':');
  await page.run(`W.parts = []; W.darks = []; W.rides = []; W.bad = []; W.ended = null; W.on = false; W.extra = 3; W.every = 1e9; W.last = 9; W.via = null; W.patient = true;`);
  console.log(JSON.stringify(await page.run(`const t = W.begin('${from}', ${d}, '${to}'); game.ui.coach.start('token'); return t;`)));
  const until = Date.now() + 90000;
  for (;;) {
    const s = await page.run(`W.hold = null; return { hints: game.hints.map((h) => h.text), where: W.where(), ended: W.ended, said: game.guide.text };`);
    if (s.hints.some((t) => t.startsWith('Get off') && t.includes(opt.at ?? ''))) { console.log(JSON.stringify(s)); break; }
    if (s.ended || Date.now() > until) { console.log('END', JSON.stringify(s)); break; }
    await wait(60);
  }
  await page.run('W.on = false; W.extra = 0;');
  await wait(300);
  await page.shot(opt.out);
  console.log(await page.run(`return [...document.querySelectorAll('.kv-hint, .kv-hints button, .kv-do, [class*=hint]')].filter((n) => n.offsetParent).map((n) => { const r = n.getBoundingClientRect(); return n.className + ' ' + n.textContent + ' ' + [r.left, r.top, r.right, r.bottom].map((v) => v.toFixed(0)).join(' ') + (n.scrollWidth > n.clientWidth + 1 ? ' CUT' : ''); }).join('\\n')`));
  console.log(await page.run(`const n = document.querySelector('.kv-side') ?? [...document.querySelectorAll('div')].find((d) => /side/.test(d.className) && d.offsetParent); if (!n) return 'no side panel'; const r = n.getBoundingClientRect(); return [n.className, r.top.toFixed(0), r.bottom.toFixed(0), 'inside', n.scrollHeight, 'of', n.clientHeight, getComputedStyle(n).maxHeight, n.innerText.replace(/\\s+/g, ' ')].join(' ')`));
  console.log('console:', page.log.length ? page.log.slice(0, 5) : 'clean');
} finally { await page.close(); server.close(); }
