// Keeps the light part of the game, so that the lesson and the map start without internet. The browser runs this file
// beside the page (a "service worker"). It is not bundled: scripts/lib/offline.mjs fills in the two lists below and puts
// it beside index.html. Old phones read it as it is, so it uses no newer words of JavaScript.
//
// With internet the page always comes fresh from the net: an old page would look for files of the city that are gone.
// Each version has a store of its own. A new one is filled completely before it is used, and it is used when no window
// with the old one is open any more. Only then the old one is thrown away.

const MARK = '__MARK__'; // of the state of all files below
const FILES = ['__FILES__']; // without the page itself
const WAIT = 5000; // ms for the page to come from the net, then the kept one has to do

const scope = self.registration.scope;
// Other games may live at the same address, and they share the stores: never touch theirs.
const OURS = `klang-valley-3d ${scope} `;
const STORE = OURS + MARK;
const full = (file) => new URL(file, scope).href;
const KEPT = new Set(FILES.map(full));
const PAGES = [full('./'), full('index.html')];

// Files with a mark in their name never change, so they can come from an older store.
const lasting = (file) => file.startsWith('assets/') || file.includes('?v=');

async function older(url) {
  for (const name of await caches.keys()) {
    if (!name.startsWith(OURS)) continue;
    const found = await (await caches.open(name)).match(url);
    if (found) return found;
  }
  return null;
}

async function load(url, cache) {
  const res = await fetch(url, { cache });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res;
}

async function fill() {
  const store = await caches.open(STORE);
  for (const file of FILES) { // one after the other: somebody may be playing
    const url = full(file);
    await store.put(url, (lasting(file) && (await older(url))) || (await load(url, lasting(file) ? 'default' : 'no-cache')));
  }
  // The page comes last, and only if it belongs to these files: a newer version may just be going online.
  const page = await load(PAGES[0], 'no-cache'), text = await page.clone().text();
  for (const file of FILES) if (/^assets\/.*\.(js|css)$/.test(file) && !text.includes(file)) throw new Error('The page is of another version');
  await store.put(PAGES[0], page);
}

async function clear() {
  for (const name of await caches.keys()) if (name.startsWith(OURS) && name !== STORE) await caches.delete(name);
}

const kept = async (url) => (await caches.open(STORE)).match(url);

async function page(request) {
  const own = await kept(PAGES[0]);
  if (!own) return fetch(request);
  if (self.navigator.onLine === false) return own;
  let timer;
  const late = new Promise((done) => { timer = setTimeout(done, WAIT, own); });
  // A redirect is an answer as well, for example to the sign-in page of a Wi-Fi.
  const fresh = fetch(request).then((res) => (res.ok || res.type === 'opaqueredirect' ? res : own), () => own);
  const res = await Promise.race([fresh, late]);
  clearTimeout(timer);
  return res;
}

self.addEventListener('install', (event) => event.waitUntil(fill()));
self.addEventListener('activate', (event) => event.waitUntil(clear()));
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  if (request.mode === 'navigate') {
    if (PAGES.includes(request.url.replace(/[?#].*$/, ''))) event.respondWith(page(request));
  } else if (KEPT.has(request.url)) event.respondWith(kept(request.url).then((res) => res || fetch(request)));
  // Everything else, above all the city, goes its usual way.
});

// ---------- notifications ----------

// The server for notifications wakes this file when there is news about the lines of the saved trips, without any words
// (server/post.js). What the page wrote down for it, src/ui/push.js, stands in a store that no new version deletes.
const NOTES = `klang-valley-3d-news ${scope}`;
const read = async (name) => {
  const found = await (await caches.open(NOTES)).match(full(name));
  return found ? found.json() : null;
};

async function news() {
  const me = await read('me'), shown = (await read('shown')) || [];
  let list = [];
  try {
    const answer = await Promise.race([fetch(`${me.server}/news`, { cache: 'no-store' }), new Promise((_, no) => setTimeout(no, 10000, new Error('too late')))]);
    list = (await answer.json()).news.filter((n) => me.lines.includes(n.line));
  } catch (err) {
    console.warn('news', err);
  }
  const base = { icon: full('icon-192.png'), lang: 'en' };
  // Every call has to show something: browsers take the permission away from pages that stay silent.
  if (!list.length) return self.registration.showNotification('News about your train lines', { ...base, tag: 'news', body: 'Tap to read the notices about real trains.' });
  const fresh = list.filter((n) => !shown.includes(n.key));
  for (const n of (fresh.length ? fresh : list.slice(0, 1))) {
    const names = (n.stations || []).map((code) => me.names[code] || code).join(' to ');
    const who = n.kind === 'report' ? 'Reported by travellers, not confirmed.' : n.soon ? `Official. From ${n.at}.` : 'Official.';
    await self.registration.showNotification(`${me.names[n.line] || n.line}: ${me.what[n.what] || 'Notice'}`,
      { ...base, tag: n.key, body: [who, names && `${names}.`, n.text].filter(Boolean).join(' ') });
  }
  return (await caches.open(NOTES)).put(full('shown'), new Response(JSON.stringify(list.map((n) => n.key))));
}

async function comeBack() {
  const open = (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).find((c) => PAGES.includes(c.url.replace(/[?#].*$/, '')));
  return open ? open.focus() : self.clients.openWindow(PAGES[0]);
}

self.addEventListener('push', (event) => event.waitUntil(news()));
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(comeBack());
});
