// Imitates phones, tablets and computers in a hidden Chrome and runs "Check this device" on each of them.
// Nothing has to be installed but Chrome. It uses a new, empty browser profile and deletes it afterwards.
//
//   npm run build
//   npm run check:devices              all devices, about 12 minutes
//   npm run check:devices -- phone     only those with "phone" in the name
//
// The computer should do nothing else meanwhile, or the numbers are too low. Results: check-results/.
// CHROME=<path> names another Chrome or Chromium.

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { preview } from 'vite';

// points: how fast the processor is, counted like Google Lighthouse does: a middling laptop has about
// 3000, a good phone of 2019 800 to 1200, a very weak phone 100. Without points: as fast as this computer.
const DEVICES = [
  { name: 'good phone', w: 390, h: 844, dpr: 3, touch: true, points: 1200 },
  { name: 'cheap phone', w: 360, h: 640, dpr: 2, touch: true, points: 550 },
  { name: 'weak phone', w: 360, h: 640, dpr: 2, touch: true, points: 320 },
  { name: 'very weak phone', w: 360, h: 640, dpr: 1.5, touch: true, points: 110 },
  { name: 'tablet', w: 820, h: 1180, dpr: 2, touch: true, points: 1000 },
  { name: 'old laptop', w: 1366, h: 768, dpr: 1, points: 700 },
  { name: 'laptop', w: 1366, h: 768, dpr: 1 },
  { name: 'desktop', w: 1920, h: 1080, dpr: 1 },
];
const OUT = 'check-results';
const wish = process.argv[2]?.toLowerCase() ?? '';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

if (!fs.existsSync('dist/index.html')) {
  console.error('There is no finished site yet. Run "npm run build" first.');
  process.exit(1);
}

function findChrome() {
  const { env, platform } = process;
  if (env.CHROME) return env.CHROME;
  const list = platform === 'win32'
    ? [env.PROGRAMFILES, env['PROGRAMFILES(X86)'], env.LOCALAPPDATA].filter(Boolean).map((p) => path.join(p, 'Google/Chrome/Application/chrome.exe'))
    : platform === 'darwin'
      ? ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium']
      : (env.PATH ?? '').split(':').flatMap((p) => ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser'].map((n) => path.join(p, n)));
  return list.find((p) => fs.existsSync(p));
}

// ---------- the hidden browser ----------

const exe = findChrome();
if (!exe) {
  console.error('Chrome was not found. Set CHROME to the path of the program.');
  process.exit(1);
}
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'klang-valley-check-'));
const chrome = spawn(exe, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', '--disable-sync', '--mute-audio',
  '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', '--window-size=1368,912', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : []), 'about:blank'], { stdio: 'ignore' });

async function connect() {
  // Chrome writes down where it can be reached.
  for (let i = 0; i < 300; i++) {
    await wait(200);
    try {
      const port = fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0].trim();
      const page = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === 'page');
      const socket = new WebSocket(page.webSocketDebuggerUrl);
      await new Promise((ok, no) => {
        socket.onopen = ok;
        socket.onerror = no;
      });
      return socket;
    } catch {
      // not ready yet
    }
  }
  throw new Error('Chrome did not start.');
}

const socket = await connect();
const answers = new Map();
let count = 0;
socket.onmessage = (e) => {
  const m = JSON.parse(e.data);
  answers.get(m.id)?.(m.result ?? {});
  answers.delete(m.id);
};
const send = (method, params = {}) => new Promise((done) => {
  const id = ++count, timer = setTimeout(() => done({}), 30000);
  answers.set(id, (m) => {
    clearTimeout(timer);
    done(m);
  });
  socket.send(JSON.stringify({ id, method, params }));
});
const run = async (code) => (await send('Runtime.evaluate', { expression: `(async () => { ${code} })()`, awaitPromise: true, returnByValue: true })).result?.value;
const slow = (rate) => send('Emulation.setCPUThrottlingRate', { rate });

// ---------- how fast ----------

