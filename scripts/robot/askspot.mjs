// node askspot.mjs v=dist low=KG17 spot='["end",2,0,0,0.1]' ask='expression' [out=picture.png] [level=high]
// Stands at a spot of a way on foot and tells what an expression gives there (P: the passage, game).
import { writeFileSync } from 'node:fs';
import { open, enter } from './chrome.mjs';
import { serve } from './served.mjs';
const opt = Object.fromEntries(process.argv.slice(2).map((m) => { const i = m.indexOf('='); return [m.slice(0, i), m.slice(i + 1)]; })), [id, u, v, deg = 0, pitch = -0.05] = JSON.parse(opt.spot);
const server = await serve(opt.v);
let page;
try {
  page = await open({ w: 640, h: 400, url: `http://127.0.0.1:${server.address().port}/?3d`, saved: { 'klang-valley-3d': JSON.stringify({ level: opt.level ?? 'high' }) } });
  await enter(page);
  const seen = await page.run(`game.still = false; game.time = 720; game.cover = 0.3;
    const P = [...game.stations.passages.values()].find((p) => Object.values(p.stations[0].codes).includes('${opt.low}')), lists = P.stations.map((st) => game.stations.list[st.id]); lists.forEach((s) => game.stations.need(s));
    const all = P.parts.filter((p) => p.id === '${id}'), part = all.find((p) => ${u} >= p.u0 - 0.01 && ${u} <= p.u1 + 0.01) ?? all[0], f = P.frames[part.f], { tx, tz } = f;
    const x = f.x + tx * ${u} - tz * ${v}, z = f.z + tz * ${u} + tx * ${v}, y = part.y2 === undefined ? part.y : part.y + (part.y2 - part.y) * (((part.along === 'v' ? ${v} : ${u}) - part.foot) / (part.head - part.foot));
    game.travel.room = part.f === 0 || (part.home === 0 && part.deep) ? lists[0] : null; game.world.underground = !!game.travel.room;
    const go = () => { game.follow.yaw = Math.atan2(-tx, -tz) - ${(deg * Math.PI) / 180}; game.follow.pitch = ${pitch}; };
    game.player.place(x, y + 0.05, z, 0); go();
    await new Promise((r) => setTimeout(r, 6000));
    game.still = true; for (let k = 0; k < 90; k++) { go(); game.update(1 / 60); game.time = 720; } game.draw?.();
    return { said: JSON.parse(JSON.stringify(${opt.ask})), url: game.renderer.domElement.toDataURL('image/png') };`);
  console.log(JSON.stringify(seen.said, null, 1));
  if (opt.out) writeFileSync(opt.out, Buffer.from(seen.url.split(',')[1], 'base64'));
} finally { await page?.close(); server.close(); }
