// node stroll.mjs <walks, for example "2>A,1>2,A>1"> <folder for the pictures> <level>: the figure walks by itself where the guide points, through the MRT
// station Bukit Bintang (KG18A), and every second a picture is taken with the camera and the words of the game. 1 and 2 are the platforms. EVERY: seconds between
// two pictures. SPEED: 0.5 walks, 1 is a brisk walk. W, H: size. DOOR: which door of the train they come from or stand at.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { findChrome } from '../lib/chrome.mjs';
import { BEHIND, flags, software } from '../lib/hidden.mjs';
const [, , list, out, level] = process.argv, wait = (ms) => new Promise((r) => setTimeout(r, ms));
fs.mkdirSync(out, { recursive: true });
const W = +(process.env.W ?? 1280), H = +(process.env.H ?? 720);
const walks = list.split(',').map((w) => w.split('>')), EVERY = +(process.env.EVERY ?? 1), SPEED = +(process.env.SPEED ?? 1);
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
await wait(400);
for (let i = 0; i < 40 && await run('return game.input.free') !== true; i++) { await run(`document.querySelector('.kv-start-go:not(.kv-btn--main):not(:disabled)')?.click();`); await wait(300); }
console.log(await run(`
  game.quick = true; game.choose = async () => 0;
  const s = window.S = game.stations.list.find((x) => Object.values(x.st.codes).includes('KG18A')), st = s.st;
  game.stations.need(s);
  await game.travel.goDown(s, 0);
  await new Promise((r) => setTimeout(r, 1500));
  for (let i = 0; i < 60 && !game.stations.quality.plain && s.own.file.room.surfaces && s.inner.own?.[0].material === game.stations.room; i++) await new Promise((r) => setTimeout(r, 200));
  const w = (a, b) => [st.x + st.tx * a - st.tz * b, st.z + st.tz * a + st.tx * b];
  // The parts of a route, as in tests/walker.js
  const legsOf = (exit, platform, out) => {
    const e = s.exits[exit], stop = s.edges.find((q) => q.platform === platform && q.stops.length).stops[0];
    const mid = { x: st.x, z: st.z, name: st.name, station: st.id }, spot = { ...mid, x: e.sx, z: e.sz, exit };
    const shop = { x: e.sx + Math.cos(e.out) * 40, z: e.sz + Math.sin(e.out) * 40, name: 'a shop' }, walk = { kind: 'walk', seconds: 60, metres: 60 };
    if (out) return { from: mid, to: shop, end: shop, legs: [{ ...walk, part: 'out', from: mid, to: spot }, { ...walk, part: 'street', from: spot, to: shop }] };
    const train = { line: stop.line.index, d: stop.d, towards: '' };
    return { from: shop, to: mid, end: mid, legs: [{ ...walk, part: 'in', from: spot, to: mid }, { ...train, kind: 'wait', seconds: 60, station: st.id }, { ...train, kind: 'ride', seconds: 60, stations: [st.id, st.id] }] };
  };
  const exitOf = (name) => s.exits.findIndex((e) => e.name === name), level = (n) => (n === '1' ? 1 : n === '2' ? 0 : null);
  window.go = async (from, to, speed, door) => {
    const g = game, a = level(from), b = level(to);
    clearInterval(window.walking); g.input.stick = { x: 0, y: 0 }; g.guide.stop?.(); g.still = false; g.free = false; g.follow.first = false; g.follow.far = 4.6; g.player.visible = true;
    let route, heading;
    if (a !== null) {
      g.travel.placeBelow(s, a);
      await new Promise((r) => setTimeout(r, 500));
      const m = s.edges[a].doors?.[door] ?? 0, [x, z] = w(m, -2.6 - 0.9);
      heading = Math.atan2(-st.tx, st.tz); // away from the train
      g.player.place(x, st.ys[a] + 1.05, z, heading);
      route = b === null ? legsOf(exitOf(to), a, true) : (({ legs, ...rest }) => ({ ...rest, legs: legs.slice(1) }))(legsOf(0, b, false));
    } else {
      // In by a Pintu: they stand in the hall in front of it
      await g.travel.goDown(s, exitOf(from));
      await new Promise((r) => setTimeout(r, 500));
      heading = g.player.turn;
      route = (({ legs, ...rest }) => ({ ...rest, legs: legs.slice(1) }))(legsOf(exitOf(from), b, false));
    }
    g.follow.yaw = -heading - Math.PI / 2; g.follow.pitch = -0.12;
    g.guide.start(route);
    window.ended = false;
    const turn = (p, q) => { let d = (q - p) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return d; };
    let still = 0, best = null, late = performance.now(); const began = late; window.turns = []; window.lastKey = '';
    window.walking = setInterval(() => {
      const t = g.guide.target, p = g.player, now = performance.now(), dt = Math.min(0.1, (now - late) / 1000); late = now;
      // Every new target of the arrow: [seconds, where the figure is, where the arrow points], along, across, over the lower rails
      const on = (q) => { const dx = q.x - st.x, dz = q.z - st.z; return [dx * st.tx + dz * st.tz, dz * st.tx - dx * st.tz, (q.y ?? 0) - st.ys[0]].map((v) => v.toFixed(1)).join(' '); };
      const key = t ? on(t) : 'none'; if (key !== window.lastKey) { window.lastKey = key; window.turns.push([((now - began) / 1000).toFixed(1), on(p), key]); }
      if (!t) { g.input.stick = { x: 0, y: 0 }; still += dt; if (still > 3) window.ended = 'no target'; return; }
      const d = Math.hypot(t.x - p.x, t.z - p.z), want = Math.atan2(p.x - t.x, p.z - t.z), off = turn(g.follow.yaw, want);
      if (d > 0.4) g.follow.yaw += Math.max(-2.4 * dt, Math.min(2.4 * dt, off * (1 - Math.exp(-4 * dt)))); // as somebody turns the picture with the mouse
      const q = turn(g.follow.yaw, want), top = d < 0.25 ? 0 : speed;
      g.input.stick = { x: -Math.sin(q) * top, y: Math.cos(q) * top };
      const spot = [p.x, p.z];
      if (!best || Math.hypot(spot[0] - best[0], spot[1] - best[1]) > 0.4) { best = spot; still = 0; } else still += dt;
      if (still > 6) window.ended = 'stands';
      if (!g.travel.room && !g.travel.inside) window.ended ||= 'street';
    }, 16);
    return JSON.stringify({ at: [g.player.x, g.player.y, g.player.z].map((v) => +v.toFixed(1)), text: g.guide.text, target: g.guide.target && [g.guide.target.x, g.guide.target.y, g.guide.target.z].map((v) => +v.toFixed(1)), free: g.input.free, busy: g.busy, stick: g.input.stick, mode: !!g.mode, doors: s.edges[a ?? 0].doors?.slice(0, 3), paused: g.paused });
  };
  window.where = () => {
    const p = game.player, dx = p.x - st.x, dz = p.z - st.z;
    return [(dx * st.tx + dz * st.tz).toFixed(1), (dz * st.tx - dx * st.tz).toFixed(1), (p.y - st.ys[0]).toFixed(2), game.guide.text, window.ended || ''].join(' | ');
  };
  return 'inside ' + (game.travel.room?.name ?? game.travel.room) + ' plain ' + game.stations.quality.plain;
`));
for (const [from, to] of walks) {
  const name = `${from}-${to}`;
  console.log(name, await run(`return await go('${from}', '${to}', ${SPEED}, ${+(process.env.DOOR ?? 9)})`));
  let left = 3;
  for (let i = 0, begin = Date.now(); i < 200; i++) {
    const next = begin + i * EVERY * 1000 - Date.now();
    if (next > 0) await wait(next);
    const at = await run('return where()'), m = await send('Page.captureScreenshot', { format: 'jpeg', quality: 86 });
    if (m.result?.data) fs.writeFileSync(path.join(out, `${name}-${String(i).padStart(3, '0')}.jpg`), Buffer.from(m.result.data, 'base64'));
    console.log(String(i).padStart(3, '0'), at);
    if (!String(at).endsWith('| ') && --left < 0) break;
  }
  console.log(await run('clearInterval(window.walking); game.input.stick = { x: 0, y: 0 }; return window.turns.map((q) => q[0].padStart(6) + " s  at " + q[1].padEnd(18) + " -> " + q[2]).join("\\n");'));
}
for (const e of [...new Set(errors)].slice(0, 12)) console.log(e.slice(0, 700));
socket.close();
chrome.kill();
await wait(300);
process.exit(0);
