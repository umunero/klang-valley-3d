// node names.mjs v=dist [css="..."]: which names of stations does the label at the top left cut, on narrow phones?
import { open, enter } from './chrome.mjs';
import { serve } from './served.mjs';
const opt = Object.fromEntries(process.argv.slice(2).map((m) => [m.slice(0, m.indexOf('=')), m.slice(m.indexOf('=') + 1)])), server = await serve(opt.v);
const page = await open({ w: 320, h: 568, dpr: 2, touch: true, url: `http://127.0.0.1:${server.address().port}/?3d`, saved: { 'klang-valley-3d': JSON.stringify({ level: 'lowest' }) } });
try {
  await enter(page);
  if (opt.css) await page.run(`const s = document.createElement('style'); s.textContent = ${JSON.stringify(opt.css)}; document.head.append(s);`);
  for (const [w, h] of [[320, 568], [340, 640], [360, 640], [375, 667], [390, 844], [430, 932], [568, 320], [740, 360]]) {
    await page.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: true });
    const seen = await page.run(`await new Promise((r) => setTimeout(r, 400)); const area = document.querySelector('.kv-place-area'), box = document.querySelector('.kv-place'), had = area.textContent, was = box.className; box.classList.add('kv-place--station');
      const bar = [...document.querySelectorAll('.kv-hud button')].map((b) => b.getBoundingClientRect()).filter((r) => r.width && r.top < 80).sort((a, b) => a.left - b.left)[0];
      const cut = [], high = [], over = []; let tall = 0;
      for (const { name } of game.stations.network.stations) { area.textContent = name; const r = box.getBoundingClientRect(); if (area.scrollWidth > area.clientWidth || area.scrollHeight > area.clientHeight + 1) cut.push(name); tall = Math.max(tall, r.height); const n = Math.round(area.clientHeight / parseFloat(getComputedStyle(area).lineHeight)); if (n > 2) high.push(name + ' ' + Math.round(r.height)); if (bar && r.right > bar.left) over.push(name); }
      const out = { inner: area.clientWidth, font: getComputedStyle(area).fontSize, cut: [...new Set(cut)], high: [...new Set(high)], over: over.length, tall: Math.round(tall) }; area.textContent = had; box.className = was; return out;`);
    console.log(`${w} x ${h}: ${seen.inner} px for the name, ${seen.font}; cut ${seen.cut.length}: ${seen.cut.join(', ')} | three lines or more ${seen.high.length}: ${seen.high.join(', ')} | over the buttons ${seen.over} | the highest ${seen.tall} px`);
  }
} finally { await page.close(); server.close(); }
