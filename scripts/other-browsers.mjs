// Opens the built game in Firefox, Chrome or a WebKitGTK browser, goes through job 8 of docs/NEXT.md and takes the same pictures in
// each, to compare them. Nothing is added to the game or to package.json.
//
//   npm run build
//   xvfb-run -a -s "-screen 0 1600x1000x24" env FIREFOX=/path/to/firefox node scripts/other-browsers.mjs firefox
//   node scripts/other-browsers.mjs chrome
//   xvfb-run -a -s "-screen 0 1600x1000x24" node scripts/other-browsers.mjs webkit      needs the Ubuntu package webkit2gtk-driver
//
//   --dist=dist   --out=check-results/<browser>   --only=start,check,views,flat,small   --behind (see below)
//
// Without a graphics chip Firefox draws only on a screen, also a virtual one (xvfb-run): its headless mode refuses WebGL2.
// Firefox from conda-forge (package "firefox") is an unchanged one. The results are pictures and report.json in --out: every line of
// the console, every program of the graphics chip that does not link, and the times. The speed means nothing where the processor draws.
// The pictures are taken right after a jump. One can then still lack a building, be darker than a moment later, or, on a busy computer,
// show the screen before. Take it again before calling it a difference. WebKitGTK's window does not get narrower than 447.
// --behind: tell the page that programs can be made in the background, as hidden.mjs does. Only then the game draws mirrors in stations.

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { findChrome } from './lib/chrome.mjs';

const words = process.argv.slice(2), options = Object.fromEntries(words.filter((w) => w.startsWith('--')).map((w) => w.slice(2).split('=')));
const browser = words.find((w) => !w.startsWith('--')) ?? 'firefox';
const dist = path.resolve(options.dist ?? 'dist'), out = path.resolve(options.out ?? `check-results/${browser}`);
const only = options.only?.split(',') ?? ['start', 'check', 'views', 'flat', 'small'];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Runs in the page before the game: keeps what goes to the console and every program that does not link.
const HOOK = `(() => {
  // Or a new page goes back to where the one before was.
  try { sessionStorage.removeItem('klang-valley-3d-place'); } catch {}
  const log = (window.__log = []), bad = (window.__bad = []), all = new Set();
  let linked = 0;
  const add = (kind, text) => log.length < 300 && log.push(kind + ': ' + String(text).slice(0, 2000));
  for (const kind of ['error', 'warn']) {
    const old = console[kind];
    console[kind] = (...list) => { add('console.' + kind, list.map((x) => x?.stack ?? x?.message ?? x).join(' ')); old.apply(console, list); };
  }
  addEventListener('error', (e) => add('error', e.error?.stack ?? e.message));
  addEventListener('unhandledrejection', (e) => add('rejection', e.reason?.stack ?? e.reason));
  addEventListener('webglcontextlost', () => add('webgl', 'context lost'), true);
  const gl = window.WebGL2RenderingContext?.prototype;
  if (gl) {
    const { linkProgram, deleteProgram } = gl;
    const look = (c, p) => {
      if (!all.delete(p) || c.isContextLost() || c.getProgramParameter(p, c.LINK_STATUS)) return;
      bad.push([c.getProgramInfoLog(p), ...(c.getAttachedShaders(p) ?? []).map((s) => c.getShaderInfoLog(s))].join(' | ').slice(0, 3000));
    };
    gl.linkProgram = function (p) { linked++; all.add(p); p.__gl = this; linkProgram.call(this, p); };
    gl.deleteProgram = function (p) { if (p) look(this, p); deleteProgram.call(this, p); };
    window.__programs = () => { for (const p of [...all]) look(p.__gl, p); return { linked, bad }; };
  }
  if (location.search.includes('behind') && gl) {
    const { getExtension, getProgramParameter } = gl, DONE = 0x91b1;
    gl.getExtension = function (n) { return n === 'KHR_parallel_shader_compile' ? { COMPLETION_STATUS_KHR: DONE } : getExtension.call(this, n); };
    gl.getProgramParameter = function (p, w) { return w === DONE || getProgramParameter.call(this, p, w); };
  }
})();`;

