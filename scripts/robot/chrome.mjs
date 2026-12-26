// A hidden Chrome with an empty profile, driven like scripts/check-devices.mjs does it. CHROME=<path> names another Chrome or Chromium.
// ANGLE=swiftshader draws without a graphics chip. That is slow: take level=lowest and small pictures.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// An empty folder in shots/ for the pictures of one run. What lay there is deleted, so only a plain name will do, no way to another folder.
export function emptyFolder(name = '') {
  if (!/^\w[\w -]*$/.test(name)) throw new Error(`"${name}" is no name for a folder. Take letters, numbers and -`);
  const dir = `shots/${name}`;
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  return dir;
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

export async function open({ w = 1366, h = 768, dpr = 1, touch = false, url, saved = {} }) {
  const exe = findChrome(), { ANGLE = process.platform === 'win32' ? 'd3d11' : '' } = process.env;
  if (!exe) throw new Error('Chrome was not found. Set CHROME to the path of the program.');
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'klang-valley-walk-'));
  const chrome = spawn(exe, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', '--disable-sync', '--mute-audio',
    '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', '--window-size=1368,912', ...(ANGLE ? [`--use-angle=${ANGLE}`] : []),
    // A computer in the cloud: no graphics chip, little shared memory, and the user is often root, for whom Chrome does not start with its sandbox. It only opens the game.
    ...(process.platform === 'linux' ? ['--disable-dev-shm-usage'] : []), ...(process.platform === 'linux' || ANGLE === 'swiftshader' ? ['--enable-unsafe-swiftshader'] : []), ...(process.getuid?.() === 0 ? ['--no-sandbox'] : []), 'about:blank'], { stdio: 'ignore' });
  let socket;
  for (let i = 0; i < 200 && !socket; i++) {
    await wait(150);
    try {
      const port = fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0].trim();
      const page = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === 'page');
      const s = new WebSocket(page.webSocketDebuggerUrl);
      await new Promise((ok, no) => ((s.onopen = ok), (s.onerror = no)));
      socket = s;
    } catch {}
  }
  if (!socket) throw new Error('Chrome did not start');
  const answers = new Map(), log = [];
  let count = 0;
  socket.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.method === 'Runtime.exceptionThrown') log.push('ERROR ' + (m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text));
    if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) log.push(m.params.type + ' ' + m.params.args.map((a) => a.value ?? a.description).join(' '));
    answers.get(m.id)?.(m);
    answers.delete(m.id);
  };
  const send = (method, params = {}, limit = 120000) => new Promise((ok, no) => {
    const id = ++count, timer = setTimeout(() => (answers.delete(id), no(new Error(`${method} took too long`))), limit);
    answers.set(id, (m) => (clearTimeout(timer), m.error ? no(new Error(`${method}: ${m.error.message}`)) : ok(m.result)));
    socket.send(JSON.stringify({ id, method, params }));
  });
  const run = async (code) => {
    const { result, exceptionDetails } = await send('Runtime.evaluate', { expression: `(async () => { ${code} })()`, awaitPromise: true, returnByValue: true, userGesture: true });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
    return result.value;
  };
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: dpr, mobile: touch });
  await send('Emulation.setTouchEmulationEnabled', { enabled: touch, maxTouchPoints: 5 });
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `localStorage.getItem('walk') || (localStorage.setItem('walk', 1), Object.entries(${JSON.stringify(saved)}).forEach(([k, v]) => localStorage.setItem(k, v)));` });
  await send('Page.navigate', { url });
  const shot = async (file, quality = 78) => {
    const { data } = await send('Page.captureScreenshot', { format: 'jpeg', quality });
    fs.writeFileSync(file, Buffer.from(data, 'base64'));
  };
  const KEYS = { KeyW: 87, KeyE: 69, KeyN: 78, Escape: 27, KeyV: 86 };
  const keyDown = (code) => send('Input.dispatchKeyEvent', { type: 'rawKeyDown', code, key: code.replace('Key', '').toLowerCase(), windowsVirtualKeyCode: KEYS[code] });
  const keyUp = (code) => send('Input.dispatchKeyEvent', { type: 'keyUp', code, key: code.replace('Key', '').toLowerCase(), windowsVirtualKeyCode: KEYS[code] });
  const finger = (type, points) => send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y, id = 1]) => ({ x, y, id })) });
  const close = async () => {
    const closed = new Promise((done) => chrome.once('exit', done));
    send('Browser.close', {}, 3000).catch(() => {});
    await Promise.race([closed, wait(5000)]);
    chrome.kill();
    await wait(400);
    try {
      fs.rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 400 });
    } catch {
      console.log('profile left:', profile);
    }
  };
  return { send, run, shot, keyDown, keyUp, finger, close, log, w, h, touch };
}

// Until the city is there; then "Start walking". gaveUp: without a graphics chip the game would ask in the middle of a walk whether it should go on so slowly.
export async function enter(page) {
  for (const from = Date.now(); ; ) {
    await wait(300);
    const state = await page.run(`return typeof game === 'undefined' ? null : { ready: game.ready, lite: game.lite, level: game.level, why: game.ui?.intro?.reason }`).catch(() => null);
    if (state?.ready) {
      if (state.lite) throw new Error('light version: ' + state.why);
      break;
    }
    if (Date.now() - from > 90000) throw new Error('not ready: ' + JSON.stringify(state));
  }
  await page.run(`const b = [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Start walking'); b.click(); game.gaveUp = true; await new Promise((r) => setTimeout(r, 1200));`);
  return page.run(`return { level: game.level, free: game.input.free, busy: game.busy }`);
}
