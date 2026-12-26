// Takes pictures of places in the game, in a hidden Chrome, and puts them on one sheet for each place.
// node look.mjs <folder of the game, built> <folder for the pictures> <port> <level> <place> [place ...]
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const [, , root, out, port, level, ...places] = process.argv;
const need = createRequire(path.join(root, 'package.json'));
const { preview } = await import(pathToFileURL(path.join(root, 'node_modules/vite/dist/node/index.js')));
const { createCanvas, loadImage } = need('@napi-rs/canvas');
const VIEWS = JSON.parse(fs.readFileSync(process.env.VIEWS ?? new URL('./views.json', import.meta.url), 'utf8')); // VIEWS=<file>: a list of views of your own
const W = 960, H = 600, wait = (ms) => new Promise((r) => setTimeout(r, ms));

const profile = fs.mkdtempSync(path.join(out, 'profile-'));
const chrome = spawn(process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run',
  '--no-default-browser-check', '--disable-sync', '--mute-audio', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', `--window-size=${W},${H + 90}`, 'about:blank'], { stdio: 'ignore' });
let socket;
for (let i = 0; i < 100 && !socket; i++) {
  await wait(150);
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
  const id = ++count, timer = setTimeout(() => done({ late: true }), 40000);
  answers.set(id, (m) => { clearTimeout(timer); done(m); });
  socket.send(JSON.stringify({ id, method, params }));
});
const run = async (code) => {
  const m = await send('Runtime.evaluate', { expression: `(async () => { ${code} })()`, awaitPromise: true, returnByValue: true });
  if (m.late) return 'NO ANSWER';
  if (m.result?.exceptionDetails) return `ERROR ${m.result.exceptionDetails.exception?.description ?? m.result.exceptionDetails.text}`;
  return m.result?.result?.value;
};