// ---------- the built game, with the hook in it ----------

const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', json: 'application/json', webmanifest: 'application/manifest+json', png: 'image/png', jpg: 'image/jpeg', svg: 'image/svg+xml', woff2: 'font/woff2', txt: 'text/plain' };

function serve() {
  const server = http.createServer((req, res) => {
    let file = path.join(dist, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (!file.startsWith(dist)) return res.writeHead(403).end();
    if (file.endsWith(path.sep) || file === dist) file = path.join(file, 'index.html');
    fs.readFile(file, (err, body) => {
      if (err) return res.writeHead(404).end();
      const type = TYPES[path.extname(file).slice(1)] ?? 'application/octet-stream';
      if (file.endsWith('.html')) body = String(body).replace('<head>', `<head><script>${HOOK}</script>`);
      res.writeHead(200, { 'content-type': type, 'cache-control': 'max-age=600' }).end(body);
    });
  });
  return new Promise((done) => server.listen(0, '127.0.0.1', () => done(server)));
}

// ---------- the three browsers ----------
// Each gives: go(url), run(fn, arg), shot(file), size(w, h), click(x, y), press(key), close(), lines (what the browser itself says).

function socket(url) {
  const ws = new WebSocket(url), waits = new Map();
  let id = 0, event = () => {};
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.method) event(m);
    waits.get(m.id)?.(m);
    waits.delete(m.id);
  };
  const send = (method, params = {}) => new Promise((done, no) => {
    waits.set(++id, (m) => (m.error ? no(new Error(`${method}: ${m.message ?? JSON.stringify(m.error)}`)) : done(m.result)));
    ws.send(JSON.stringify({ id, method, params }));
  });
  return new Promise((done, no) => {
    ws.onopen = () => done({ send, on: (fn) => (event = fn), close: () => ws.close() });
    ws.onerror = no;
    ws.onclose = () => waits.forEach((w) => w({ error: 'the browser is gone' }));
  });
}

// Waits until the program is really gone: until then it writes into its profile.
const ended = async (child) => {
  if (child.exitCode === null) await Promise.race([new Promise((done) => child.once('exit', done)), wait(8000)]);
  child.kill();
  await wait(1000);
};
const call = (fn, arg) => `(async () => JSON.stringify(await (${fn})(${JSON.stringify(arg ?? null)})) ?? 'null')()`;
const KEYS = { Enter: '\uE007', Escape: '\uE00C' };

