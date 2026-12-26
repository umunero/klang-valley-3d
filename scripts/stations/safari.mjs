// The steps of job 8 in Safari: node safari.mjs <game folder with dist> <out folder>
// Opens the game in a test window of Safari, types a trip while the city loads, takes pictures, and runs "Check this device".
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const [game, out] = process.argv.slice(2), PORT = 5191, DRIVER = 4451, wait = (ms) => new Promise((r) => setTimeout(r, ms));
fs.mkdirSync(out, { recursive: true });
const { preview } = await import(pathToFileURL(path.join(game, 'node_modules/vite/dist/node/index.js')).href);
const site = await preview({ root: game, configFile: path.join(game, 'vite.config.js'), logLevel: 'warn', build: { outDir: path.join(game, 'dist') }, preview: { host: 'localhost', port: PORT, strictPort: true } });
const driver = spawn('safaridriver', ['-p', String(DRIVER)], { stdio: 'ignore' });
await wait(1500);
const sh = (cmd) => execFileSync('/bin/sh', ['-c', cmd], { encoding: 'utf8' }).trim();
const idle = () => Number(/"HIDIdleTime" = (\d+)/.exec(execFileSync('ioreg', ['-c', 'IOHIDSystem', '-r', '-d', '1'], { encoding: 'utf8' }))[1]) / 1e9;
const front = () => sh(`lsappinfo info "$(lsappinfo front)" | grep 'bundle path' | cut -d'"' -f2`);
for (let i = 0; i < 100 && idle() < 40; i++) await wait(5000); // the front of the screen belongs to whoever sits at the Mac
if (idle() < 40) { console.log('somebody uses the Mac: not tried'); process.exit(0); }
const was = front(), say = (...a) => console.log(new Date().toTimeString().slice(0, 8), ...a);
const ask = async (method, url, body) => {
  const r = await fetch(`http://127.0.0.1:${DRIVER}${url}`, { method, headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(200000) });
  const { value } = await r.json();
  if (value?.error) throw new Error(`${value.error}: ${value.message}`);
  return value;
};
let at;
const run = async (code) => { const t = JSON.parse(await ask('POST', `${at}/execute/async`, { script: `const done = arguments[arguments.length - 1]; (async () => { ${code}\n })().then((v) => JSON.stringify({ v }), (e) => JSON.stringify({ error: String(e && e.stack || e) })).then(done);`, args: [] })); if (t.error) throw new Error(t.error); return t.v; };
const shot = async (name) => fs.writeFileSync(path.join(out, `${name}.png`), Buffer.from(await ask('GET', `${at}/screenshot`), 'base64'));
try {
  say(`nobody at the keyboard for ${idle().toFixed(0)} s, in front: ${was}`);
  at = `/session/${(await ask('POST', '/session', { capabilities: { alwaysMatch: { browserName: 'safari', pageLoadStrategy: 'eager' } } })).sessionId}`;
  await ask('POST', `${at}/timeouts`, { script: 190000, pageLoad: 120000 });
  await ask('POST', `${at}/window/rect`, { x: 60, y: 60, width: 1366, height: 860 });

  // 1 and 2: open it, and type a trip while the city is loading.
  await ask('POST', `${at}/url`, { url: `http://localhost:${PORT}/` });
  const typed = await run(`
    const nap = (ms) => new Promise((r) => setTimeout(r, ms)), t0 = performance.now(), say = [], frames = [];
    window.kvErrors = []; addEventListener('error', (e) => kvErrors.push(String(e.message))); addEventListener('unhandledrejection', (e) => kvErrors.push(String(e.reason)));
    let last = performance.now(); window.kvFrames = frames;
    requestAnimationFrame(function tick() { const n = performance.now(); frames.push([Math.round(n), Math.round(n - last)]); last = n; if (!window.kvEnough) requestAnimationFrame(tick); });
    const seen = (s, re) => [...document.querySelectorAll(s)].find((e) => e.offsetParent && (!re || re.test(e.textContent)));
    for (let i = 0; i < 200 && !seen('button', /Show me how/); i++) await nap(20);
    const begun = performance.now(), painted = () => new Promise((r) => requestAnimationFrame(() => { const c = new MessageChannel(); c.port1.onmessage = () => r(performance.now()); c.port2.postMessage(0); }));
    const press = (e) => { const b = e.getBoundingClientRect(), o = { bubbles: true, cancelable: true, composed: true, clientX: b.left + b.width / 2, clientY: b.top + b.height / 2, pointerId: 9, pointerType: 'mouse', isPrimary: true, button: 0 }; e.dispatchEvent(new PointerEvent('pointerdown', o)); e.dispatchEvent(new PointerEvent('pointerup', o)); };
    const times = [], waits = [];
    const act = async (what, f) => { const a = performance.now(); f(); const b = await painted(); times.push([what, Math.round(b - a)]); };
    await act('Show me how', () => press(seen('button', /Show me how/)));
    const type = async (id, words) => {
      const input = seen('#' + id); input.focus(); let text = '';
      for (const c of words) { text += c; await act(text, () => { input.value = text; input.dispatchEvent(new Event('input', { bubbles: true })); }); await nap(60); }
      const list = document.getElementById(id + '-list'), w0 = performance.now();
      for (let i = 0; i < 400 && !list.querySelector('.kv-option'); i++) { await nap(25); input.dispatchEvent(new Event('input', { bubbles: true })); }
      waits.push([words, Math.round(performance.now() - w0)]);
      const first = list.querySelector('.kv-option')?.textContent ?? null;
      if (first) await act('choose ' + words, () => press(list.querySelector('.kv-option')));
      return first;
    };
    const a = await type('kv-learn-from', 'Masjid Jamek'), b = await type('kv-learn-to', 'Bukit Bintang');
    return { pageSeen: Math.round(begun), from: a, to: b, trip: seen('.kv-learn-trip')?.textContent, ways: document.querySelectorAll('.kv-learn-ways > *').length, slowest: times.sort((p, q) => q[1] - p[1]).slice(0, 6), waits, ready: !!window.game?.ready, now: Math.round(performance.now()) };`);
  say('typing while it loads', JSON.stringify(typed));
  await shot('1-lesson');

  // 3: the city. Leave the lesson when it is ready, look at the first picture and again after some seconds.
  const city = await run(`for (let i = 0; i < 900 && !(window.game && game.ready); i++) await new Promise((r) => setTimeout(r, 100)); const g = window.game; if (!g?.ready) return { reason: g?.ui?.intro?.reason, errors: kvErrors };
    return { readyAt: Math.round(performance.now()), level: g.level, worst: kvFrames.slice().sort((p, q) => q[1] - p[1]).slice(0, 8), errors: kvErrors };`);
  say('the city', JSON.stringify(city));
  await run(`const g = window.game; if (g.ui.intro.open) g.ui.intro.leave(); if (g.ui.current) g.ui.close(); g.input.unlock?.(); return 1`);
  await wait(300); await shot('2-first-picture');
  await wait(9000); await shot('3-after-9-seconds');
  say('after that', JSON.stringify(await run(`window.kvEnough = true; const late = kvFrames.filter((f) => f[0] > ${city.readyAt ?? 0}); return { frames: late.length, over50: late.filter((f) => f[1] > 50).length, worst: late.slice().sort((p, q) => q[1] - p[1]).slice(0, 6), hidden: document.hidden, focus: document.hasFocus(), spoilt: game.spoilt, errors: kvErrors, size: [innerWidth, innerHeight, devicePixelRatio] }`)));

  // 4: the check.
  await ask('POST', `${at}/url`, { url: `http://localhost:${PORT}/?check` });
  const check = await run(`const from = performance.now(); while (!window.lastCheck && performance.now() - from < 120000) await new Promise((r) => setTimeout(r, 250)); await new Promise((r) => setTimeout(r, 500)); return { text: window.lastCheck ?? null, stopped: window.game?.ui?.check?.stopped, jpg: [...document.querySelectorAll('.kv-check-shot canvas')].map((c) => c.toDataURL('image/jpeg', 0.9)) }`);
  check.jpg.forEach((d, i) => fs.writeFileSync(path.join(out, `4-check-${i + 1}.jpg`), Buffer.from(d.split(',')[1], 'base64')));
  fs.writeFileSync(path.join(out, 'check.txt'), String(check.text));
  say('the check', check.stopped ?? '', '\n' + check.text);
  await shot('5-result');
} catch (e) { say('FAILED', e.message.slice(0, 600)); }
finally {
  if (at) await ask('DELETE', at).catch(() => {});
  driver.kill(); await site.close();
  if (was && !/Safari/.test(was)) sh(`open ${JSON.stringify(was)}`);
  say(`in front again: ${front()}`);
  process.exit(0);
}
