// node mapcard.mjs v=dist from=KG15 to="KL Sentral" [w=1000 h=700 touch=1] out=picture.png: somebody stands on the platform of a station, opens the map and asks for the way to
// another place, as people do: they write its name and take the first answer. Gives the steps on the cards and a picture.
import { open, enter, wait } from './chrome.mjs';
import { serve } from './served.mjs';
const opt = Object.fromEntries(process.argv.slice(2).map((m) => [m.slice(0, m.indexOf('=')), m.slice(m.indexOf('=') + 1)]));
const server = await serve(opt.v), page = await open({ w: +(opt.w ?? 1000), h: +(opt.h ?? 700), dpr: 1, touch: !!opt.touch, url: `http://127.0.0.1:${server.address().port}/?3d`, saved: { 'klang-valley-3d': JSON.stringify({ level: 'low' }) } });
try {
  await enter(page);
  const at = await page.run(`const A = game.stations.list.find((s) => Object.values(s.st.codes).includes('${opt.from}')); game.stations.need(A); const e = A.edges.find((q) => q.stops.length), u = 6, v = e.side < 0 ? e.p.a(u) + 1.2 : e.p.b(u) - 1.2;
    const { st } = A, x = st.x + st.tx * u - st.tz * v, z = st.z + st.tz * u + st.tx * v; game.world.underground = A.kind === 'under'; game.travel.room = A.kind === 'under' ? A : null; game.travel.inside = A.kind === 'under' ? 1 : 0;
    game.player.place(x, (st.stacked ? st.ys[e.platform] : st.y) + 1.05, z, 0); await new Promise((r) => setTimeout(r, 1500)); game.ui.open('map'); await new Promise((r) => setTimeout(r, 1200)); return game.travel.station?.name;`);
  const said = await page.run(`const box = document.querySelector('#kv-to, input[id^=kv-to]'); if (!box) return [...document.querySelectorAll('input')].map((i) => i.id);
    box.focus(); box.value = ${JSON.stringify(opt.to)}; box.dispatchEvent(new Event('input', { bubbles: true })); await new Promise((r) => setTimeout(r, 500));
    const all = [...document.querySelectorAll('[role=option]')].map((o) => o.innerText.replace(/\\s+/g, ' ')); box.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true, cancelable: true })); await new Promise((r) => setTimeout(r, 1500));
    return { answers: all.slice(0, 5), took: box.value, cards: [...document.querySelectorAll('.kv-trips')].map((s) => s.innerText.replace(/\\s*\\n\\s*/g, ' / ')).filter(Boolean).slice(0, 4) };`);
  console.log(at, JSON.stringify(said, null, 1));
  await wait(400);
  if (opt.out) await page.shot(opt.out);
  console.log('console:', page.log?.length ? page.log : 'clean');
} finally { await page.close(); server.close(); }
