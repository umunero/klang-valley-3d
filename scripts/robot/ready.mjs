// node ready.mjs v=dist: how long after coming into the hall the mirrors are ready.
import { open, enter } from './chrome.mjs';
import { serve } from './served.mjs';
const opt = Object.fromEntries(process.argv.slice(2).map((m) => m.split('='))), server = await serve(opt.v);
const page = await open({ w: 1920, h: 1080, url: `http://127.0.0.1:${server.address().port}/?3d`, saved: { 'klang-valley-3d': JSON.stringify({ level: opt.level ?? 'high' }) } });
try {
  await enter(page);
  const out = await page.run(`const s = game.stations.list.find((q) => Object.values(q.st.codes).includes('KG18A')), { st } = s, from = performance.now(); game.stations.need(s);
    const x = st.x + st.tx * 5 + st.tz * 3, z = st.z + st.tz * 5 - st.tx * 3; game.travel.room = s; game.travel.inside = 1; game.world.underground = true; game.player.place(x, st.y + 21.05, z, 0);
    let slow = 0, last = performance.now(), frames = 0, go = true; const tick = () => { const now = performance.now(); slow = Math.max(slow, now - last); last = now; frames++; if (go) requestAnimationFrame(tick); }; requestAnimationFrame(tick);
    const marks = []; for (let w = 0; w < 300; w++) { await new Promise((r) => setTimeout(r, 100)); const own = s.inner?.own ?? []; const ready = own.filter((o) => o.material !== game.stations.room).length; if (marks.length < ready) marks.push(Math.round(performance.now() - from)); if (own.length && ready === own.length) break; }
    go = false; return { marks, parts: s.inner?.own?.length, slowest: Math.round(slow), frames };`);
  console.log(JSON.stringify(out));
} finally { await page.close(); server.close(); }