async function firefox(profile, lines) {
  const exe = process.env.FIREFOX ?? 'firefox';
  const child = spawn(exe, ['--no-remote', '--profile', profile, '--remote-debugging-port', '0', 'about:blank'], { stdio: ['ignore', 'pipe', 'pipe'] });
  let said = '';
  const url = await new Promise((done, no) => {
    for (const stream of [child.stdout, child.stderr]) {
      stream.on('data', (d) => {
        said += d;
        // Warnings of the browser about the page, those of WebGL among them, come only this way.
        for (const l of String(d).split('\n')) if (/^(JavaScript (warning|error)): (http|,)/.test(l)) lines.push(l);
        const m = said.match(/BiDi listening on (ws:\S+)/);
        if (m) done(m[1]);
      });
    }
    child.on('error', no);
    setTimeout(() => no(new Error(`Firefox did not start.\n${said}`)), 60000);
  });
  const s = await socket(`${url}/session`);
  const { capabilities } = await s.send('session.new', { capabilities: {} });
  s.on((m) => {
    const p = m.params;
    // What the page itself writes, the hook has already. Here: what helpers in the background say, and errors of the browser.
    if (m.method === 'log.entryAdded' && ['warn', 'error'].includes(p.level) && (p.type === 'javascript' || p.source?.context === undefined)) lines.push(`${p.type} ${p.level}: ${p.text}`);
  });
  await s.send('session.subscribe', { events: ['log.entryAdded'] });
  const context = (await s.send('browsingContext.getTree')).contexts[0].context;
  const act = (actions) => s.send('input.performActions', { context, actions: [actions] });
  return {
    version: `${capabilities.browserName} ${capabilities.browserVersion}`,
    go: (to) => s.send('browsingContext.navigate', { context, url: to, wait: 'interactive' }),
    run: async (fn, arg) => {
      const r = await s.send('script.evaluate', { expression: call(fn, arg), target: { context }, awaitPromise: true });
      if (r.type === 'exception') throw new Error(r.exceptionDetails.text);
      return JSON.parse(r.result.value);
    },
    shot: async (file) => fs.writeFileSync(file, Buffer.from((await s.send('browsingContext.captureScreenshot', { context })).data, 'base64')),
    size: (width, height) => s.send('browsingContext.setViewport', { context, viewport: { width, height } }),
    click: (x, y) => act({ type: 'pointer', id: 'mouse', actions: [{ type: 'pointerMove', x: Math.round(x), y: Math.round(y) }, { type: 'pointerDown', button: 0 }, { type: 'pointerUp', button: 0 }] }),
    press: (key) => act({ type: 'key', id: 'keys', actions: [{ type: 'keyDown', value: KEYS[key] ?? key }, { type: 'keyUp', value: KEYS[key] ?? key }] }),
    close: async () => {
      await s.send('browser.close').catch(() => {});
      await ended(child);
    },
  };
}

