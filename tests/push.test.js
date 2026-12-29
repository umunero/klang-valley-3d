// Notifications while Klang Valley 3D is closed: the server (server/post.js) with a store in memory and a net that is made up,
// what the device shows (src/offline/sw.js), and the switch on the page (src/ui/push.js) on a made-up phone with several tabs.

import './page.js';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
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
  s.begin = () => (s.post = new Post({ run, site: SITE, fetch, now: () => s.now })); // also when it is started anew: only the store stays
  s.begin();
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
  assert.deepEqual(said.mock.calls.map((c) => c.arguments).sort((a, b) => a[2] - b[2]), [['push', 'web.push.apple.com', 403, s.words], ['push', 'fcm.googleapis.com', 410, s.words]]);
});

test('who should be on the list and is not any more hears that, and is not put there again with the dead address', async () => {
  const s = server(), me = { address: google(1), lines: ['KJ'] };
  assert.deepEqual(await s.ask('/me', me), { status: 200, lines: ['KJ'] });
  assert.deepEqual(await s.ask('/me', { ...me, lines: ['AG'], again: true }), { status: 200, lines: ['AG'] });
  s.notices = [{ ...KJ, line: 'AG', stations: undefined }];
  s.status = () => 410;
  await s.tick();
  assert.deepEqual(await s.ask('/me', { ...me, again: true }), { status: 200, lines: ['KJ'], gone: true });
  assert.deepEqual(s.devices(), []);
});

test('many devices get their turn, no more than a free server may call in a minute', async () => {
  const s = server();
  for (let n = 0; n < 100; n++) await s.ask('/me', { address: google(n), lines: ['KJ'] });
  s.notices = [KJ];
  const all = [await s.tick(), await s.tick(), await s.tick(), await s.tick()];
  assert.deepEqual(all.map((c) => c.length), [40, 40, 20, 0]);
  assert.equal(new Set(all.flat()).size, 100);
});

test('Apple gets the same signed pass for all devices, also a minute later and after the server was started anew', async () => {
  const s = server(), passes = [];
  for (let n = 0; n < 100; n++) await s.ask('/me', { address: `${apple}${n}`, lines: ['KJ'] });
  s.notices = [KJ];
  for (let i = 0; i < 3; i++) {
    await s.tick();
    passes.push(...s.calls.map((c) => c.headers.Authorization));
    s.begin();
  }
  assert.deepEqual([passes.length, new Set(passes).size], [100, 1]);
});

