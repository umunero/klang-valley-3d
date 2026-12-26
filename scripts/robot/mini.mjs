// node mini.mjs version=dist [places=crossing,monorail,park] [n=300]: what does one painting of the small map cost the game's own thread, and what part of it? In microseconds.
import { open, enter } from './chrome.mjs';
import { PLACES, serve } from './served.mjs';
const opt = Object.fromEntries(process.argv.slice(2).map((m) => m.split('='))), n = +(opt.n ?? 300), server = await serve(opt.version ?? 'dist');
const middle = (l) => [...l].sort((a, b) => a - b)[l.length >> 1];
const page = await open({ w: 390, h: 844, dpr: 1, touch: true, url: `http://127.0.0.1:${server.address().port}/?3d`, saved: { 'klang-valley-3d': JSON.stringify({ level: opt.level ?? 'lowest' }) } });
const spent = async () => (await page.send('Performance.getMetrics')).metrics.find((m) => m.name === 'ThreadTime').value * 1e6;
try {
  await enter(page);
  await page.send('Performance.enable');
  for (const place of (opt.places ?? 'crossing,monorail,park').split(',')) {
    await page.run(`game.still = false; ${PLACES[place]} await new Promise((r) => setTimeout(r, 4000)); game.time = 720; game.still = true;`);
    const says = [];
    for (const [name, off] of [['all', []], ['no stations', ['drawStations']], ['no ground', ['ground']], ['ground anew', ['anew']], ['tiles only', ['anew', 'drawLines', 'drawGuide']], ['only the loop', ['draw']], ['ui without it', ['ui']], ['game step', ['step']]]) {
      const times = [];
      for (let r = 0; r < 5; r++) {
        const a = await spent();
        await page.run(`const m = game.ui.minimap, none = () => {}, off = ${JSON.stringify(off)}; const keep = m.g.drawImage;
          for (const o of off) if (typeof m[o] === 'function') m[o] = none; if (off.includes('ground')) m.g.drawImage = none;
          for (let i = 0; i < ${n}; i++) {
            if (off.includes('step')) { game.update(1 / 60); game.input.endFrame(); continue; }
            if (off.includes('ui')) { m.since = -1; game.ui.update(1 / 60); continue; }
            game.follow.yaw += 0.02; m.since = 1; if (off.includes('anew')) m.stale = true; m.update(0);
          }
          for (const o of off) if (Object.hasOwn(m, o) && o !== 'ground') delete m[o]; m.g.drawImage = keep; if (Object.hasOwn(m.g, 'drawImage')) delete m.g.drawImage; return 1;`);
        const b = await spent();
        if (r) times.push((b - a) / n);
      }
      says.push(`${name} ${middle(times).toFixed(0)}`);
    }
    console.log(place.padEnd(9), says.join(', '), '| size', await page.run('const m = game.ui.minimap; return [m.canvas.width, m.ground.canvas.width, m.stations.length].join("/")'));
  }
  if (page.log.length) console.log(page.log.slice(0, 3));
} finally { await page.close(); server.close(); }
