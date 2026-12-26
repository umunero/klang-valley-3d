// Takes pictures of the first pages of the game, before the city, in a hidden Chrome (CHROME=<path of the program>).
// node startpage.mjs <folder of the game, built> <folder for the pictures> <port> <level>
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
const address = site.resolvedUrls.local[0], t0 = Date.now(), shots = [];
await send('Page.enable'); await send('Runtime.enable');
const snap = async (name) => { const s = await send('Page.captureScreenshot', { format: 'jpeg', quality: 88 }); if (s.result?.data) shots.push([s.result.data, name]); };
for (const [w, h, name] of [[320, 568, '320 x 568'], [390, 844, '390 x 844']]) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: true });
  await send('Page.navigate', { url: `${address}?2d` }); await wait(900);
  await run(`localStorage.clear()`);
  await send('Page.navigate', { url: `${address}?3d` }); for (let i = 0; i < 60; i++) { await wait(250); if (await run(`return !!document.querySelector('.kv-start-go:not(.kv-btn--main):not(:disabled)')`) === true) break; } await wait(900);
  const wide = await run(`return document.documentElement.scrollWidth + ' of ' + innerWidth`);
  await snap(`${name}: start`);
  await run(`document.querySelector('.kv-start-field').click(); await new Promise((r) => setTimeout(r, 500));`);
  const inputs = await run(`return [...document.querySelectorAll('input.kv-field')].filter((i) => i.offsetParent).map((i) => i.id).join(' | ')`);
  for (const [k, text] of [[0, 'Muzium Negara'], [1, 'KLCC']]) {
    await run(`const i = [...document.querySelectorAll('input.kv-field')].filter((i) => i.offsetParent)[${k}]; i.focus(); i.value = '${text}'; i.dispatchEvent(new Event('input', { bubbles: true }));`); await wait(350);
    if (k === 1) await snap(`${name}: typing KLCC`);
    await run(`const i = [...document.querySelectorAll('input.kv-field')].filter((i) => i.offsetParent)[${k}]; i.dispatchEvent(new KeyboardEvent('keydown', { code: 'Enter', key: 'Enter', bubbles: true })); i.blur();`); await wait(450);
  }
  await wait(700);
  await snap(`${name}: the lesson`);
  const lesson = await run(`return document.body.innerText.replace(/\\s+/g, ' ').slice(0, 900)`);
  console.log('LESSON', lesson);
  const over = await run(`return [...document.querySelectorAll('*')].filter((e) => e.offsetParent && e.getBoundingClientRect().right > innerWidth + 1 && getComputedStyle(e).overflowX === 'visible' && e.children.length === 0 && e.textContent.trim()).slice(0, 5).map((e) => e.className + ':' + e.textContent.trim().slice(0, 30)).join(' | ')`);
  console.log('wider than the screen:', over || 'nothing');
  console.log(name, 'width', wide, '| fields:', inputs, '| text:', String(await run(`return document.body.innerText.replace(/\\s+/g, ' ').slice(0, 420)`)));
}
const H2 = 760, wide = shots.length * 380, sheet = createCanvas(wide, H2), g = sheet.getContext('2d'); g.fillStyle = '#222'; g.fillRect(0, 0, wide, H2);
for (const [i, [data, name]] of shots.entries()) { const im = await loadImage(Buffer.from(data, 'base64')), s = Math.min(370 / im.width, 730 / im.height); g.drawImage(im, i * 380 + 4, 26, im.width * s, im.height * s); g.fillStyle = '#fff'; g.font = '15px Helvetica'; g.fillText(name, i * 380 + 6, 18); }
fs.writeFileSync(path.join(out, 'sheet-start.jpg'), sheet.toBuffer('image/jpeg', 86));
console.log(`errors on the page: ${errors.length ? [...new Set(errors)].slice(0, 6).join('\n') : 'none'}`);
console.log(`done after ${((Date.now() - t0) / 1000).toFixed(1)} s`);
const closed = new Promise((done) => chrome.once('exit', done));
chrome.kill();
await Promise.race([closed, wait(4000)]);
fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
await site.close?.();
process.exit(0);