test('a new pass comes in time, but never two within an hour, and old ones are not kept', async () => {
  const s = server(), HOUR = 60 * MINUTE, first = new Map(), windows = 'https://a.notify.windows.com/x';
  for (const address of [apple, google(1), windows]) await s.ask('/me', { address, lines: ['KJ'] });
  s.status = (url) => (url === windows ? 410 : 201); // only called once
  for (let i = 0; i < 100; i++) {
    s.notices = [{ ...KJ, text: `Notice ${i}.`, from: '2027-01-03 10:00', to: '2027-01-09 10:00' }];
    assert.equal((await s.tick(25)).length, i ? 2 : 3);
    for (const { url, headers: { Authorization: pass } } of s.calls) {
      const { origin } = new URL(url), { aud, exp } = JSON.parse(Buffer.from(pass.split('.')[1], 'base64url'));
      assert.equal(aud, origin);
      assert.ok(exp * 1000 > s.now + HOUR && exp * 1000 <= s.now + 24 * HOUR, `it is good for ${(exp * 1000 - s.now) / HOUR} hours more`);
      if (origin === new URL(apple).origin && !first.has(pass)) first.set(pass, s.now);
    }
  }
  const made = [...first.values()];
  assert.ok(made.length > 2 && made.every((at, i) => !i || at - made[i - 1] >= HOUR), `${made.length} passes in ${(100 * 25) / 60} hours`);
  assert.deepEqual(s.post.run('SELECT origin FROM passes ORDER BY origin').map((r) => r.origin), [google(1), apple].map((a) => new URL(a).origin));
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

// ---------- the switch on the page, also in several tabs ----------

// Each tab has files of its own, as in a browser.
registerHooks({
  resolve(name, context, next) {
    const found = next(name, context), tab = /\?tab=\d+$/.exec(context.parentURL ?? '');
    return tab && found.url.startsWith('file:') ? { ...found, url: found.url + tab[0] } : found;
  },
});

const ON = 'Notifications are on. Tap to stop', OFF = 'Send me news about my trips', AGAIN = 'Switch notifications on again', LINES = ['KJ', 'MR'].map((id) => ({ id, name: id }));
const point = (name) => ({ kind: 'point', name, x: name.length, z: name.charCodeAt(0) });
let tabs = 0;

// What the tabs of a phone share: the memory of the browser, the address that wakes the phone, and whether it may be woken. net: is there internet?
// deaf: the tabs do not hear at once what another one has saved. slow: what the server waits for before it takes a phone on its list or off it.
// full: the browser gives no new address. lost: how often the page asked without internet. looks: how often it looked for the address.
function phone(t) {
  const s = server(), memory = new Map(), p = { s, memory, tabs: [], calls: [], net: true, deaf: false, slow: null, full: false, address: null, lost: 0, looks: 0 };
  let made = 0, flying = 0;
  const helper = { pushManager: {
    getSubscription: async () => (p.looks++, p.address),
    subscribe: async ({ applicationServerKey: key }) => (p.full ? Promise.reject(new Error('no address')) : p.address ??= { endpoint: google(++made), options: { applicationServerKey: key.buffer }, async unsubscribe() { if (p.address === this) p.address = null; } }),
  } };
  t.mock.method(Date, 'now', () => s.now);
  t.mock.method(console, 'warn', () => {});
  t.mock.timers.enable({ apis: ['setTimeout'] }); // its clock goes on in p.later()
  Object.assign(document, { hidden: false, baseURI: SITE });
  for (const [name, value] of Object.entries({
    __PUSH__: 'https://post.example', __OFFLINE__: true, window: globalThis, PushManager: class {},
    Notification: { permission: 'default', requestPermission: async () => (Notification.permission = 'granted') },
    navigator: { userAgent: '', serviceWorker: { register: async () => helper, getRegistration: async () => helper, ready: Promise.resolve(helper) } },
    localStorage: { getItem: (key) => memory.get(key) ?? null, setItem(key, value) { memory.set(key, value); if (!p.deaf) for (const tab of p.tabs) setImmediate(tab.hear, 'storage'); } },
    caches: { open: async () => ({ put: async () => {} }) },
    async fetch(url, { method = 'GET', body } = {}) {
      if (!p.net) {
        p.lost++;
        throw new TypeError('Failed to fetch');
      }
      p.calls.push(`${method} ${new URL(url).pathname}`);
      flying++;
      if (method === 'POST') await p.slow;
      return s.post.answer(new Request(url, { method, body, headers: { Origin: 'https://example.org' } })).finally(() => flying--);
    },
  })) Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
  p.moment = async () => { for (let i = 0; i < 20; i++) await new Promise(setImmediate); };
  p.calm = async () => { do await p.moment(); while (flying); };
  // Runs something while the server has not answered yet.
  p.meanwhile = async (run) => {
    let go;
    p.slow = new Promise((done) => (go = done));
    while (!p.calls.includes('POST /me')) await p.moment();
    await run();
    await p.moment();
    go();
    p.slow = null;
    await p.calm();
  };
  p.open = async () => {
    const heard = [], said = [], own = `?tab=${++tabs}`;
    globalThis.addEventListener = document.addEventListener = (...h) => heard.push(h);
    const [{ save, settings }, { Trips }, { Push }] = await Promise.all(['core/settings', 'ui/trips', 'ui/push'].map((f) => import(`../src/${f}.js${own}`)));
    const ui = { finder: { told: new Set(), lines: LINES, network: { lines: LINES, stations: [] } }, notices: { told: new Set(), list: () => [], along: () => [], load() {} }, game: {}, sheet: () => new Node(), toast: (words) => said.push(words) };
    ui.trips = new Trips(ui);
    ui.push = new Push(ui);
    const add = (from, to, ...legs) => ui.trips.add(point(from), point(to), { legs: [{ kind: 'walk' }, ...legs] });
    const tab = {
      save, said, settings, trip: (from, to, line) => add(from, to, { kind: 'ride', line }), walk: (from, to) => add(from, to), drop: (i) => ui.trips.drop(ui.trips.list[i]), tap: () => ui.push.button.click(),
      hear: (name) => heard.forEach(([n, run]) => n === name && run({})), get trips() { return ui.trips.list.map((o) => `${o.from.name} to ${o.to.name}`); },
      // What stands on the switch and below it. Nothing at all when it is hidden.
      get says() { return ui.push.node.hidden ? null : ui.push.words.textContent; }, get note() { return ui.push.note.textContent; }, get words() { return ui.push.node.hidden ? null : ui.push.node.words; },
      get marked() { return ui.push.node.classList.contains('kv-push--stopped'); },
    };
    p.tabs.push(tab);
    ui.finder.told.forEach((run) => run());
    await (p.slow ? p.moment() : p.calm());
    return tab;
  };
  // The screen comes back to this tab.
  p.back = async (tab) => { tab.hear('visibilitychange'); await p.calm(); };
  // The page stays open, and nobody touches it.
  p.later = async (minutes) => {
    s.now += minutes * MINUTE;
    t.mock.timers.tick(minutes * MINUTE);
    await p.calm();
  };
  // Klang Valley 3D is installed on an Android phone: Chrome hands the permission over to the app, which has not asked yet, and throws the address away.
  p.install = () => { Notification.permission = 'default'; p.address = null; };
  // Somebody saves a trip and switches notifications on.
  p.start = async () => {
    const tab = await p.open();
    tab.trip('Home', 'Work', 0);
    tab.tap();
    await p.calm();
    assert.deepEqual([tab.says, tab.said, s.devices()], [ON, ['Notifications are on'], [`${google(1)} KJ `]]);
    p.calls.length = 0;
    return tab;
  };
  return p;
}

test('a tab that was open before takes nothing away: neither the trip nor the switch', async (t) => {
  const p = phone(t), old = await p.open();
  p.deaf = true;
  await p.start();
  old.save({ pay: 'card' });
  const next = await p.open();
  assert.deepEqual([next.trips, next.says, next.settings.pay, p.s.devices()], [['Home to Work'], ON, 'card', [`${google(1)} KJ `]]);
});

test('every tab says what another one has saved, deleted or switched', async (t) => {
  const p = phone(t), old = await p.open(), tab = await p.start();
  assert.deepEqual([old.trips, old.says], [['Home to Work'], ON]);
  old.tap();
  await p.calm();
  assert.deepEqual([old.says, tab.says, p.s.devices(), p.address], [OFF, OFF, [], null]);
  old.drop(0);
  await p.calm();
  assert.deepEqual([old.trips, tab.trips], [[], []]);
});

test('two tabs that know nothing of each other lose no trip, and none is there twice', async (t) => {
  const p = phone(t), a = await p.open(), b = await p.open();
  p.deaf = true;
  a.trip('Home', 'Work', 0);
  b.trip('Home', 'School', 1);
  const c = await p.open();
  assert.deepEqual([b.trips, c.trips], [['Home to Work', 'Home to School'], ['Home to Work', 'Home to School']]);
  a.trip('Home', 'School', 1);
  b.trip('Home', 'Mall', 1);
  c.drop(0);
  assert.deepEqual([c.trips, (await p.open()).trips], [['Home to School', 'Home to Mall'], ['Home to School', 'Home to Mall']]);
});

test('the browser has dropped the address: as soon as somebody looks there is a new one, and until then it does not say "on"', async (t) => {
  const p = phone(t), tab = await p.start();
  p.address = null;
  p.net = false;
  await p.back(tab);
  assert.equal(tab.says, AGAIN, 'without internet');
  assert.match(tab.note, /stopped.*internet/);
  p.net = true;
  await p.back(tab);
  assert.deepEqual([tab.says, p.s.devices().at(-1)], [ON, `${google(2)} KJ `]);
});

test('it comes back with the internet, although nobody touches the page', async (t) => {
  const p = phone(t), tab = await p.start();
  p.address = null;
  p.net = false;
  await p.back(tab);
  p.net = true;
  tab.hear('online');
  await p.calm();
  assert.deepEqual([tab.says, p.s.devices().at(-1)], [ON, `${google(2)} KJ `]);
});

test('a line that was saved without internet comes to the server as soon as the internet is back', async (t) => {
  const p = phone(t), tab = await p.start();
  p.net = false;
  tab.trip('Home', 'School', 1);
  await p.calm();
  assert.deepEqual(p.s.devices(), [`${google(1)} KJ `]);
  p.net = true;
  tab.hear('online');
  await p.calm();
  assert.deepEqual(p.s.devices(), [`${google(1)} KJ MR `]);
});

test('no event tells that the internet is back: the page tries again by itself, less and less often, and stops when all is well', async (t) => {
  const p = phone(t), tab = await p.start(), tried = [];
  p.address = null;
  p.net = false;
  await p.back(tab);
  for (let minute = 1; minute <= 40; minute++) {
    const { lost } = p;
    await p.later(1);
    if (p.lost > lost) tried.push(minute);
  }
  assert.deepEqual(tried, [1, 3, 7, 15, 31]);
  p.net = true;
  await p.later(30);
  assert.deepEqual([tab.says, p.s.devices().at(-1)], [ON, `${google(2)} KJ `]);
  const { looks } = p;
  await p.later(300);
  assert.equal(p.looks, looks, 'nothing to do any more');
});

test('several tries at the same time do not become more and more', async (t) => {
  const p = phone(t), tab = await p.start();
  p.address = null;
  p.net = false;
  for (let i = 0; i < 5; i++) tab.hear('online');
  await p.calm();
  const { lost } = p;
  await p.later(1);
  assert.equal(p.lost - lost, 1);
});

test('installed after it was switched on: the page says that nothing comes any more and what to do, and one tap brings it back', async (t) => {
  const p = phone(t), tab = await p.start();
  p.install();
  await p.back(tab);
  assert.deepEqual([tab.says, tab.marked, (await p.open()).says], [AGAIN, true, AGAIN]);
  assert.match(tab.note, /stopped.*permission/);
  tab.tap();
  await p.calm();
  assert.deepEqual([tab.says, tab.marked, tab.said.at(-1), p.s.devices().at(-1)], [ON, false, 'Notifications are on', `${google(2)} KJ `]);
  assert.doesNotMatch(tab.note, /stopped/);
});

test('who then says no does not read for ever that it has stopped', async (t) => {
  for (const [answer, note] of [['default', /our server/], ['denied', /blocked/]]) {
    const p = phone(t), tab = await p.start();
    p.install();
    await p.back(tab);
    Notification.requestPermission = async () => (Notification.permission = answer);
    tab.tap();
    await p.calm();
    assert.deepEqual([tab.says, tab.marked, tab.said.at(-1), (await p.open()).says], [OFF, false, 'Notifications are not allowed', OFF], answer);
    assert.match(tab.note, note);
    t.mock.reset();
  }
});

test('who switched it off, or never had it on, does not read that it has stopped', async (t) => {
  const p = phone(t), tab = await p.open();
  tab.trip('Home', 'Work', 0);
  await p.calm();
  assert.doesNotMatch(tab.words, /stopped|again/);
  tab.tap();
  await p.calm();
  assert.equal(tab.says, ON);
  assert.doesNotMatch(tab.words, /stopped|again/);
  tab.tap();
  await p.calm();
  p.install();
  await p.back(tab);
  assert.equal(tab.says, OFF);
  assert.doesNotMatch(tab.words, /stopped|again/);
});

test('a way on foot has no line to hear of: no switch for it, and the switch comes back with the next trip by train', async (t) => {
  const p = phone(t), tab = await p.open();
  tab.walk('Home', 'Shop');
  await p.calm();
  assert.deepEqual([tab.trips, tab.says], [['Home to Shop'], null]);
  tab.trip('Home', 'Work', 0);
  assert.equal(tab.says, OFF, 'at once, not only when the server has answered');
  tab.tap();
  await p.calm();
  assert.equal(tab.says, ON);
  tab.drop(1);
  await p.calm();
  assert.deepEqual([tab.trips, tab.says, p.s.devices()], [['Home to Shop'], null, []]);
  tab.trip('Home', 'School', 1);
  await p.calm();
  assert.deepEqual([tab.says, p.s.devices()], [ON, [`${google(1)} MR `]]);
});

test('an iPhone reads how to get notifications, but only when a trip by train is saved', async (t) => {
  const p = phone(t);
  delete globalThis.PushManager;
  Object.assign(navigator, { standalone: false, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X)' });
  const tab = await p.open();
  tab.walk('Home', 'Shop');
  assert.equal(tab.words, null);
  tab.trip('Home', 'Work', 0);
  assert.equal(tab.says, '', 'no switch');
});

// due and tries: whether it still has to be told of a notice.
test('the words below the switch name all that the server keeps of a device', async (t) => {
  const p = phone(t), tab = await p.open();
  tab.trip('Home', 'Work', 0);
  assert.deepEqual(p.s.post.run("SELECT name FROM pragma_table_info('devices')").map((r) => r.name), ['address', 'lines', 'seen', 'due', 'tries']);
  for (const word of [/lines of your trips/, /address/, /last opened/]) assert.match(tab.note, word);
});

test('Google does not know the phone any more: a day later it is on the list again, with a new address', async (t) => {
  const p = phone(t), tab = await p.start(), { s } = p;
  s.notices = [KJ];
  s.status = () => 410;
  await s.tick();
  assert.deepEqual(s.devices(), []);
  await p.back(tab);
  assert.deepEqual(p.calls, [], 'the server is not asked all the time');
  s.now += 25 * 60 * MINUTE;
  await p.back(tab);
  assert.deepEqual([tab.says, s.devices()], [ON, [`${google(2)} KJ `]]);
  p.calls.length = 0;
  s.now += 25 * 60 * MINUTE;
  await p.back(tab);
  assert.deepEqual([p.address.endpoint, p.calls], [google(2), ['GET /key', 'POST /me']], 'the next day all is well');
});

test('the old address wakes nobody and there is no new one: it does not say "on", and tries again', async (t) => {
  const p = phone(t), tab = await p.start(), { s } = p;
  s.post.run('DELETE FROM devices');
  s.now += 25 * 60 * MINUTE;
  p.full = true;
  await p.back(tab);
  assert.deepEqual([tab.says, p.address], [AGAIN, null]);
  p.full = false;
  await p.back(tab);
  assert.deepEqual([tab.says, s.devices()], [ON, [`${google(2)} KJ `]]);
});

test('a trip that is saved while the switch is still busy is told as well', async (t) => {
  const p = phone(t), tab = await p.open();
  tab.trip('Home', 'Work', 0);
  tab.tap();
  await p.meanwhile(() => tab.trip('Home', 'School', 1));
  assert.deepEqual([tab.says, p.s.devices()], [ON, [`${google(1)} KJ MR `]]);
});

test('a look from another tab in the middle of switching on undoes nothing', async (t) => {
  const p = phone(t), old = await p.open(), tab = await p.open();
  tab.trip('Home', 'Work', 0);
  tab.tap();
  await p.meanwhile(async () => {
    old.hear('visibilitychange');
    assert.deepEqual([tab.says, (await p.open()).says], ['One moment', OFF], 'the server does not know it yet');
  });
  assert.deepEqual([p.address?.endpoint, old.says, tab.says, p.s.devices()], [google(1), ON, ON, [`${google(1)} KJ `]]);
});

test('who switches it off in one tab does not get it back from another that is just asking the server', async (t) => {
  const p = phone(t), old = await p.open(), tab = await p.start();
  p.deaf = true;
  p.s.now += 25 * 60 * MINUTE;
  old.hear('visibilitychange');
  await p.meanwhile(() => tab.tap());
  p.deaf = false;
  await p.back(old);
  assert.deepEqual([p.address, old.says, tab.says, p.s.devices()], [null, OFF, OFF, []]);
});

test('when it cannot be switched on it says so, and does not come on later by itself', async (t) => {
  const p = phone(t), tab = await p.open();
  tab.trip('Home', 'Work', 0);
  p.net = false;
  tab.tap();
  await p.calm();
  assert.deepEqual([tab.says, tab.said], [OFF, ['That did not work']]);
  p.net = true;
  await p.back(tab);
  assert.deepEqual([tab.says, p.address, p.s.devices()], [OFF, null, []]);
});

test('only the tab that somebody looks at asks the server, and only once', async (t) => {
  const p = phone(t), tab = await p.start();
  p.s.now += 25 * 60 * MINUTE;
  document.hidden = true;
  await p.back(tab);
  assert.deepEqual(p.calls, []);
  document.hidden = false;
  tab.hear('visibilitychange');
  await p.back(tab);
  assert.deepEqual(p.calls, ['GET /key', 'POST /me']);
});

test('when the memory of the browser was cleared, nobody is called any more', async (t) => {
  const p = phone(t);
  await p.start();
  p.memory.clear();
  await p.open();
  assert.deepEqual([p.address, p.s.devices()], [null, []]);
});
