// Steers one hidden browser with the game. port: your own number. Pictures go to shots/<port>/.
//   node drive.mjs <port> start [small|phone] [level=high|medium|low|lowest]          wants a running game: npm run dev:still, or GAME=<address>
//   node drive.mjs <port> at <station code> <0|1> [metres along the platform]     put the player on a platform
//   node drive.mjs <port> go "<turn> <metres>; <turn> <metres>; ..."              turn (degrees, right is positive) and walk; one picture after each piece
//   node drive.mjs <port> to <x> <y> [more metres]                                walk to the floor at x, y of the last picture (0 0 is top left, 1 1 is bottom right)
//   node drive.mjs <port> look <turn> [up or down, -0.5 to 0.5, up is positive]   only look around
//   node drive.mjs <port> pic [name]                                              one picture
//   node drive.mjs <port> zoom <x> <y> <width> <height>                           a piece of the last picture, larger (all 0 to 1)
//   node drive.mjs <port> wait <seconds>                                         let time pass (trains only move while time passes; at most 60)
//   node drive.mjs <port> press use|skip                                          the button for getting on and off a train, or the one that begins with Skip
//   node drive.mjs <port> page '<js>'                                             run code in the page, with return
//   node drive.mjs <port> reload | close
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
process.chdir(path.dirname(fileURLToPath(import.meta.url)));
const [port, what, ...rest] = process.argv.slice(2);
if (!/^\d+$/.test(port ?? '')) throw new Error('First the number of your port, for example: node drive.mjs 5191 start');
const dir = `shots/${port}`, full = path.resolve(dir).replaceAll('\\', '/');
fs.mkdirSync(dir, { recursive: true });
const ask = async (code) => (await fetch(`http://127.0.0.1:${port}`, { method: 'POST', body: code, headers: { 'x-robot': 'drive' } })).text();
const next = () => String(fs.readdirSync(dir).filter((f) => /^\d+/.test(f)).reduce((m, f) => Math.max(m, parseInt(f)), 0) + 1).padStart(3, '0');
const shot = (name) => `await wait(200); await page.shot(${JSON.stringify(`${dir}/${name}.jpg`)}, 85);`;
const say = (text, names) => { console.log(text.trim()); for (const n of names) { console.log(`picture: ${full}/${n}.jpg`); fs.writeFileSync(`${dir}/last.txt`, `${n}.jpg`); } };
if (what === 'start') {
  if (await ask('ready').catch(() => null)) { console.log('is running already'); process.exit(0); }
  const log = fs.openSync(`${dir}/live.txt`, 'w'), live = spawn(process.execPath, ['live.mjs', port, ...rest], { detached: true, stdio: ['ignore', log, log], windowsHide: true });
  let over = false;
  live.on('exit', () => (over = true)).unref();
  for (let i = 0; i < 200 && !over; i++) { await new Promise((r) => setTimeout(r, 500)); if (await ask('ready').catch(() => null)) { console.log('ready'); process.exit(0); } }
  console.log(`did not start\n${fs.readFileSync(`${dir}/live.txt`, 'utf8').trim()}`); process.exit(1);
} else if (what === 'at') {
  const n = next();
  say(await ask(`const s = await page.run(${JSON.stringify(`return H.at(${JSON.stringify(rest[0])}, ${+rest[1]}, ${+(rest[2] ?? 20)})`)}); await wait(1500); ${shot(n)} return 'on a platform of ' + s;`), [n]);
} else if (what === 'go') {
  const steps = rest.join(' ').split(';').map((s) => s.trim().split(/\s+/).map(Number)).filter((s) => s.length > 1), first = parseInt(next()), names = steps.map((_, i) => String(first + i).padStart(3, '0'));
  say(await ask(`const out = []; ${steps.map(([t, m, up], i) => `out.push(JSON.stringify(await page.run('return H.go(${t}, ${m}, ${up ?? -0.08})'))); ${shot(names[i])}`).join(' ')} out.push('buttons: ' + JSON.stringify(await page.run('return H.hints()'))); return out.join('\\n');`), names);
} else if (what === 'to') {
  const n = next();
  say(await ask(`const r = await page.run('return H.to(${+rest[0]}, ${+rest[1]}, ${+(rest[2] ?? 0)})'); ${shot(n)} return JSON.stringify(r) + '\\nbuttons: ' + JSON.stringify(await page.run('return H.hints()'));`), [n]);
} else if (what === 'look') {
  const n = next();
  say(await ask(`await page.run('await H.look(${+rest[0]}, ${rest[1] === undefined ? 'undefined' : +rest[1]})'); ${shot(n)} return 'looked';`), [n]);
} else if (what === 'pic') {
  const n = `${next()} ${rest.join(' ').replace(/[^\w -]/g, '')}`.trim();
  say(await ask(`${shot(n)} return 'done';`), [n]);
} else if (what === 'zoom') {
  const { createCanvas, loadImage } = createRequire(import.meta.url)('@napi-rs/canvas'), im = await loadImage(`${dir}/${fs.readFileSync(`${dir}/last.txt`, 'utf8')}`), [x, y, w, h] = rest.map(Number), k = Math.min(1200 / (w * im.width), 800 / (h * im.height));
  const c = createCanvas(Math.round(w * im.width * k), Math.round(h * im.height * k));
  c.getContext('2d').drawImage(im, x * im.width, y * im.height, w * im.width, h * im.height, 0, 0, c.width, c.height);
  fs.writeFileSync(`${dir}/zoom.jpg`, c.toBuffer('image/jpeg', 90));
  console.log(`picture: ${full}/zoom.jpg`);
} else if (what === 'wait') {
  const n = next();
  say(await ask(`await wait(${Math.min(60, +rest[0]) * 1000}); ${shot(n)} return 'buttons: ' + JSON.stringify(await page.run('return H.hints()'));`), [n]);
} else if (what === 'press' && ['use', 'skip'].includes(rest[0])) {
  const n = next();
  say(await ask(`await page.run("game.input.pressed.add('${rest[0]}')"); await wait(3500); ${shot(n)} return 'buttons: ' + JSON.stringify(await page.run('return H.hints()')) + '\\non a train: ' + JSON.stringify(await page.run('const r = game.travel.ride; return r ? r.line.name + " to " + r.line.ends[r.now.d] : null'));`), [n]);
} else if (what === 'page') {
  console.log((await ask(`return page.run(${JSON.stringify(rest.join(' '))});`)).trim());
} else if (what === 'reload') {
  const n = next();
  say(await ask(`await page.send('Page.reload'); await wait(1500); await dress(); await wait(1500); ${shot(n)} return page.run('return { where: W.where(), x: game.player.x, y: game.player.y, z: game.player.z }');`), [n]);
} else if (what === 'close') console.log((await ask('close').catch(() => 'was closed')).trim());
else console.log('unknown command');
