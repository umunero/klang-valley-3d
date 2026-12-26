// Pictures of the two mended corners, by day and by night: from the place where the slit was seen, looking at it.
import fs from 'node:fs';
import { open, enter, wait } from '../chrome.mjs';
const night = process.argv[2] === 'night', dir = `shots/wall-${process.argv[2]}`;
fs.mkdirSync(dir, { recursive: true });
const page = await open({ url: process.env.GAME ?? 'http://localhost:5180/?3d' });
try {
  await enter(page);
  await page.run(fs.readFileSync('walker.js', 'utf8'));
  if (night) await page.run('game.time = 0; game.hours = 22; game.setTime?.(22)');
  const info = await page.run(`const s = game.stations.list.find((s) => s.st.codes.AG === 'AG7' || s.st.codes.SP === 'SP7'); game.stations.need(s);
    const P = game.planner.passages.get(s.st.id); window.P = P; for (const st of P.stations) game.stations.need(game.stations.list[st.id]);
    return { ids: [...P.at.keys()].join(' '), parts: P.parts.map((p) => p.id + ':' + p.f).join(' '), time: game.time, hours: game.hours, keys: Object.keys(game).filter((k) => /time|hour|clock/i.test(k)) };`);
  if (process.argv[3]) console.log(JSON.stringify(info));
  // stand at the point \`from\`, look at the place u, v of station f
  const look = (from, f, u, v, up, name) => page.run(`const p = P.at.get('${from}'), st = P.stations[${f}], x = st.x + st.tx * ${u} - st.tz * ${v}, z = st.z + st.tz * ${u} + st.tx * ${v};
    game.travel.foot.part = null; const part = P.part(p.x, p.y, p.z); game.world.underground = !!part.deep; game.player.place(p.x, p.y, p.z, 0); game.follow.first = true; game.follow.now = 0; game.follow.yaw = Math.atan2(p.x - x, p.z - z); game.follow.pitch = ${up};
    await new Promise((r) => setTimeout(r, 1800)); return { from: '${from}', part: W.where(), y: +game.player.y.toFixed(2), away: +Math.hypot(p.x - x, p.z - z).toFixed(1) };`).then(async (r) => { await page.shot(`${dir}/${name}.jpg`, 88); return r; });
  console.log(JSON.stringify(await look('gh', 1, -21, 8.0, 0, '1 gallery from gh')));
  console.log(JSON.stringify(await look('gx', 1, -21, 8.0, 0, '2 gallery from gx')));
  console.log(JSON.stringify(await look('lf', 1, -10.99, P0(), 0, '3 lobby from lf')));
  console.log(page.log);
} finally { await page.close(); }
function P0() { return 'P.parts.find((q) => q.id === "lobby").v0'; }
