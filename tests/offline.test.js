// The lesson and the map without internet: src/offline/sw.js, run here with a net and stores that are made up.
// Run: node --test tests/offline.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import { lightFiles, worker } from '../scripts/lib/offline.mjs';

const HOME = 'https://example.org/game/';
const html = (v) => `<script src="./assets/index-${v}.js"></script><link href="./assets/index-${v}.css">`;
const files = (v, map) => lightFiles(html(v), () => 'url(./signika-latin-wght-normal-x.woff2) url(./signika-vietnamese-wght-normal-y.woff2)', map);

function browser() {
  const stores = new Map(), asked = [], net = { on: true, files: new Map() };
  const caches = {
    keys: async () => [...stores.keys()],
    delete: async (name) => stores.delete(name),
    open: async (name) => {
      if (!stores.has(name)) stores.set(name, new Map());
      const store = stores.get(name);
      return { match: async (url) => store.get(url)?.clone(), put: async (url, res) => void store.set(url, res) };
    },
  };
  const fetch = async (what) => {
    const url = (what.url ?? what).replace(/\?2d$/, '');
    asked.push(url);
    if (!net.on) throw new TypeError('Failed to fetch');
    return net.files.has(url) ? new Response(net.files.get(url)) : new Response('', { status: 404 });
  };
  // Puts a version online; what the one before had is gone, as on GitHub Pages.
  const publish = (v, map) => {
    net.files = new Map(files(v, map).map((f) => [HOME + f, `${f} of ${v}`]));
    net.files.set(HOME, html(v)).set(`${HOME}assets/city-${v}.js`, 'city');
  };
  const start = (v, map) => {
    const on = {}, self = { registration: { scope: HOME }, navigator: {}, addEventListener: (name, f) => (on[name] = f) };
    vm.runInNewContext(worker(files(v, map), v), { self, caches, fetch, URL, setTimeout, clearTimeout });
    const run = (name) => { let work; on[name]({ waitUntil: (p) => (work = p) }); return work; };
    // undefined: the worker leaves it to the browser
    const get = async (path, mode = 'cors') => {
      let answer;
      on.fetch({ request: { method: 'GET', mode, url: HOME + path }, respondWith: (p) => (answer = p) });
      return answer && (await answer).text();
    };
    return { install: () => run('install'), activate: () => run('activate'), get };
  };
  return { stores, asked, net, publish, start };
}

test('the light part is kept, and nothing of the city', async () => {
  const b = browser();
  b.publish('a', '1');
  const w = b.start('a', '1');
  await w.install();
  await w.activate();
  assert.ok(!b.asked.some((u) => /city|\/t\/|ground|vietnamese/.test(u)), b.asked.join(' '));
  b.net.on = false;
  assert.equal(await w.get('', 'navigate'), html('a'));
  assert.equal(await w.get('?2d', 'navigate'), html('a'));
  for (const f of files('a', '1')) assert.equal(await w.get(f), `${f} of a`);
  assert.equal(await w.get('assets/city-a.js'), undefined);
  assert.equal(await w.get('licences-of-others', 'navigate'), undefined);
});

test('from one version to the next: never mixed, the map files are loaded only when they changed', async () => {
  const b = browser();
  b.stores.set('another game', new Map());
  b.publish('a', '1');
  const old = b.start('a', '1');
  await old.install();
  await old.activate();

  b.publish('b', '1');
  assert.equal(await old.get('', 'navigate'), html('b'), 'with internet always the newest page');
  b.asked.length = 0;
  const next = b.start('b', '1');
  await next.install();
  assert.ok(!b.asked.some((u) => u.includes('/data/')), 'the same map files come from the old store');
  b.net.on = false;
  assert.equal(await old.get('', 'navigate'), html('a'), 'a window with the old one goes on with it');
  assert.equal(await old.get('assets/index-a.js'), 'assets/index-a.js of a');
  await next.activate();
  assert.equal(await next.get('', 'navigate'), html('b'));
  assert.equal(await next.get('assets/index-b.js'), 'assets/index-b.js of b');
  assert.equal(b.stores.size, 2, 'the old store is gone, that of the other game is not');
  assert.ok(b.stores.has('another game'));

  b.net.on = true;
  b.publish('c', '2');
  const third = b.start('c', '2');
  await third.install();
  await third.activate();
  assert.equal(await third.get('data/transit.bin?v=2'), 'data/transit.bin?v=2 of c');
});

test('a version that is only half online is not taken', async () => {
  const b = browser();
  b.publish('a', '1');
  const old = b.start('a', '1');
  await old.install();
  await old.activate();
  b.publish('b', '1');
  b.net.files.set(HOME, html('c')); // the page is already newer than the list
  await assert.rejects(b.start('b', '1').install(), /another version/);
  b.publish('c', '2');
  b.net.files.delete(`${HOME}data/map.webp?v=2`);
  await assert.rejects(b.start('c', '2').install(), /404/);
  b.net.on = false;
  assert.equal(await old.get('', 'navigate'), html('a'));
});
