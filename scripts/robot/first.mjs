// node first.mjs [version=dist] [slow=6]: the first 12 seconds in the city on an imitated weak phone: how often is the small map painted, how often its ground, and how long does it take?
import { open, enter } from './chrome.mjs';
import { serve } from './served.mjs';
const opt = Object.fromEntries(process.argv.slice(2).map((m) => m.split('='))), server = await serve(opt.version ?? 'dist');
const page = await open({ w: 390, h: 844, dpr: 1, touch: true, url: `http://127.0.0.1:${server.address().port}/?3d`, saved: { 'klang-valley-3d': JSON.stringify({ level: opt.level ?? 'lowest' }) } });
try {
  await page.send('Emulation.setCPUThrottlingRate', { rate: +(opt.slow ?? 6) });
  await enter(page);
  const r = await page.run(`const m = game.ui.minimap, t = { maps: 0, map: 0, grounds: 0, ground: 0, most: 0 }, { draw, paint } = m, from = performance.now(); let frames = 0, on = true;
    m.draw = function (...a) { const s = performance.now(); draw.apply(this, a); const d = performance.now() - s; t.maps++; t.map += d; t.most = Math.max(t.most, d); };
    m.paint = function (...a) { const s = performance.now(); paint.apply(this, a); t.grounds++; t.ground += performance.now() - s; };
    const f = () => { frames++; if (on) requestAnimationFrame(f); }; requestAnimationFrame(f);
    game.input.move = () => ({ x: 0, y: 0.6 });
    await new Promise((r) => setTimeout(r, 12000)); on = false; const all = performance.now() - from;
    return { seconds: all / 1000, frames, ...t };`);
  console.log(`${r.frames} pictures in ${r.seconds.toFixed(1)} s; small map ${r.maps} times, ${(r.map / r.maps).toFixed(2)} ms each, longest ${r.most.toFixed(1)} ms; its ground ${r.grounds} times, ${(r.ground / (r.grounds || 1)).toFixed(2)} ms each; together ${(r.map / r.seconds / 10).toFixed(2)} % of the time`);
} finally { await page.close(); server.close(); }