async function chrome(profile, lines) {
  const child = spawn(findChrome(), [
    '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', '--disable-sync', '--mute-audio',
    '--ignore-gpu-blocklist', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : []), 'about:blank',
  ], { stdio: 'ignore' });
  let page;
  for (let i = 0; i < 200 && !page; i++) {
    await wait(200);
    try {
      const port = fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0];
      page = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === 'page');
    } catch {
      // not ready yet
    }
  }
  const s = await socket(page.webSocketDebuggerUrl);
  s.on((m) => {
    if (m.method === 'Log.entryAdded' && ['warning', 'error'].includes(m.params.entry.level)) lines.push(`${m.params.entry.source} ${m.params.entry.level}: ${m.params.entry.text}`);
  });
  for (const part of ['Runtime', 'Page', 'Log']) await s.send(`${part}.enable`);
  const size = (width, height) => s.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  return {
    version: (await s.send('Browser.getVersion')).product,
    go: (url) => s.send('Page.navigate', { url }),
    run: async (fn, arg) => {
      const r = await s.send('Runtime.evaluate', { expression: call(fn, arg), awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
      return JSON.parse(r.result.value);
    },
    shot: async (file) => fs.writeFileSync(file, Buffer.from((await s.send('Page.captureScreenshot')).data, 'base64')),
    size,
    click: async (x, y) => {
      for (const type of ['mousePressed', 'mouseReleased']) await s.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
    },
    press: async (key) => {
      const named = { Enter: 13, Escape: 27 }[key];
      await s.send('Input.dispatchKeyEvent', { type: 'keyDown', key, code: named ? key : undefined, windowsVirtualKeyCode: named, text: key === 'Enter' ? '\r' : named ? undefined : key });
      await s.send('Input.dispatchKeyEvent', { type: 'keyUp', key, code: named ? key : undefined, windowsVirtualKeyCode: named });
    },
    close: async () => {
      await s.send('Browser.close').catch(() => {});
      await ended(child);
    },
  };
}

async function webkit(profile, lines) {
  const port = 4600 + Math.floor(Math.random() * 300);
  const child = spawn(process.env.WEBKITDRIVER ?? 'WebKitWebDriver', [`--port=${port}`], { stdio: ['ignore', 'pipe', 'pipe'] });
  for (const stream of [child.stdout, child.stderr]) stream.on('data', (d) => lines.push(`driver: ${String(d).trim()}`));
  const ask = async (method, at, body) => {
    const r = await fetch(`http://127.0.0.1:${port}${at}`, { method, body: body && JSON.stringify(body) }), { value } = await r.json();
    if (!r.ok) throw new Error(`${at}: ${value?.message}`);
    return value;
  };
  for (let i = 0; i < 100 && !(await ask('GET', '/status').catch(() => null)); i++) await wait(200);
  const browserOptions = { args: ['--automation', ...(process.env.WEBKITARGS?.split(' ') ?? [])], ...(process.env.WEBKITBROWSER && { binary: process.env.WEBKITBROWSER }) };
  const { sessionId, capabilities } = await ask('POST', '/session', { capabilities: { alwaysMatch: { 'webkitgtk:browserOptions': browserOptions } } });
  const at = `/session/${sessionId}`;
  await ask('POST', `${at}/timeouts`, { script: 1800000, pageLoad: 300000 });
  const act = (actions) => ask('POST', `${at}/actions`, { actions: [actions] });
  return {
    version: `WebKitGTK ${capabilities.browserName} ${capabilities.browserVersion}`,
    go: (url) => ask('POST', `${at}/url`, { url }),
    run: async (fn, arg) => JSON.parse(await ask('POST', `${at}/execute/async`, { script: `const done = arguments[0]; ${call(fn, arg)}.then(done, (e) => done(JSON.stringify({ failed: String(e) })))`, args: [] })),
    shot: async (file) => fs.writeFileSync(file, Buffer.from(await ask('GET', `${at}/screenshot`), 'base64')),
    size: async (width, height) => {
      await ask('POST', `${at}/window/rect`, { width, height });
      const [w, h] = await (async () => JSON.parse(await ask('POST', `${at}/execute/sync`, { script: 'return JSON.stringify([innerWidth, innerHeight])', args: [] })))();
      if (w !== width || h !== height) await ask('POST', `${at}/window/rect`, { width: 2 * width - w, height: 2 * height - h });
    },
    click: (x, y) => act({ type: 'pointer', id: 'mouse', actions: [{ type: 'pointerMove', x: Math.round(x), y: Math.round(y) }, { type: 'pointerDown', button: 0 }, { type: 'pointerUp', button: 0 }] }),
    press: (key) => act({ type: 'key', id: 'keys', actions: [{ type: 'keyDown', value: KEYS[key] ?? key }, { type: 'keyUp', value: KEYS[key] ?? key }] }),
    close: async () => {
      await ask('DELETE', at).catch(() => {});
      child.kill();
    },
  };
}

// ---------- what runs in the page ----------

const ready = () => !!(window.game?.ui?.intro && (window.game.lite || (window.game.ready && window.game.ui.intro.ready)));
const centre = (selector) => {
  const node = [...document.querySelectorAll(selector)].find((n) => n.getClientRects().length);
  if (!node) return null;
  const r = node.getBoundingClientRect();
  return [r.x + r.width / 2, r.y + r.height / 2];
};

// Watches how long the page stands still, and how long a key takes until the next picture.
const watch = () => {
  const w = (window.__watch = { gap: 0, keys: [] });
  let last = performance.now();
  const tick = (now) => {
    w.gap = Math.max(w.gap, now - last);
    last = now;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  addEventListener('input', () => {
    const from = performance.now();
    requestAnimationFrame(() => setTimeout(() => w.keys.push(Math.round(performance.now() - from))));
  }, true);
};

// The game stands still from here on, so that two browsers can draw the same picture.
const freeze = async ({ hour }) => {
  const { game } = window, { input } = game;
  game.ui.intro.begin();
  game.still = true;
  game.clock = 100; // the clouds in the same place in every run
  if (game.network) game.network.clock = 9 * 3600;
  Object.assign(game.pace, { draw: 0, work: 0 });
  game.adapt();
  game.time = hour * 60;
  input.free = true;
  input.move = () => ({ x: 0, y: 0 });
  input.holds = input.hit = () => false;
  document.querySelector('#view').style.visibility = '';
};

// Builds what is around a station or a place.
const build = async ({ x, z, code }) => {
  const { game } = window, { stations, tracks, landmarks, world } = game;
  const s = code && stations.list.find((q) => Object.values(q.st.codes).includes(code));
  if (s) ({ x, z } = s.st);
  for (let i = 0; i < 300 && !(i > 3 && !world.waiting && (!s || s.inner?.ready)); i++) {
    for (let k = 0; k < 10; k++) {
      for (const part of [world, tracks, stations, landmarks]) part.update(x, z);
      if (s) stations.need(s);
      world.chores.run(20);
    }
    await new Promise((r) => setTimeout(r, 0));
  }
  // How much of the sky each map tile sees is worked out for one tile a picture. Without this the first pictures have black shade.
  while (world.light?.todo.length) world.light.look(world.light.todo.shift());
  for (let i = 0; i < 40 && s && !s.own?.dress; i++) await new Promise((r) => setTimeout(r, 50));
  await s?.own?.dress;
  return s && [s.st.x, s.st.z];
};

const draw = async () => {
  const { game } = window;
  for (let i = 0; i < 100 && game.busy; i++) await new Promise((r) => setTimeout(r, 100));
  // The small map stands still with the game. In a new page it would be black.
  for (let k = 0; k < 10; k++) {
    game.ui.minimap.update(0.5);
    await new Promise((r) => setTimeout(r, 50));
  }
  for (let k = 0; k < 4; k++) {
    game.gone = 0.3;
    game.render();
  }
  // Or the picture that is taken is still the one before.
  for (let k = 0; k < 2; k++) await new Promise((r) => requestAnimationFrame(r));
};

// Inside a station: at u along the platforms and v across them, `up` metres over the lower rails, looking at (tu, tv).
const inStation = async ({ code, up, u, v, tu, tv, th = 1.6 }) => {
  const { game } = window, { player, stations, travel, world, follow } = game;
  const s = stations.list.find((q) => Object.values(q.st.codes).includes(code)), { st } = s;
  const place = (a, b) => [st.x + st.tx * a - st.tz * b, st.z + st.tz * a + st.tx * b];
  const [x, z] = place(u, v), [tx, tz] = place(tu, tv), under = s.kind === 'under';
  world.underground = under;
  travel.room = under ? s : null;
  travel.inside = under ? 1 : 0;
  player.visible = true;
  player.place(x, st.y + up, z, Math.atan2(tz - z, tx - x));
  for (let k = 0; k < 24; k++) {
    follow.yaw = Math.atan2(player.x - tx, player.z - tz);
    follow.pitch = Math.atan2(th - 1.6, Math.hypot(tx - player.x, tz - player.z) || 1);
    follow.first = true;
    game.update(1 / 30);
    world.chores.run(20);
  }
};

// In a street, looking where the place of the start screen looks.
const atPlace = async ({ name }) => {
  const { game } = window;
  game.quick = true;
  const places = [{ name: 'KLCC', x: 197, z: 183, turn: -2.418, pitch: 0.22 }, { name: 'Bukit Bintang', x: -60, z: 1270, turn: 0, pitch: 0.1 }, { name: 'KL Sentral', station: 'KJ15', x: -2783, z: 2628, turn: 0, pitch: 0.1 }];
  await game.go(places.find((p) => p.name === name));
  for (let k = 0; k < 40; k++) {
    game.update(1 / 30);
    game.world.chores.run(20);
    await new Promise((r) => setTimeout(r, 0));
  }
  while (game.world.light?.todo.length) game.world.light.look(game.world.light.todo.shift()); // see build()
};

// The avatar from near: the camera stands before it (front) or beside it, this far away.
const avatar = async ({ away, high, aim, side }) => {
  const { game } = window, { player, camera, follow } = game;
  for (let k = 0; k < 10; k++) game.update(1 / 30);
  const a = (player.turn ?? player.facing ?? 0) + side;
  camera.position.set(player.x + Math.cos(a) * away, player.y + high, player.z + Math.sin(a) * away);
  camera.lookAt(player.x, player.y + aim, player.z);
  camera.fov = 45;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
  return follow.first;
};

// Into a train of this line that stands at this station. It leaves a moment later.
const intoTrain = async ({ id, code, kind, ride }) => {
  const { game } = window, { network, trains, travel, stations, world, camera, player } = game;
  const line = network.lines.find((l) => l.id === id), s = stations.list.find((q) => Object.values(q.st.codes).includes(code));
  let t = null;
  for (let clock = 8 * 3600; !t && clock < 14 * 3600; clock += 4) {
    network.clock = clock;
    for (let k = kind; k < line.count && !t; k += 2) {
      const at = network.train(line, k, {});
      if (at.stop?.station === s.st && at.doors > 0.99) t = at;
    }
  }
  if (!t) return 'no train';
  const clock = network.clock, q = trains.car(line, t, ride === 'outside' ? line.cars - 1 : 1, {});
  // First onto the platform, so that the train is there.
  const side = t.stop.side, out = line.width / 2 + 1.55, half = line.carLen / 2;
  const at = (lx, lz) => [q.x + q.c * lx - q.s * lz, q.z + q.s * lx + q.c * lz];
  world.underground = false;
  travel.room = null;
  travel.inside = 0;
  const [px, pz] = at(half - 9, side * out);
  player.place(px, q.y + 1.05, pz, q.turn);
  for (let k = 0; k < 20; k++) {
    network.clock = clock;
    game.update(1 / 30);
    world.chores.run(20);
  }
  if (ride === 'outside') {
    const [ex, ez] = at(half + 3, side * out), [tx, tz] = at(half - 3.5, 0);
    camera.position.set(ex, q.y + 2.7, ez);
    camera.rotation.set(Math.atan2(-0.55, Math.hypot(tx - ex, tz - ez)), Math.atan2(ex - tx, ez - tz), 0, 'YXZ');
    camera.fov = 62;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
    player.visible = false;
    for (let k = 0; k < 2; k++) {
      network.clock = clock;
      trains.update(camera);
    }
    return 'outside';
  }
  player.visible = true;
  const train = trains.standing(t.stop.edge);
  if (!train) throw new Error('the train is not drawn');
  travel.start(train, q.x, q.z);
  for (let k = 0; k < 30; k++) {
    network.clock = clock;
    game.update(1 / 30);
    world.chores.run(20);
  }
  return 'inside';
};

const outside = () => {
  const off = [];
  for (const n of document.querySelectorAll('button, input, h1, h2')) {
    if (!n.getClientRects().length) continue;
    const r = n.getBoundingClientRect();
    if (r.left < -1 || r.right > innerWidth + 1) off.push(`${n.className || n.tagName} ${Math.round(r.left)}..${Math.round(r.right)}`);
  }
  return { width: innerWidth, height: innerHeight, scroll: document.documentElement.scrollWidth, off: off.slice(0, 10) };
};

// ---------- the tour ----------

fs.mkdirSync(out, { recursive: true });
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'klang-valley-browser-'));
const server = await serve(), lines = [], report = { browser, steps: {}, pictures: [], lines };
const base = `http://127.0.0.1:${server.address().port}/`, more = 'behind' in options ? '&behind' : '';
const open = await { firefox, chrome, webkit }[browser](profile, lines);
report.version = open.version;