// The test of Lighthouse: puts texts together and copies lists.
const POINTS = `
  const rate = (job) => { const from = performance.now(); let n = 0; while (performance.now() - from < 400) { job(n); n++; } return n / (performance.now() - from) * 100; };
  const a = Array.from({ length: 1e5 }, (_, i) => i), b = a.slice();
  const texts = () => { let s = ''; for (let i = 0; i < 1e4; i++) s += 'a'; if (s.length === 1) throw s; };
  const copy = (n) => { const [p, q] = n % 2 ? [a, b] : [b, a]; for (let i = 0; i < p.length; i++) q[i] = p[i]; };
  rate(texts); rate(copy);
  return (rate(texts) + rate(copy)) / 2;`;

// Chrome can slow a page down, but by how much changes from day to day. So this looks for the setting
// that gives the wished points.
async function slowTo(points) {
  let rate = 1;
  await slow(1);
  let now = await run(POINTS);
  for (let i = 0; points && i < 5 && Math.abs(now / points - 1) > 0.12; i++) {
    rate = Math.min(40, Math.max(1, rate * (now / points)));
    await slow(rate);
    now = await run(POINTS);
    if (rate === 1) break; // this computer is not faster
  }
  return { rate, now };
}

// ---------- all devices ----------

const site = await preview({ logLevel: 'silent', preview: { host: '127.0.0.1', port: 4180 } });
const address = site.resolvedUrls.local[0];
fs.mkdirSync(OUT, { recursive: true });
await send('Page.enable');
const table = [];
for (const d of DEVICES.filter((x) => x.name.includes(wish))) {
  await slow(1);
  await send('Emulation.setDeviceMetricsOverride', { width: d.w, height: d.h, deviceScaleFactor: d.dpr, mobile: !!d.touch });
  await send('Emulation.setTouchEmulationEnabled', { enabled: !!d.touch, maxTouchPoints: 5 });
  await send('Page.navigate', { url: `${address}?2d` });
  await wait(1500);
  await run('localStorage.clear(); sessionStorage.clear();'); // a first visit every time
  const { rate, now } = await slowTo(d.points);
  process.stdout.write(`${d.name} (${Math.round(now)} points) … `);
  await send('Page.navigate', { url: `${address}?check&t=${Date.now()}` });
  let text;
  for (const from = Date.now(); !text && Date.now() - from < 240000;) {
    await wait(1500);
    text = await run('return window.lastCheck');
  }
  await slow(1);
  const file = path.join(OUT, d.name.replaceAll(' ', '-'));
  const picture = await send('Page.captureScreenshot', { format: 'jpeg', quality: 80 });
  if (picture.data) fs.writeFileSync(`${file}.jpg`, Buffer.from(picture.data, 'base64'));
  text ??= `NO RESULT. ${await run('return JSON.stringify({ ready: game.ready, light: game.lite, why: game.ui?.intro?.reason, check: game.ui?.check?.what?.textContent })')}`;
  fs.writeFileSync(`${file}.txt`, `${d.name}: ${d.w} x ${d.h} at ${d.dpr}, ${Math.round(now)} points (Chrome slowed down ${rate.toFixed(1)} times)\n\n${text}\n`);
  const [, verdict = text] = text.split('\n'), errors = text.includes('No errors') && !/picture [A-Z]/.test(text) ? 'none' : 'YES, see the file';
  console.log(verdict);
  table.push(`| ${d.name} | ${Math.round(now)} | ${verdict} | ${/Light version/.test(text) ? 'light version' : /Level (\w+)/.exec(text)?.[1] ?? '-'} | ${errors} |`);
}
const all = `| Device | Points | Result | Level | Errors |\n| --- | --- | --- | --- | --- |\n${table.join('\n')}\n`;
fs.writeFileSync(path.join(OUT, wish ? `table-${wish.replaceAll(' ', '-')}.md` : 'table.md'), all);
console.log(`\n${all}\nMore in the folder ${OUT}.`);

const closed = new Promise((done) => chrome.once('exit', done));
send('Browser.close');
await Promise.race([closed, wait(5000)]);
chrome.kill();
await wait(500);
try {
  fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 400 });
} catch {
  console.log(`The empty test profile could not be deleted: ${profile}`);
}
process.exit(0);
