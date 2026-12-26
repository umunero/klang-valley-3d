// node game.mjs <views.json> <folder for the pictures> <level> [name ...]: the same views as studio.mjs, but in the game itself (hidden Chrome).
// A view may have play: true (the camera of the player, who stands at `at` and looks `to`), hours, open: a train stands there with open doors.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { findChrome } from '../lib/chrome.mjs';
import { BEHIND, flags, software } from '../lib/hidden.mjs';
const [, , file, out, level, ...only] = process.argv, wait = (ms) => new Promise((r) => setTimeout(r, ms));
fs.mkdirSync(out, { recursive: true });
const W = +(process.env.W ?? 1280), H = +(process.env.H ?? 720);
const views = Object.entries(JSON.parse(fs.readFileSync(file, 'utf8'))).filter(([n]) => !only.length || only.some((o) => n === o || (o.endsWith('*') && n.startsWith(o.slice(0, -1)))));
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'game-'));
const chrome = spawn(findChrome(), flags(profile), { stdio: 'ignore' });
let socket;
for (let i = 0; i < 100 && !socket; i++) {
  await wait(120);
  try {
    const p = fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0].trim();
    const page = (await (await fetch(`http://127.0.0.1:${p}/json/list`)).json()).find((t) => t.type === 'page');
    const s = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((ok, no) => { s.onopen = ok; s.onerror = no; });
    socket = s;
  } catch { /* not ready yet */ }
}
const answers = new Map(), errors = [];
let count = 0;
socket.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id) { answers.get(m.id)?.(m); answers.delete(m.id); }
  if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
  if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) errors.push(`${m.params.type}: ${m.params.args.map((a) => a.value ?? a.description).join(' ')}`);
};
const send = (method, params = {}) => new Promise((done) => {
  const id = ++count, timer = setTimeout(() => done({ late: true }), 60000);
  answers.set(id, (m) => { clearTimeout(timer); done(m); });
  socket.send(JSON.stringify({ id, method, params }));
});
const run = async (code) => {
  const m = await send('Runtime.evaluate', { expression: `(async () => { ${code} })()`, awaitPromise: true, returnByValue: true });
  if (m.late) return 'NO ANSWER';
  if (m.result?.exceptionDetails) return `ERROR ${m.result.exceptionDetails.exception?.description ?? m.result.exceptionDetails.text}`;
  return m.result?.result?.value;
};
const address = process.env.PAGE ?? 'http://localhost:5190/', t0 = Date.now();
await send('Page.enable');
if (software) await send('Page.addScriptToEvaluateOnNewDocument', { source: BEHIND });
await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: `${address}?2d` });
await wait(600);
await run(`localStorage.setItem('klang-valley-3d', JSON.stringify({ level: '${level}', sound: false }))`);
await send('Page.navigate', { url: `${address}?3d` });
let ready = false;
for (let i = 0; i < 320 && !ready; i++) { await wait(200); ready = await run(`return !!document.querySelector('.kv-start-go:not(.kv-btn--main):not(:disabled)')`) === true; }
console.log(`ready ${ready} after ${((Date.now() - t0) / 1000).toFixed(1)} s`);
await run(`document.querySelector('.kv-start-go:not(.kv-btn--main)').click();`);
let full = false;
for (let i = 0; i < 400 && !full; i++) { await wait(200); full = await run('return !!window.game?.ready && !!game.travel') === true; }
console.log(`city ${full} after ${((Date.now() - t0) / 1000).toFixed(1)} s`);
await wait(500);
console.log(await run(`
  const css = document.createElement('style'); css.textContent = '#ui, .kv, .kv-root { visibility: hidden !important }'; document.head.append(css);
  game.quick = true; game.choose = async () => 0;
  const s = window.S = game.stations.list.find((x) => Object.values(x.st.codes).includes('KG18A'));
  const t = performance.now();
  game.stations.need(s);
  const made = performance.now() - t;
  await game.travel.goDown(s, 0);
  await new Promise((r) => setTimeout(r, 1500));
  for (let i = 0; i < 60 && !game.stations.quality.plain && s.own.file.room.surfaces && s.inner.own?.[0].material === game.stations.room; i++) await new Promise((r) => setTimeout(r, 200));
  window.look = async (v) => {
    const g = game, st = s.st, { at = [38, 1.55, -4.1], to = 'east', turn = 0, tilt = 0, fov = 60, level = 1, hours = 11, play = false, open = false } = v;
    const base = st.ys[level], w = (a, b) => [st.x + st.tx * a - st.tz * b, st.z + st.tz * a + st.tx * b], k = to === 'east' ? -1 : 1;
    const a = (turn * Math.PI) / 180, e = (tilt * Math.PI) / 180, du = k * Math.cos(a) * Math.cos(e), dv = k * Math.sin(a) * Math.cos(e), [x, z] = w(at[0], at[2]), dx = st.tx * du - st.tz * dv, dz = st.tz * du + st.tx * dv;
    g.time = hours * 60;
    if (g.travel.room !== s || g.placed !== level) { g.still = false; g.free = false; g.travel.placeBelow(s, level); g.placed = level; await new Promise((r) => setTimeout(r, 700)); }
    if (open) { const edge = s.edges[level], stop = edge.stops[0]; g.network.clock = stop.arrive + 12 - stop.line.offset + stop.line.loop * 4; await new Promise((r) => setTimeout(r, 1600)); }
    if (play) {
      g.still = false; g.free = false; g.follow.first = false; g.player.visible = true;
      const heading = Math.atan2(dz, dx);
      g.player.place(x, base + 1.05, z, heading);
      g.follow.yaw = -heading - Math.PI / 2; g.follow.pitch = v.pitch ?? 0.1;
      await new Promise((r) => setTimeout(r, 900));
    } else {
      g.still = true; g.free = true; g.follow.first = true; g.player.visible = false;
      const c = g.camera; c.fov = fov; c.updateProjectionMatrix(); c.position.set(x, base + 1.05 + at[1], z); c.rotation.order = 'YXZ';
      c.lookAt(x + dx, base + 1.05 + at[1] + Math.sin(e), z + dz);
      g.trains.update(c);
      for (let i = 0; i < 14; i++) { g.gone = 0.1; g.render(); }
    }
    await new Promise((r) => setTimeout(r, 120));
    return (g.travel.room === s ? '' : 'NOT INSIDE ') + (g.travel.at?.s === s ? '' : '');
  };
  return JSON.stringify({ made: +made.toFixed(0), own: !!s.inner.own, dressed: s.inner.own?.map((m) => m.material !== game.stations.room && m.material !== game.stations.leafGlass), triangles: s.inner.objects.map((o) => (o.geometry.index?.count ?? 0) / 3), room: game.travel.room?.name });
`));
if (process.env.BEFORE) console.log(await run(process.env.BEFORE));
for (const [name, v] of views) {
  const at = Date.now(), note = await run(`return await look(${JSON.stringify(v)})`), m = await send('Page.captureScreenshot', { format: 'jpeg', quality: 90 });
  if (!m.result?.data) { console.log(name, 'NO PICTURE', note); continue; }
  fs.writeFileSync(path.join(out, `${name}.jpg`), Buffer.from(m.result.data, 'base64'));
  console.log(name, `${((Date.now() - at) / 1000).toFixed(1)} s`, note ?? '');
  if (process.env.EACH) console.log('  ', await run(process.env.EACH));
}
if (process.env.AIMS) { // { name: { level, eye: [u, y, v], at: [u, y, v], fov } }: the picture, and beside it the same with all holes painted
  console.log(await run(fs.readFileSync(process.env.AIMJS, 'utf8')));
  for (const [name, v] of Object.entries(JSON.parse(fs.readFileSync(process.env.AIMS, 'utf8')))) {
    await run(`return await aim(${JSON.stringify(v)})`);
    const m = await send('Page.captureScreenshot', { format: 'jpeg', quality: 92 });
    fs.writeFileSync(path.join(out, `${name}.jpg`), Buffer.from(m.result.data, 'base64'));
    const d = await run(`return await aim(${JSON.stringify(v)}, true)`);
    if (!String(d).startsWith('data:')) { console.log(name, d); continue; }
    fs.writeFileSync(path.join(out, `${name}-holes.jpg`), Buffer.from(d.split(',')[1], 'base64'));
  }
}
if (process.env.AFTER) {
  // A script that takes longer than a minute gives back 'WAIT', works on and puts its answer into window.found.
  let answer = await run(process.env.AFTER);
  if (answer === 'WAIT') { answer = null; for (let i = 0; i < 1200 && answer === null; i++) { await wait(500); answer = await run('return window.found'); } }
  if (process.env.SAVE) fs.writeFileSync(process.env.SAVE, String(answer)); else console.log(answer);
}
for (const e of [...new Set(errors)].slice(0, 12)) console.log(e.slice(0, 700));
socket.close();
chrome.kill();
await wait(300);
process.exit(0);