const site = await preview({ root, logLevel: 'silent', preview: { host: '127.0.0.1', port: +port, strictPort: true } });
const address = site.resolvedUrls.local[0], t0 = Date.now();
await send('Page.enable');
await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: `${address}?2d` });
await wait(700);
await run(`localStorage.setItem('klang-valley-3d', JSON.stringify({ level: '${level}', sound: false }))`);
await send('Page.navigate', { url: `${address}?3d` });
let ready = false;
for (let i = 0; i < 160 && !ready; i++) { await wait(250); ready = await run(`return !!document.querySelector('.kv-start-go:not(.kv-btn--main):not(:disabled)')`) === true; }
console.log(`ready: ${ready} after ${((Date.now() - t0) / 1000).toFixed(1)} s`);
await run(`document.querySelector('.kv-start-go:not(.kv-btn--main)').click();`);
await wait(1200);
await run(`
  const css = document.createElement('style'); css.textContent = '#ui, .kv, .kv-root { visibility: hidden !important }'; document.head.append(css);
  game.quick = true;
  window.outside = async ([x, h, z], [tx, th, tz], hour, fov) => {
    const g = game;
    if (g.travel.room) { g.still = false; g.free = false; await g.travel.goUp(g.travel.room, 0); await new Promise((r) => setTimeout(r, 700)); g.view = null; }
    const all = () => { g.world.update(x, z); g.tracks.update(x, z); g.stations.update(x, z); g.landmarks.update(x, z); g.fountains?.update(x, z); g.world.chores.run(20); };
    g.still = true; g.time = hour * 60; g.sky.set(g.hours); g.world.underground = false;
    for (let i = 0; i < 45; i++) all();
    for (let i = 0; i < 80 && g.world.waiting; i++) { await new Promise((r) => setTimeout(r, 40)); all(); }
    g.player.visible = false; g.follow.first = true; g.free = true;
    const c = g.camera; c.fov = fov; c.updateProjectionMatrix(); c.position.set(x, g.terrain.at(x, z) + h, z); c.rotation.order = 'YXZ'; c.lookAt(tx, g.terrain.at(tx, tz) + th, tz);
    for (let i = 0; i < 24; i++) { g.gone = 0.1; g.render(); }
    await new Promise((r) => setTimeout(r, 120));
    return g.world.waiting;
  };
  window.hall = async (code, [u, v], [p, q], hour, fov) => {
    const g = game, s = g.stations.list.find((x) => JSON.stringify(x.codes ?? x.st?.codes ?? '').includes('"' + code + '"'));
    if (!s) return 'no station ' + code;
    if (g.travel.room !== s) { if (g.still) { g.still = false; g.free = false; } g.time = hour * 60; await g.travel.goDown(s, 0); await new Promise((r) => setTimeout(r, 900)); }
    const st = s.st, y = st.y + s.own.file.hall.y, w = (a, b) => [st.x + st.tx * a - st.tz * b, st.z + st.tz * a + st.tx * b];
    g.still = true; g.free = true; g.follow.first = true; g.player.visible = false;
    const c = g.camera, [x, z] = w(u, v), [tx, tz] = w(p, q);
    c.fov = fov; c.updateProjectionMatrix(); c.position.set(x, y + 1.7, z); c.rotation.order = 'YXZ'; c.lookAt(tx, y + 1.6, tz);
    for (let i = 0; i < 20; i++) { g.gone = 0.1; g.render(); }
    await new Promise((r) => setTimeout(r, 120));
    return '';
  };
  window.deck = async (code, [u, v], [p, q], part, hour, fov) => {
    const g = game, s = g.stations.list.find((x) => JSON.stringify(x.codes ?? x.st?.codes ?? '').includes('"' + code + '"'));
    if (!s) return 'no station ' + code;
    const { st, L } = s, hall = part === 'hall', pl = L.platforms[0], T = g.terrain, along = part === 'along' ? L.long : 1;
    const w = (a, b) => { const uu = hall ? a * L.hall.u : a * along, vv = hall ? (L.v0 + L.v1) / 2 + b * (L.v1 - L.v0) / 2 : (pl.a(uu) + pl.b(uu)) / 2 + b * (pl.b(uu) - pl.a(uu)) / 2; return [st.x + st.tx * uu - st.tz * vv, st.z + st.tz * uu + st.tx * vv]; };
    const y = st.y + (hall ? L.hall.y : 1.05), [x, z] = w(u, v), [tx, tz] = w(p, q);
    return outside([x, y + 1.65 - T.at(x, z), z], [tx, y + 1.3 - T.at(tx, tz), tz], hour, fov);
  };
  window.deep = async (code, [u, v], [p, q], fov) => {
    const g = game, s = g.stations.list.find((x) => JSON.stringify(x.codes ?? x.st?.codes ?? '').includes('"' + code + '"'));
    if (!s) return 'no station ' + code;
    g.choose = async () => 0;
    if (g.travel.room !== s) { if (g.still) { g.still = false; g.free = false; } g.time = 660; await g.travel.goDown(s, 0); await new Promise((r) => setTimeout(r, 1500)); }
    const { st, L } = s, pl = L.platforms[0], w = (a, b) => { const vv = (pl.a(a) + pl.b(a)) / 2 + b * (pl.b(a) - pl.a(a)) / 2; return [st.x + st.tx * a - st.tz * vv, st.z + st.tz * a + st.tx * vv]; };
    g.still = true; g.free = true; g.follow.first = true; g.player.visible = false;
    const c = g.camera, y = st.y + 1.05, [x, z] = w(u, v), [tx, tz] = w(p, q);
    c.fov = fov; c.updateProjectionMatrix(); c.position.set(x, y + 1.65, z); c.rotation.order = 'YXZ'; c.lookAt(tx, y + 1.5, tz);
    for (let i = 0; i < 20; i++) { g.gone = 0.1; g.render(); }
    await new Promise((r) => setTimeout(r, 120));
    return (s.name ?? '') + (g.travel.room === s ? '' : ' (not inside)');
  };
  const find = (code) => game.stations.list.find((x) => JSON.stringify(x.codes ?? x.st?.codes ?? '').includes('"' + code + '"'));
  window.near = async (code, i, d, hour, fov) => {
    const g = game, s = find(code); if (!s) return 'no station ' + code;
    const e = s.exits?.[i]; if (!e) return 'no exit ' + i;
    const T = g.terrain, c = Math.cos(e.out), q = Math.sin(e.out), x = e.sx + c * d - q * 3, z = e.sz + q * d + c * 3, tx = e.sx - c * 7, tz = e.sz - q * 7;
    return outside([x, 1.75, z], [tx, 3.4, tz], hour, fov);
  };
  window.over = async (code, [u, v, up], hour, fov) => {
    const g = game, s = find(code); if (!s) return 'no station ' + code;
    const { st, L } = s, T = g.terrain, uu = u * L.long, x = st.x + st.tx * uu - st.tz * v, z = st.z + st.tz * uu + st.tx * v;
    return outside([x, st.y + up - T.at(x, z), z], [st.x, st.y + 1 - T.at(st.x, st.z), st.z], hour, fov);
  };
  window.spot = async (code, [u, y, v], [p, r, q], hour, fov) => {
    const g = game, s = find(code); if (!s) return 'no station ' + code;
    const { st } = s, T = g.terrain, w = (a, b) => [st.x + st.tx * a - st.tz * b, st.z + st.tz * a + st.tx * b], [x, z] = w(u, v), [tx, tz] = w(p, q);
    return outside([x, st.y + y - T.at(x, z), z], [tx, st.y + r - T.at(tx, tz), tz], hour, fov);
  };
  window.dspot = async (code, [u, y, v], [p, r, q], fov) => {
    const g = game, s = find(code); if (!s) return 'no station ' + code;
    g.choose = async () => 0;
    if (g.travel.room !== s) { if (g.still) { g.still = false; g.free = false; } g.time = 660; await g.travel.goDown(s, 0); await new Promise((r) => setTimeout(r, 1500)); }
    const { st } = s, w = (a, b) => [st.x + st.tx * a - st.tz * b, st.z + st.tz * a + st.tx * b], [x, z] = w(u, v), [tx, tz] = w(p, q);
    g.still = true; g.free = true; g.follow.first = true; g.player.visible = false;
    const c = g.camera; c.fov = fov; c.updateProjectionMatrix(); c.position.set(x, st.y + y, z); c.rotation.order = 'YXZ'; c.lookAt(tx, st.y + r, tz);
    for (let i = 0; i < 20; i++) { g.gone = 0.1; g.render(); }
    await new Promise((r) => setTimeout(r, 120));
    return g.travel.room === s ? '' : ' (not inside)';
  };
  window.street = async (code, [u, v, h], hour, fov) => {
    const g = game, s = g.stations.list.find((x) => JSON.stringify(x.codes ?? x.st?.codes ?? '').includes('"' + code + '"'));
    if (!s) return 'no station ' + code;
    const { st } = s, T = g.terrain, x = st.x + st.tx * u - st.tz * v, z = st.z + st.tz * u + st.tx * v;
    return outside([x, h, z], [st.x, st.y + 1.5 - T.at(st.x, st.z), st.z], hour, fov);
  };
  window.within = async (code, exit, hour, turn = 0) => {
    const g = game; g.still = false; g.free = false; g.follow.first = true; g.time = hour * 60;
    const s = g.stations.list.find((q) => Object.values(q.codes ?? {}).includes(code)) ?? g.stations.list.find((q) => q.st && JSON.stringify(q.codes ?? q.st.codes ?? '').includes(code));
    if (!s) return 'no station ' + code;
    await g.travel.goDown(s, exit);
    await new Promise((r) => setTimeout(r, 900));
    g.follow.yaw += turn;
    await new Promise((r) => setTimeout(r, 500));
    return s.name + ' y ' + (g.player.y - s.st.y).toFixed(1);
  };`);
