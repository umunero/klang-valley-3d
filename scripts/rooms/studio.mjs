// node studio.mjs <views.json> <folder for the pictures> [name ...]: pictures of the studio page for rooms, in a hidden Chrome.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { findChrome } from '../lib/chrome.mjs';
import { BEHIND, flags, software } from '../lib/hidden.mjs';
const [, , file, out, ...only] = process.argv, wait = (ms) => new Promise((r) => setTimeout(r, ms));
fs.mkdirSync(out, { recursive: true });
const views = Object.entries(JSON.parse(fs.readFileSync(file, 'utf8'))).filter(([n]) => !only.length || only.some((o) => n === o || (o.endsWith('*') && n.startsWith(o.slice(0, -1)))));
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'studio-'));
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
await send('Page.enable');
if (software) await send('Page.addScriptToEvaluateOnNewDocument', { source: BEHIND });
await send('Runtime.enable');
const t0 = Date.now();
await send('Page.navigate', { url: process.env.PAGE ?? 'http://localhost:5190/dev/rooms.html' });
let ready = false;
for (let i = 0; i < 240 && !ready && !errors.some((e) => !e.startsWith('warning')); i++) { await wait(120); ready = await run('return window.ready === true') === true; }
console.log(`ready ${ready} after ${((Date.now() - t0) / 1000).toFixed(1)} s`);
if (ready) for (const [name, v] of views) {
  const at = Date.now(), url = await run(`return await studio.picture(${JSON.stringify(v)})`);
  if (typeof url !== 'string' || !url.startsWith('data:')) { console.log(name, String(url).slice(0, 600)); continue; }
  fs.writeFileSync(path.join(out, `${name}.jpg`), Buffer.from(url.split(',')[1], 'base64'));
  console.log(name, `${((Date.now() - at) / 1000).toFixed(1)} s`);
}
console.log(JSON.stringify(await run('return studio.info()')));
for (const e of [...new Set(errors)].slice(0, 12)) console.log(e.slice(0, 700));
socket.close();
chrome.kill();
await wait(300);
process.exit(0);
