// Notifications while Klang Valley 3D is closed: the server (server/post.js) with a store in memory and a net that is made up, and
// what the device shows (src/offline/sw.js).

import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import vm from 'node:vm';
import { worker } from '../scripts/lib/offline.mjs';
import { Post } from '../server/post.js';
import { timeOf } from '../src/transit/notices.js';

const SITE = 'https://example.org/kv/', NOW = timeOf('2027-01-03 12:00'), MINUTE = 60e3;
const KJ = { kind: 'official', what: 'maintenance', line: 'KJ', stations: ['KJ15', 'KJ25'], text: 'No trains.', from: '2027-01-03 23:00', to: '2027-01-04 05:00', link: 'https://example.com/x' };
const google = (n) => `https://fcm.googleapis.com/fcm/send/${n}`, apple = 'https://web.push.apple.com/abc';

function server() {
  const db = new DatabaseSync(':memory:'), s = { now: NOW, notices: [], calls: [], status: () => 201, site: 200 };
  const run = (text, ...values) => { const q = db.prepare(text); return /^SELECT/.test(text) ? q.all(...values) : (q.run(...values), []); };
  const fetch = async (url, options) => {
    if (url === `${SITE}notices.json`) return new Response(JSON.stringify({ notices: s.notices }), { status: s.site });
    s.calls.push({ url, ...options });
    return new Response(s.words ?? null, { status: s.status(url) });
  };
  s.post = new Post({ run, site: SITE, fetch, now: () => s.now });
  s.ask = async (path, body, origin = 'https://example.org') => {
    const res = await s.post.answer(new Request(`https://post${path}`, body && { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body), headers: { Origin: origin } }));
    return { status: res.status, ...await res.json() };
  };
  s.devices = () => run('SELECT address, lines FROM devices ORDER BY address').map((r) => r.address + r.lines);
  s.tick = async (minutes = 1) => { s.now += minutes * MINUTE; s.calls.length = 0; await s.post.tick(); return s.calls.map((c) => c.url); };
  return s;
}

test('only those who asked for the line are woken: once when it is announced, once when it begins', async () => {
  const s = server();
  await s.ask('/me', { address: google(1), lines: ['KJ', 'KG'] });
  await s.ask('/me', { address: google(2), lines: ['AG'] });
  await s.ask('/me', { address: apple, lines: ['KJ'] });
  assert.deepEqual(await s.tick(), []);
  s.notices = [KJ];
  assert.deepEqual((await s.tick()).sort(), [google(1), apple]);
  assert.deepEqual(await s.tick(), []);
  const { news } = await s.ask('/news');
  assert.equal(news.length, 1);
  assert.deepEqual([news[0].line, news[0].soon, news[0].at], ['KJ', true, '3 Jan, 23:00']);
  assert.equal((await s.tick(12 * 60)).length, 2, 'it begins');
  assert.equal((await s.ask('/news')).news[0].soon, false);
  assert.deepEqual(await s.tick(), []);
  assert.deepEqual(await s.tick(7 * 60), []);
  assert.deepEqual((await s.ask('/news')).news, [], 'it is over');
});

test('the call carries no words, and its paper is signed with the key that the page got', async () => {
  const s = server();
  await s.ask('/me', { address: apple, lines: ['KJ'] });
  s.notices = [KJ];
  await s.tick();
  const [call] = s.calls, { key } = await s.ask('/key');
  assert.equal(call.body, undefined);
  assert.equal(call.method, 'POST');
  const [, head, words, sign, k] = /^vapid t=([\w-]+)\.([\w-]+)\.([\w-]+), k=([\w-]+)$/.exec(call.headers.Authorization);
  assert.equal(k, key);
  const raw = Buffer.from(key, 'base64url');
  assert.deepEqual([raw.length, raw[0]], [65, 4]);
  const open = await crypto.subtle.importKey('raw', raw, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
  assert.ok(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, open, Buffer.from(sign, 'base64url'), Buffer.from(`${head}.${words}`)));
  const claims = JSON.parse(Buffer.from(words, 'base64url'));
  assert.deepEqual([claims.aud, claims.sub], ['https://web.push.apple.com', SITE]);
  assert.ok(claims.exp > s.now / 1000 && claims.exp <= s.now / 1000 + 86400);
});

test('an old copy of the file, or none, is no news', async () => {
  const s = server();
  await s.ask('/me', { address: apple, lines: ['KJ'] });
  s.notices = [KJ];
  assert.equal((await s.tick()).length, 1);
  s.notices = [];
  assert.deepEqual(await s.tick(), []);
  s.notices = [KJ];
  assert.deepEqual(await s.tick(), []);
  assert.equal((await s.ask('/news')).news.length, 1);
  s.site = 500;
  assert.deepEqual(await s.tick(), []);
  assert.equal((await s.ask('/news')).news.length, 1);
});

test('who switched it off is deleted, who could not be reached is asked again, but not for ever', async () => {
  const s = server();
  for (const n of [1, 2]) await s.ask('/me', { address: google(n), lines: ['KJ'] });
  s.notices = [KJ];
  s.status = (url) => (url === google(1) ? 410 : 503);
  assert.equal((await s.tick()).length, 2);
  assert.deepEqual(s.devices(), [`${google(2)} KJ `]);
  let more = 0;
  for (let i = 0; i < 10; i++) more += (await s.tick()).length;
  assert.equal(more, 4);
  await s.ask('/me', { address: google(2), lines: [] });
  assert.deepEqual(s.devices(), []);
});