for (const place of places) {
  const views = VIEWS[place], cols = 3, w = 640, h = 400, sheet = createCanvas(cols * w, Math.ceil(views.length / cols) * h), g = sheet.getContext('2d');
  for (const [i, v] of views.entries()) {
    let note;
    if (v.hall) note = await run(`return hall('${v.hall}', ${JSON.stringify(v.from)}, ${JSON.stringify(v.to)}, ${v.hour ?? 11}, ${v.fov ?? 70})`);
    else if (v.deck) note = await run(`return deck('${v.deck}', ${JSON.stringify(v.from)}, ${JSON.stringify(v.to)}, '${v.part ?? 'hall'}', ${v.hour ?? 11}, ${v.fov ?? 70})`);
    else if (v.deep) note = await run(`return deep('${v.deep}', ${JSON.stringify(v.from)}, ${JSON.stringify(v.to)}, ${v.fov ?? 72})`);
    else if (v.near) note = await run(`return near('${v.near}', ${v.exit ?? 0}, ${v.d ?? 11}, ${v.hour ?? 11}, ${v.fov ?? 74})`);
    else if (v.over) note = await run(`return over('${v.over}', ${JSON.stringify(v.at ?? [-1, 62, 26])}, ${v.hour ?? 11}, ${v.fov ?? 58})`);
    else if (v.street) note = await run(`return street('${v.street}', ${JSON.stringify(v.at)}, ${v.hour ?? 11}, ${v.fov ?? 60})`);
    else if (v.spot) note = await run(`return spot('${v.spot}', ${JSON.stringify(v.from)}, ${JSON.stringify(v.to)}, ${v.hour ?? 11}, ${v.fov ?? 60})`);
    else if (v.dspot) note = await run(`return dspot('${v.dspot}', ${JSON.stringify(v.from)}, ${JSON.stringify(v.to)}, ${v.fov ?? 60})`);
    else if (v.in) note = await run(`return within('${v.in[0]}', ${v.in[1]}, ${v.hour ?? 11}, ${v.turn ?? 0})`);
    else {
      let to = v.to;
      if (v.head !== undefined) { const a = v.head * Math.PI / 180; to = [v.at[0] + Math.sin(a) * 20, null, v.at[2] - Math.cos(a) * 20]; }
      note = to[1] === null
        ? await run(`const T = game.terrain, y = T.at(${v.at[0]}, ${v.at[2]}) + ${v.at[1]} + ${Math.tan((v.pitch ?? 0) * Math.PI / 180) * 20} - T.at(${to[0]}, ${to[2]}); return outside(${JSON.stringify(v.at)}, [${to[0]}, y, ${to[2]}], ${v.hour ?? 11}, ${v.fov ?? 60})`)
        : await run(`return outside(${JSON.stringify(v.at)}, ${JSON.stringify(to)}, ${v.hour ?? 11}, ${v.fov ?? 60})`);
    }
    if (v.js) console.log(`   ${v.name}: ${await run(v.js)}`);
    const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 88 });
    if (shot.result?.data) {
      const file = path.join(out, `${place}-${String(i + 1).padStart(2, '0')}.jpg`);
      fs.writeFileSync(file, Buffer.from(shot.result.data, 'base64'));
      const first = await loadImage(file);
      g.drawImage(first, (i % cols) * w, Math.floor(i / cols) * h, w, h);
      if (v.twice) { // how much changes when the eye moves 6 mm
        await run(`game.camera.translateX(0.006); game.camera.translateY(0.002); for (let i = 0; i < 3; i++) { game.gone = 0.1; game.render(); } await new Promise((r) => setTimeout(r, 60));`);
        const again = await send('Page.captureScreenshot', { format: 'jpeg', quality: 88 }), c2 = createCanvas(960, 600), q = c2.getContext('2d'), box = [330, 180, 300, 240];
        q.drawImage(first, 0, 0); const A = q.getImageData(...box).data;
        q.drawImage(await loadImage(Buffer.from(again.result.data, 'base64')), 0, 0); const B = q.getImageData(...box).data;
        let much = 0; for (let k = 0; k < A.length; k += 4) if (Math.abs(A[k] - B[k]) + Math.abs(A[k + 1] - B[k + 1]) + Math.abs(A[k + 2] - B[k + 2]) > 60) much++;
        v.name = `${(much / (A.length / 400)).toFixed(1)}% ${v.name}`; console.log(`${place} ${i + 1} ${v.name}`);
      }
    }
    g.fillStyle = 'rgba(0,0,0,0.65)'; g.fillRect((i % cols) * w, Math.floor(i / cols) * h, w, 22);
    g.fillStyle = '#fff'; g.font = '15px Helvetica'; g.fillText(`${i + 1}. ${v.name}`, (i % cols) * w + 8, Math.floor(i / cols) * h + 16);
    if (note) console.log(`${place} ${i + 1} ${v.name}: ${note}`);
  }
  fs.writeFileSync(path.join(out, `sheet-${place}.jpg`), sheet.toBuffer('image/jpeg', 86));
}
console.log(`errors on the page: ${errors.length ? [...new Set(errors)].slice(0, 6).join('\n') : 'none'}`);
console.log(`done after ${((Date.now() - t0) / 1000).toFixed(1)} s`);
const closed = new Promise((done) => chrome.once('exit', done));
chrome.kill();
await Promise.race([closed, wait(4000)]);
fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
await site.close?.();
process.exit(0);