const save = () => fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 1));
const until = async (fn, arg, seconds, what) => {
  for (const from = Date.now(); Date.now() - from < seconds * 1000; await wait(250)) {
    const found = await open.run(fn, arg).catch(() => null);
    if (found) return found;
  }
  throw new Error(`Waited ${seconds} s for ${what}.`);
};
const picture = async (name) => {
  await open.shot(path.join(out, `${name}.png`));
  report.pictures.push(name);
  console.log('picture', name);
};
// What the page has said, and its programs. Before every new page, or it is lost.
const collect = async (where) => {
  const found = await open.run(() => ({ log: window.__log, programs: window.__programs?.() }));
  report.steps[where] = { ...report.steps[where], ...found };
};
const visit = async (query) => {
  await open.go(`${base}${query}${more}`);
  await until(() => !!window.__log && document.readyState !== 'loading', null, 60, 'the page');
};
const click = async (selector) => {
  const at = await until(centre, selector, 60, selector);
  await open.click(...at);
};
const type = async (text) => {
  for (const key of text) await open.press(key);
};

// The trip typed into From and To.
const trip = async () => {
  await click('.kv-start-field');
  await until(() => document.activeElement?.tagName === 'INPUT', null, 30, 'the field');
  // Enter only takes a name that is offered, and the names come a moment after the page.
  for (const name of ['KL Sentral', 'Bukit Bintang']) {
    await type(name);
    await until(centre, '.kv-option', 60, `an offer for ${name}`);
    await open.press('Enter');
  }
  return until(() => document.querySelectorAll('.kv-learn-list li').length, null, 30, 'the steps of the trip');
};

