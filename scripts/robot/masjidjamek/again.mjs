// Loads the page again at places of the way, and plans a trip from "Where I am" there. node masjidjamek/again.mjs id id ...
import fs from 'node:fs';
import { open, enter, wait } from '../chrome.mjs';
const dir = 'shots/again';
fs.mkdirSync(dir, { recursive: true });
const page = await open({ url: process.env.GAME ?? 'http://localhost:5180/?3d' });
const hands = async () => { await enter(page); await page.run(fs.readFileSync('walker.js', 'utf8')); await page.run(`W.free = true; ${fs.readFileSync('hands.js', 'utf8')}; const s = game.stations.list.find((s) => s.st.codes.AG === 'AG7' || s.st.codes.SP === 'SP7'); window.P = game.planner.passages.get(s.st.id); for (const st of P.stations) game.stations.need(game.stations.list[st.id]);`); };
const state = `return { part: W.where(), x: +game.player.x.toFixed(1), y: +game.player.y.toFixed(1), z: +game.player.z.toFixed(1), below: game.world.underground, streetDrawn: game.world.surface.visible, room: game.travel.room?.name ?? null, dark: game.dark.classList.contains('on'), busy: game.busy }`;
try {
  await hands();
  for (const id of process.argv.slice(2)) {
    await page.run(`const p = P.at.get('${id}'), part = P.part(p.x, p.y, p.z); game.world.underground = !!part.deep; game.travel.room = part.deep ? game.stations.list[P.stations[0].id] : null; game.travel.inside = part.deep ? 1 : 0; game.player.place(p.x, p.y, p.z, 0); await new Promise((r) => setTimeout(r, 1500));`);
    const before = await page.run(state);
    const plan = await page.run(`const f = game.guide.from(), goal = game.stations.list.find((s) => s.st.codes.AG === 'AG18'), back = game.stations.list.find((s) => s.st.codes.KJ === 'KJ1');
      const say = (r) => r ? r.legs.map((l) => l.kind + (l.line ? ' ' + (l.line.id ?? l.line) : '') + (l.to?.name ? ' to ' + l.to.name : '')).join(', ') + ' = ' + Math.round(r.total / 60) + ' min' : null;
      return { from: JSON.stringify(f, (k, v) => (v && typeof v === 'object' && v.codes ? v.name : v)).slice(0, 300), toAmpang: say(game.planner.routes({ ...f, x: game.player.x, z: game.player.z, name: 'Where I am' }, { station: goal.id })[0]), toGombak: say(game.planner.routes({ ...f, x: game.player.x, z: game.player.z, name: 'Where I am' }, { station: back.id })[0]) };`);
    await page.shot(`${dir}/${id} before.jpg`, 85);
    await page.send('Page.reload');
    await wait(1200);
    await hands();
    await wait(1500);
    const after = await page.run(state);
    await page.shot(`${dir}/${id} loaded again.jpg`, 85);
    console.log(`== ${id}\n  before ${JSON.stringify(before)}\n  again  ${JSON.stringify(after)}\n  from "Where I am": ${plan.from}\n    to Ampang: ${plan.toAmpang}\n    to Gombak: ${plan.toGombak}`);
    if (page.log.length) console.log('  console:', page.log.splice(0).join(' | '));
  }
} finally { await page.close(); }
