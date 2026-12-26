// node inside.mjs name [night] [level=lowest] [phone] [url=..] CODE/hall|platform/u,v/u,v,up ...: pictures through the eyes of somebody who stands there.
import fs from 'node:fs';
import { open, enter } from './chrome.mjs';
const [name, ...more] = process.argv.slice(2), views = more.filter((m) => m.includes('/') && !m.startsWith('url=')), opt = Object.fromEntries(more.filter((m) => !views.includes(m)).map((m) => (m.includes('=') ? [m.slice(0, m.indexOf('=')), m.slice(m.indexOf('=') + 1)] : [m, true])));
const size = opt.phone ? { w: 390, h: 844, dpr: 2, touch: true } : { w: 1366, h: 768, dpr: 1 };
const page = await open({ ...size, url: opt.url ?? process.env.GAME ?? 'http://localhost:5180/?3d', saved: opt.level ? { 'klang-valley-3d': JSON.stringify({ level: opt.level }) } : {} });
const dir = `shots/${name}`;
fs.mkdirSync(dir, { recursive: true });
try {
  await enter(page);
  await page.run(`game.time = ${opt.night ? 21.5 * 60 : 12 * 60};`);
  let n = 0;
  for (const view of views) {
    const [code, where, from, to] = view.split('/'), [u, v] = from.split(',').map(Number), [u1, v1, up = 1.5] = to.split(',').map(Number);
    const said = await page.run(`
      const { list } = game.stations, s = list.find((q) => Object.values(q.st.codes).includes('${code}')), { st } = s;
      const at = (u, v) => [st.x + st.tx * u - st.tz * v, st.z + st.tz * u + st.tx * v];
      game.world.underground = false; game.travel.room = null; game.travel.inside = 0;
      const y = '${where}' === 'street' ? null : st.y + ('${where}' === 'hall' ? s.L.hall.y : 1.05), [x, z] = at(${u}, ${v}), [x1, z1] = at(${u1}, ${v1});
      const low = game.world.terrain.at(x, z);
      game.player.place(x, y ?? low, z, 0);
      for (let n = 0; n < 300 && !(s.inner?.ready && s.outer?.ready); n++) await new Promise((r) => setTimeout(r, 100));
      game.player.place(x, y ?? low, z, 0);
      const { follow } = game; follow.first = true; follow.now = 0;
      follow.yaw = Math.atan2(x - x1, z - z1); follow.pitch = -Math.atan2((y ?? low) + 1.62 - ((y ?? low) + ${up}), Math.hypot(x1 - x, z1 - z));
      await new Promise((r) => setTimeout(r, 1500));
      return { own: !!s.own, y: +game.player.y.toFixed(2), yaw: +follow.yaw.toFixed(2), keys: Object.keys(follow).join(' ') };`);
    if (!n) console.log(JSON.stringify(said));
    await page.shot(`${dir}/${String(++n).padStart(2, '0')} ${view.replaceAll('/', ' ')}.jpg`);
  }
  console.log(name, n, 'pictures', JSON.stringify(page.log).slice(0, 600));
} finally { await page.close(); }