test('why a call was refused stands in the log, but not whose it was', async (t) => {
  const s = server(), said = t.mock.method(console, 'warn', () => {});
  for (const address of [apple, google(1)]) await s.ask('/me', { address, lines: ['KJ'] });
  s.notices = [KJ];
  s.words = '{"reason":"BadJwtToken"}';
  s.status = (url) => (url === apple ? 403 : 410);
  await s.tick();
  assert.deepEqual(said.mock.calls.map((c) => c.arguments), [['push', 'web.push.apple.com', 403, s.words]]);
});

test('many devices get their turn, no more than a free server may call in a minute', async () => {
  const s = server();
  for (let n = 0; n < 100; n++) await s.ask('/me', { address: google(n), lines: ['KJ'] });
  s.notices = [KJ];
  const all = [await s.tick(), await s.tick(), await s.tick(), await s.tick()];
  assert.deepEqual(all.map((c) => c.length), [40, 40, 20, 0]);
  assert.equal(new Set(all.flat()).size, 100);
});

test('only the page may write, and only addresses that wake devices', async () => {
  const s = server(), good = { address: apple, lines: ['KJ'] };
  assert.equal((await s.ask('/me', good, 'https://evil.example')).status, 403);
  const bad = ['https://evil.example/x', 'http://web.push.apple.com/x', 'https://web.push.apple.com.evil.example/x', 'https://web.push.apple.com:8443/x', 'https://a@web.push.apple.com/x', `${apple}${'x'.repeat(1000)}`, 5, undefined];
  for (const address of bad) assert.equal((await s.ask('/me', { address, lines: ['KJ'] })).status, 400, String(address));
  for (const lines of [undefined, 'KJ', ['%'], ['kj'], [1], Array(13).fill('KJ')]) assert.equal((await s.ask('/me', { address: apple, lines })).status, 400);
  for (const text of ['no', 'null', '[]']) assert.equal((await s.ask('/me', text)).status, 400);
  assert.equal((await s.ask('/devices')).status, 404);
  assert.deepEqual(s.devices(), []);
  assert.equal((await s.ask('/me', good)).status, 200);
});

// ---------- the device ----------

function device(news) {
  const stores = new Map(), on = {}, shown = [], opened = [], windows = [];
  const caches = { open: async (name) => {
    if (!stores.has(name)) stores.set(name, new Map());
    const store = stores.get(name);
    return { match: async (url) => store.get(url)?.clone(), put: async (url, res) => void store.set(url, res) };
  } };
  const self = {
    registration: { scope: SITE, showNotification: async (title, o) => void shown.push({ title, ...o }) }, navigator: {}, addEventListener: (name, f) => (on[name] = f),
    clients: { matchAll: async () => windows, openWindow: async (url) => void opened.push(url) },
  };
  const fetch = async (url) => { if (!news.list) throw new TypeError('Failed to fetch'); return new Response(JSON.stringify({ news: url === 'https://post.example/news' ? news.list : [] })); };
  vm.runInNewContext(worker([], 'a'), { self, caches, fetch, URL, Response, setTimeout: () => 0, clearTimeout, console: { warn() {} } });
  const run = async (name, event = {}) => { shown.length = 0; let work; on[name]({ ...event, waitUntil: (p) => (work = p) }); await work; return [...shown]; };
  const know = async () => (await caches.open(`klang-valley-3d-news ${SITE}`)).put(`${SITE}me`, new Response(JSON.stringify({
    server: 'https://post.example', lines: ['KJ'], names: { KJ: 'LRT Kelana Jaya Line', KJ15: 'KL Sentral', KJ25: 'Lembah Subang' }, what: { maintenance: 'Maintenance', down: 'Train down' } })));
  return { run, know, opened, windows };
}

test('the device shows the news of its own lines, each once', async () => {
  const a = { key: 'a', kind: 'official', what: 'maintenance', line: 'KJ', stations: ['KJ15', 'KJ25'], text: 'No trains.', soon: true, at: '3 Jan, 23:00' };
  const news = { list: [a, { ...a, key: 'x', line: 'AG' }] }, d = device(news);
  await d.know();
  const [one, two] = await d.run('push');
  assert.deepEqual([one.title, one.body, one.tag, two], ['LRT Kelana Jaya Line: Maintenance', 'Official. From 3 Jan, 23:00. KL Sentral to Lembah Subang. No trains.', 'a', undefined]);
  news.list.push({ key: 'b', kind: 'report', what: 'down', line: 'KJ', text: 'Stands still.', soon: false });
  const next = await d.run('push');
  assert.deepEqual(next.map((n) => [n.title, n.body]), [['LRT Kelana Jaya Line: Train down', 'Reported by travellers, not confirmed. Stands still.']]);
});

test('a call always shows something, also without internet or without a memory', async () => {
  const d = device({ list: null });
  assert.equal((await d.run('push'))[0].title, 'News about your train lines');
  await d.know();
  assert.equal((await d.run('push'))[0].title, 'News about your train lines');
});

test('a tap opens Klang Valley 3D, or the window that is there', async () => {
  const d = device({ list: [] }), event = { notification: { close() {} } };
  await d.run('notificationclick', event);
  assert.deepEqual(d.opened, [SITE]);
  let focus = 0;
  d.windows.push({ url: 'https://example.org/other/' }, { url: `${SITE}?2d`, focus: async () => void focus++ });
  await d.run('notificationclick', event);
  assert.deepEqual([d.opened.length, focus], [1, 1]);
});
