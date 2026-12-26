// Looks into a hidden browser that does not answer: which page, does plain code run, do pictures come, where does the code stand.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const dirs = fs.readdirSync(os.tmpdir()).filter((d) => d.startsWith('klang-valley-walk-'));
for (const d of dirs) {
  let port; try { port = fs.readFileSync(path.join(os.tmpdir(), d, 'DevToolsActivePort'), 'utf8').split('\n')[0].trim(); } catch { continue; }
  let pages; try { pages = (await (await fetch(`http://127.0.0.1:${port}/json/list`, { signal: AbortSignal.timeout(3000) })).json()).filter((t) => t.type === 'page'); } catch { console.log(d, 'no answer'); continue; }
  for (const page of pages) {
    const s = new WebSocket(page.webSocketDebuggerUrl); await new Promise((ok) => (s.onopen = ok));
    let n = 0; const wait = new Map(), events = [];
    s.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id) wait.get(m.id)?.(m); else events.push(m); };
    const send = (method, params = {}, ms = 4000) => new Promise((ok) => { const id = ++n; wait.set(id, ok); setTimeout(() => ok({ timeout: method }), ms); s.send(JSON.stringify({ id, method, params })); });
    const r = await send('Runtime.evaluate', { expression: `JSON.stringify({ still: game.still, hold: game.hold, lost: !!game.lost, busy: game.busy, shown: game.shown, where: window.W?.where?.(), x: Math.round(game.player.x), z: Math.round(game.player.z), hidden: document.hidden, state: document.visibilityState, menu: document.querySelector('.kv-choose, .kv-menu')?.textContent.slice(0, 200) ?? null })`, returnByValue: true });
    console.log(d, page.title, r.timeout ? 'PLAIN CODE DOES NOT RUN' : r.result?.result?.value ?? JSON.stringify(r).slice(0, 300));
    const f = await send('Runtime.evaluate', { expression: `new Promise((r) => requestAnimationFrame(() => r('pictures come')))`, awaitPromise: true, returnByValue: true });
    console.log('   ', f.timeout ? 'NO PICTURES' : f.result?.result?.value);
    if (r.timeout) { await send('Debugger.enable'); send('Debugger.pause'); await new Promise((r) => setTimeout(r, 2500)); const p = events.find((e) => e.method === 'Debugger.paused'); console.log('    stands in:', p?.params.callFrames.slice(0, 8).map((c) => `${c.functionName} ${c.url.split('/').pop()}:${c.location.lineNumber + 1}`).join(' < ')); await send('Debugger.resume'); await send('Debugger.disable'); }
    s.close();
  }
}
process.exit(0);