const step = async (name, job) => {
  if (!only.includes(name)) return;
  console.log('step', name);
  try {
    await job();
  } catch (err) {
    report.steps[name] = { ...report.steps[name], failed: err.message };
    console.log('FAILED', name, err.message);
    await picture(`failed-${name}`).catch(() => {});
  }
  save();
};

try {
  await open.size(1024, 640);
  // Without ?3d a browser that draws with the processor gets the light version.
  await step('start', async () => {
    await visit('');
    await until(ready, null, 300, 'the first page');
    report.steps.plain = await open.run(() => ({ lite: window.game.lite, why: window.game.ui.intro.reason ?? null }));
    await picture('start-without-3d');
    await open.run(() => localStorage.clear());

    await visit('?3d');
    await until(() => !!document.querySelector('.kv-start-field'), null, 60, 'the start screen');
    await open.run(watch);
    const loading = await open.run(() => !window.game.ready);
    const steps = await trip();
    const typed = await open.run(() => ({ keys: window.__watch.keys, stillLoading: !window.game.ready }));
    await picture('trip-while-loading');
    await open.press('Escape');
    await until(ready, null, 600, 'the city');
    await wait(1500);
    report.steps.first = { loading, steps, ...typed, ...(await open.run(() => ({ longestGap: Math.round(window.__watch.gap), readyAfter: Math.round(window.game.ui.intro.readyAt), lite: window.game.lite, level: window.game.level, spoilt: window.game.spoilt, gl: (() => { const g = window.game.renderer.getContext(); return { renderer: g.getParameter(g.RENDERER), behind: !!g.getExtension('KHR_parallel_shader_compile'), clip: !!g.getExtension('EXT_clip_control'), agent: navigator.userAgent }; })() }))) };
    await picture('first-view');
    await collect('first');

    await visit('?3d');
    await until(ready, null, 600, 'the city again');
    report.steps.second = await open.run(() => ({ readyAfter: Math.round(window.game.ui.intro.readyAt), lite: window.game.lite }));
    await wait(1500);
    await picture('second-visit');
    await collect('second');
  });

  await step('check', async () => {
    await visit('?3d&check');
    await until(() => !!window.lastCheck, null, 900, 'the check');
    report.steps.check = { text: await open.run(() => window.lastCheck) };
    await wait(1000);
    await picture('check');
    await collect('check');
  });

  await step('views', async () => {
    await visit('?3d');
    await open.run(() => localStorage.setItem('klang-valley-3d', '{"level":"medium"}'));
    await visit('?3d');
    await until(ready, null, 600, 'the city');
    const shots = report.steps.views = { failed: [] };
    // Once as somebody sees it who walks, with the little map.
    await click('.kv-start-city .kv-start-go');
    await wait(6000);
    await picture('walking');
    const take = async (name, ...jobs) => {
      try {
        for (const [job, arg] of jobs) {
          const said = await open.run(job, arg);
          if (said === 'no train') throw new Error(said);
        }
        await open.run(draw);
        await picture(name);
      } catch (err) {
        shots.failed.push(`${name}: ${err.message}`);
        console.log('FAILED', name, err.message);
      }
      save();
    };
    for (const [when, hour] of [['day', 11], ['night', 23]]) {
      const still = [freeze, { hour }];
      await take(`klcc-${when}`, still, [atPlace, { name: 'KLCC' }]);
      await take(`avatar-front-${when}`, still, [avatar, { away: 1.5, high: 1.2, aim: 1, side: 0.25 }]);
      await take(`avatar-shirt-${when}`, still, [avatar, { away: 0.8, high: 1.15, aim: 1.05, side: -0.4 }]);
      await take(`bintang-street-${when}`, still, [atPlace, { name: 'Bukit Bintang' }]);
      await take(`sentral-${when}`, still, [atPlace, { name: 'KL Sentral' }]);
      await take(`station-hall-${when}`, still, [build, { code: 'KG18A' }], [inStation, { code: 'KG18A', up: 21, u: 26, v: -3.4, tu: 50, tv: -4, th: 1.4 }]);
      await take(`station-platform-${when}`, still, [build, { code: 'KG18A' }], [inStation, { code: 'KG18A', up: 14.55, u: 30, v: -4, tu: -10, tv: -4.6, th: 1.5 }]);
      await take(`station-raised-${when}`, still, [build, { code: 'KG22' }], [inStation, { code: 'KG22', up: 1.05, u: 0, v: 0, tu: 30, tv: 0, th: 1.4 }]);
      for (const [name, id, code, kind] of [['lrt-kj-new', 'KJ', 'KJ16', 1], ['lrt-kj-old', 'KJ', 'KJ16', 0], ['klia-new', 'KT', 'KT4', 1], ['mrt', 'KG', 'KG22', 0], ['monorail', 'MR', 'MR6', 0]]) {
        await take(`train-${name}-${when}`, still, [build, { code }], [intoTrain, { id, code, kind, ride: 'outside' }]);
      }
      for (const [name, id, code] of [['lrt', 'KJ', 'KJ16'], ['mrt', 'KG', 'KG22'], ['monorail', 'MR', 'MR6']]) {
        // A new page: somebody who sits in a train does not go anywhere else by placing.
        await visit('?3d');
        await until(ready, null, 600, 'the city');
        await take(`inside-${name}-${when}`, still, [build, { code }], [intoTrain, { id, code, kind: 0, ride: 'inside' }]);
      }
    }
    await collect('views');
  });

  await step('flat', async () => {
    await visit('?2d');
    await until(ready, null, 120, 'the light version');
    await picture('flat-start');
    report.steps.flat = { steps: await trip() };
    await picture('flat-trip');
    await open.press('Escape');
    await open.run(() => window.game.ui.open('map'));
    await wait(3000);
    await picture('flat-map');
    await collect('flat');
  });

  await step('small', async () => {
    await open.size(320, 568);
    const small = report.steps.small = {};
    await visit('?3d');
    await until(ready, null, 600, 'the city');
    small.start = await open.run(outside);
    await picture('small-start');
    await trip();
    small.trip = await open.run(outside);
    await picture('small-trip');
    await open.press('Escape');
    for (const screen of ['map', 'settings']) {
      await open.run((s) => window.game.ui.open(s), screen);
      await wait(6000); // where the processor draws, a new screen can take seconds to show
      small[screen] = await open.run(outside);
      await picture(`small-${screen}`);
      await open.press('Escape');
    }
    await open.run(freeze, { hour: 11 });
    await open.run(draw);
    await wait(6000);
    await picture('small-walking');
    await collect('small');
  });
} finally {
  save();
  await open.close();
  server.close();
  await wait(500);
  fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
}
process.exit(0);
