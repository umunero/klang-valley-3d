// The game in a hidden Chrome, for the tools that take pictures. Nothing has to be built before.
//
//   const page = await openGame({ level: 'medium', w: 620, h: 388 });
//   await page.run((n) => window.game.clock + n, 5);   // the function runs in the page
//   await page.close();
//
// openPage({ address: 'dev/fleet.html?road', ready: () => !!window.ready }) opens another page of the project.
//
// The machines of Claude in the cloud have no graphics chip. There the processor draws, and everything takes longer.
// SOFTWARE=1 does the same on any computer.

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { findChrome } from './chrome.mjs';

const { platform, env } = process;
const software = !!env.SOFTWARE || (platform === 'linux' && !fs.existsSync('/dev/dri')); // where Linux keeps its graphics chips
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const GONE = 'Chrome is gone.';

const flags = (profile) => [
  '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', '--disable-sync', '--mute-audio',
  '--ignore-gpu-blocklist',
  ...(software ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--enable-gpu', ...(platform === 'win32' ? ['--use-angle=d3d11'] : [])]),
  ...(platform === 'linux' ? ['--disable-dev-shm-usage'] : []),
  ...(process.getuid?.() === 0 ? ['--no-sandbox'] : []), // Chrome does not start for "root" without it
  'about:blank',
];

// Without a graphics chip Chrome cannot make programs in the background, and then the game leaves out what needs that, such as the
// mirrors in the floor of a station. For a picture nobody minds the waiting, so here the game hears that Chrome can.
const BEHIND = `{
  const gl = WebGL2RenderingContext.prototype, { getExtension, getProgramParameter } = gl, DONE = 0x91b1;
  gl.getExtension = function (name) { return name === 'KHR_parallel_shader_compile' ? { COMPLETION_STATUS_KHR: DONE } : getExtension.call(this, name); };
  gl.getProgramParameter = function (program, what) { return what === DONE || getProgramParameter.call(this, program, what); };
}`;

async function connect(profile) {
  // Chrome writes down where it can be reached.
  for (let i = 0; i < 150; i++) {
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

export const openGame = (options) => openPage({ address: '?3d', ready: () => !!(window.game?.ready && window.game.ui?.intro?.ready), ...options });

export async function openPage({ address, ready, level = 'medium', w = 620, h = 388 }) {
  const exe = findChrome();
  if (!exe) throw new Error('Chrome was not found. Set CHROME to the path of the program.');
  const server = await createServer({ root: fileURLToPath(new URL('../../', import.meta.url)), mode: 'still', logLevel: 'error', server: { host: '127.0.0.1', port: 5190, hmr: false } });
  await server.listen();
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'klang-valley-look-'));
  const chrome = spawn(exe, flags(profile), { stdio: 'ignore' });
  const problems = new Set(), answers = new Map(); // what the page says in its console, and what is waited for
  let count = 0, socket;

  const send = (method, params = {}) => new Promise((done, no) => {
    if (socket.readyState !== WebSocket.OPEN) return void no(new Error(GONE));
    const id = ++count;
    answers.set(id, { done, no });
    socket.send(JSON.stringify({ id, method, params }));
  });
  const run = async (job, what) => {
    const { result, exceptionDetails: wrong } = await send('Runtime.evaluate', { expression: `(${job})(${JSON.stringify(what)})`, awaitPromise: true, returnByValue: true });
    if (wrong) throw new Error(wrong.exception?.description ?? wrong.text);
    return result.value;
  };
  const close = async () => {
    const closed = new Promise((done) => chrome.once('exit', done));
    if (socket) send('Browser.close').catch(() => {}); // it may be gone already
    await Promise.race([closed, wait(4000)]);
    chrome.kill();
    await server.close();
    await wait(300);
    fs.rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 400 }); // Windows keeps a file for a moment
  };

  try {
    socket = await connect(profile);
    socket.onmessage = (e) => {
      const m = JSON.parse(e.data), { params } = m;
      if (m.method === 'Runtime.exceptionThrown') problems.add(params.exceptionDetails.exception?.description ?? params.exceptionDetails.text);
      if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(params.type)) problems.add(params.args.map((a) => a.value ?? a.description).join(' '));
      if (m.method === 'Inspector.targetCrashed') socket.close();
      answers.get(m.id)?.done(m.result ?? {});
      answers.delete(m.id);
    };
    // The page or the whole Chrome has died, for example because the memory was full. Whoever still waits for an answer hears it.
    socket.onclose = () => {
      for (const { no } of answers.values()) no(new Error(GONE));
      answers.clear();
    };
    for (const part of ['Runtime', 'Page', 'Inspector']) await send(`${part}.enable`);
    await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
    await send('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('klang-valley-3d', '{"level":"${level}"}'); } catch {} ${software ? BEHIND : ''}` });
    await send('Page.navigate', { url: `${server.resolvedUrls.local[0]}${address}` });
    for (const from = Date.now(); !(await run(ready));) {
      if (Date.now() - from > 240000) throw new Error(`The city was not ready after four minutes. ${[...problems].join('\n')}`);
      await wait(300);
    }
    await run(() => window.game?.programs.hurry()); // tunnels, rooms and trains come after the start, see src/world/programs.js. A page for tests has no city.
    return { run, send, close, problems, software };
  } catch (err) {
    await close();
    throw err;
  }
}
