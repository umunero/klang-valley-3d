// node live.mjs port [small|phone] [level=..] [night]: a hidden browser that stays open and does what drive.mjs says. Between two commands the game stands still.
import http from 'node:http';
import fs from 'node:fs';
import { open, enter, wait } from './chrome.mjs';
const [port, ...more] = process.argv.slice(2), opt = Object.fromEntries(more.map((m) => m.includes('=') ? m.split('=') : [m, true]));
const size = opt.small ? { w: 320, h: 568, dpr: 2, touch: true } : opt.phone ? { w: 390, h: 844, dpr: 2, touch: true } : { w: 1366, h: 768, dpr: 1 };
const page = await open({ ...size, url: opt.url ?? process.env.GAME ?? 'http://localhost:5180/?3d', saved: opt.level ? { 'klang-valley-3d': JSON.stringify({ level: opt.level }) } : {} });
const dress = async () => {
  await enter(page);
  await page.run(fs.readFileSync('walker.js', 'utf8'));
  await page.run(`W.free = true; ${fs.readFileSync('hands.js', 'utf8')}; return 1;`);
};
await dress();
await page.run('game.still = true');
const env = { page, wait, fs, size, dress };
const AsyncFunction = (async () => {}).constructor;
let last = Date.now();
http.createServer((req, res) => {
  // What comes here is run as code, so only drive.mjs may ask: a web page that is open on this computer cannot send such a line to another address.
  if (req.headers.host !== `127.0.0.1:${port}` || req.headers['x-robot'] !== 'drive') return res.writeHead(403).end();
  let body = '';
  req.on('data', (d) => (body += d));
  req.on('end', async () => {
    last = Date.now();
    try {
      if (body === 'close') { await page.close(); res.end('closed\n', () => process.exit(0)); return; }
      if (body === 'ready') return res.end('ready\n');
      await page.run('game.still = false; for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);');
      const out = await new AsyncFunction(...Object.keys(env), body)(...Object.values(env));
      await page.run('game.still = true');
      res.end((typeof out === 'string' ? out : JSON.stringify(out, null, 1)) + (page.log.length ? `\nMESSAGES OF THE BROWSER: ${page.log.splice(0).join('\n')}` : '') + '\n');
    } catch (err) {
      await page.run('game.still = true').catch(() => {});
      res.end(`ERROR ${err.message}\n`);
    }
  });
}).listen(+port, '127.0.0.1');
// Nobody has asked for anything for 20 minutes: close.
setInterval(async () => { if (Date.now() - last > 20 * 60000) { await page.close(); process.exit(0); } }, 30000);
