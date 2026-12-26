// node coachtrip.mjs v=dist trips=KG14:0:KJ16:Muzium,... [w=320 h=568] [limit=60] [night=1] out=sheet.jpg
// Plays trips as they are started from the lesson: the step of the lesson stays on the screen. Writes down its words whenever they change, with the
// place where that happens, and takes a picture. At the first "Try the gate" on foot it presses the button, looks, and goes back.
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { open, enter, wait } from './chrome.mjs';
import { serve } from './served.mjs';
const { createCanvas, loadImage } = createRequire(import.meta.url)('@napi-rs/canvas');
const opt = Object.fromEntries(process.argv.slice(2).map((m) => [m.slice(0, m.indexOf('=')), m.slice(m.indexOf('=') + 1)])), W = +(opt.w ?? 320), H = +(opt.h ?? 568);
const server = await serve(opt.v), shots = [];
const page = await open({ w: W, h: H, dpr: 2, touch: true, url: `http://127.0.0.1:${server.address().port}/?3d`, saved: { 'klang-valley-3d': JSON.stringify({ level: opt.level ?? 'low' }) } });
try {
  await enter(page);
  await page.run(readFileSync('walker.js', 'utf8'));
  if (opt.night) await page.run('game.time = 21 * 60 + 30;');
  for (const trip of opt.trips.split(',')) {
    const [from, d, to, via] = trip.split(':');
    await page.run(`W.parts = []; W.darks = []; W.rides = []; W.bad = []; W.ended = null; W.on = false; W.extra = 3; W.every = 1e9; W.last = 2; W.via = ${via ? `'${via}'` : 'null'};`);
    console.log('\n==', trip, JSON.stringify(await page.run(`const t = W.begin('${from}', ${d}, '${to}'); game.ui.coach.start('token'); return t;`)));
    const until = Date.now() + (opt.limit ?? 60) * 1000;
    let last = '', tried = false;
    for (;;) {
      const s = await page.run(`W.hold = null; const { coach } = game.ui, node = document.querySelector('.kv-leading');
        const cut = [...node.querySelectorAll('*')].filter((n) => n.offsetParent && n.scrollWidth > n.clientWidth + 1 && getComputedStyle(n).overflow !== 'visible').map((n) => n.className);
        return { where: W.where(), room: game.travel.station?.name ?? 'on the way', title: coach.node.hidden ? '-' : coach.title.textContent, text: coach.text.textContent, button: coach.button.hidden ? '' : coach.button.textContent,
          guide: game.guide.text, words: node.innerText.replace(/\\s+/g, ' '), cut, ended: W.ended, busy: !!game.busy };`);
      const now = s.title + s.button;
      if (now !== last && s.title !== '-') {
        last = now;
        console.log(`${s.where.padEnd(28)} LESSON ${s.title} | ${s.text} ${s.button ? `[${s.button}]` : ''}\n${' '.repeat(28)} GUIDE  ${s.guide}${s.cut.length ? ` CUT ${s.cut}` : ''}`);
        await page.run('W.on = false;');
        await wait(350);
        const file = `${opt.out}.${shots.length}.jpg`;
        await page.shot(file);
        shots.push([`${s.where}`, file]);
        if (s.button === 'Try the gate' && !tried && s.where.includes('way') === false && !s.where.startsWith('ride')) {
          tried = true;
          await page.run('game.ui.coach.press();');
          await wait(900);
          const more = `${opt.out}.${shots.length}.jpg`;
          await page.shot(more);
          shots.push(['the button is pressed', more]);
          console.log(`${' '.repeat(28)} PRESSED: ${await page.run(`return (document.querySelector('.kv-try')?.innerText ?? 'nothing').replace(/\\s+/g, ' ').slice(0, 160)`)}`);
          await page.run('game.ui.close();');
          await wait(500);
        }
        await page.run('W.on = !W.ended;');
      }
      if (s.ended || Date.now() > until) { console.log('END:', s.ended ?? 'too long', '|', JSON.stringify(await page.run('return { parts: W.parts, darks: W.darks, rides: W.rides.map((r) => r.line + " to " + r.to), bad: W.bad.slice(0, 5), text: game.guide.text }'))); break; }
      await wait(60);
    }
    await page.run(`W.on = false; game.guide.stop?.(); game.ui.coach.end();`);
  }
  console.log('console:', page.log.length ? page.log.slice(0, 8) : 'clean');
} finally { await page.close(); server.close(); }
const cols = 6, rows = Math.ceil(shots.length / cols), w = 320, h = Math.round((320 * H) / W), c = createCanvas(cols * (w + 6), rows * (h + 24)), g = c.getContext('2d');
g.fillStyle = '#111'; g.fillRect(0, 0, c.width, c.height); g.font = '15px Arial'; g.fillStyle = '#fff';
for (const [i, [label, file]] of shots.entries()) { const x = (i % cols) * (w + 6), y = Math.floor(i / cols) * (h + 24); g.fillText(label, x + 4, y + 17); g.drawImage(await loadImage(file), x, y + 24, w, h); }
writeFileSync(opt.out, c.toBuffer('image/jpeg', 90));
