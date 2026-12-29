// Notifications while Klang Valley 3D is closed. The server looks at public/notices.json every minute. When something new stands
// there, it wakes the devices that asked for that line. It sends them no words: the device then fetches the news itself, see
// src/offline/sw.js.
//
// What it knows of a device: the address at Google, Apple, Mozilla or Microsoft that wakes it, the lines, and when it was last seen.
// No name, no trip, no station.

import { current, timeText } from '../src/transit/notices.js';
import { keyOf } from '../src/transit/saved.js';

const MINUTE = 60e3, HOUR = 60 * MINUTE, DAY = 24 * HOUR;
const AT_ONCE = 40; // devices in a minute: a free server may ask 50 addresses at a time
const LATE = 3 * HOUR; // who could not be told until then is not told any more
const TRIES = 5;
const PASS = 12 * HOUR; // so long a pass is good, see pass()
const FORGET = 2 * DAY; // a notice that is gone may come back from an older copy of the file: that is no news
const UNSEEN = 365 * DAY; // a device that did not come back for so long is deleted
const MOST = 50000; // devices
// Only the servers that wake devices, so that nobody can make this one call others.
const HOSTS = /^(fcm\.googleapis\.com|android\.googleapis\.com|updates\.push\.services\.mozilla\.com|([\w-]+\.)+notify\.windows\.com|([\w-]+\.)+push\.apple\.com)$/;

const b64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const text64 = (value) => b64(new TextEncoder().encode(JSON.stringify(value)));

function goodAddress(text) {
  if (typeof text !== 'string' || text.length > 1000) return false;
  try {
    const url = new URL(text);
    return url.protocol === 'https:' && !url.port && !url.username && HOSTS.test(url.hostname);
  } catch {
    return false;
  }
}

export class Post {
  // run: runs a line of SQL and gives the rows. site: the address of Klang Valley 3D.
  constructor({ run, site, fetch, now = Date.now }) {
    Object.assign(this, { run, site, fetch, now, busy: false });
    run('CREATE TABLE IF NOT EXISTS keys (id INTEGER PRIMARY KEY, private TEXT, public TEXT)');
    run('CREATE TABLE IF NOT EXISTS devices (address TEXT PRIMARY KEY, lines TEXT, seen INTEGER, due INTEGER DEFAULT 0, tries INTEGER DEFAULT 0)');
    run('CREATE TABLE IF NOT EXISTS told (key TEXT PRIMARY KEY, notice TEXT, gone INTEGER DEFAULT 0)');
    run('CREATE TABLE IF NOT EXISTS passes (origin TEXT PRIMARY KEY, pass TEXT, made INTEGER)');
  }

  async answer(request) {
    const { pathname } = new URL(request.url), way = `${request.method} ${pathname}`;
    const say = (value, status = 200) => new Response(JSON.stringify(value), {
      status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*' },
    });
    if (way === 'GET /tick') return say(await this.tick());
    if (way === 'GET /key') return say({ key: (await this.keys()).public });
    if (way === 'GET /news') return say({ news: this.news() });
    if (way === 'POST /me') return say(...await this.write(request));
    return say({ error: 'Not found' }, 404);
  }

  // The pair of keys that shows Google and the others that it is always the same server. Made once, and it never leaves the store.
  async keys() {
    let [row] = this.run('SELECT private, public FROM keys');
    if (!row) {
      const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
      const own = JSON.stringify(await crypto.subtle.exportKey('jwk', pair.privateKey)), open = b64(await crypto.subtle.exportKey('raw', pair.publicKey));
      this.run('INSERT OR IGNORE INTO keys VALUES (1, ?, ?)', own, open); // two may ask at the same time
      [row] = this.run('SELECT private, public FROM keys');
    }
    return row;
  }

  // A device says which lines it wants to hear of. No lines: it is deleted. again: it was here before, so it should still be on the list.
  async write(request) {
    if (request.headers.get('Origin') !== new URL(this.site).origin) return [{ error: 'Only from Klang Valley 3D' }, 403];
    let wish;
    try {
      const text = await request.text();
      wish = text.length < 2000 ? JSON.parse(text) : null;
    } catch {
      wish = null;
    }
    const { address, lines, again } = wish ?? {};
    if (!goodAddress(address) || !Array.isArray(lines) || lines.length > 12 || !lines.every((l) => /^[A-Z]{2}$/.test(l))) return [{ error: 'Not understood' }, 400];
    if (!lines.length) {
      this.run('DELETE FROM devices WHERE address = ?', address);
      return [{ lines }];
    }
    const [known] = this.run('SELECT 1 FROM devices WHERE address = ?', address);
    if (!known && again) return [{ lines, gone: true }]; // deleted in send(): this address wakes nobody, it needs another one
    if (!known && this.run('SELECT COUNT(*) AS n FROM devices')[0].n >= MOST) return [{ error: 'Full' }, 503];
    this.run('INSERT INTO devices (address, lines, seen) VALUES (?, ?, ?) ON CONFLICT (address) DO UPDATE SET lines = excluded.lines, seen = excluded.seen',
      address, ` ${[...new Set(lines)].sort().join(' ')} `, this.now());
    return [{ lines }];
  }

  news() {
    return this.run('SELECT key, notice FROM told WHERE gone = 0').map((r) => ({ ...JSON.parse(r.notice), key: r.key }));
  }

  // ---------- every minute ----------

  async tick() {
    if (this.busy) return { busy: true };
    this.busy = true;
    try {
      const fresh = await this.look();
      return { fresh, sent: await this.send() };
    } finally {
      this.busy = false;
    }
  }

  // Reads the notices and marks the devices that have to hear of a new one. Gives how many are new.
  async look() {
    let file;
    try {
      const res = await this.fetch(new URL('notices.json', this.site).href, { signal: AbortSignal.timeout(10000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      file = await res.json();
      if (!Array.isArray(file?.notices)) throw new Error('no notices');
    } catch (err) {
      console.warn('notices.json', err.message); // the next minute again
      return 0;
    }
    const now = this.now(), list = new Map(current(file, now).map((n) => [keyOf(n), n]));
    const known = new Map(this.run('SELECT key, gone FROM told').map((r) => [r.key, r.gone]));
    let fresh = 0;
    for (const [key, n] of list) {
      if (known.get(key) > 0) this.run('UPDATE told SET gone = 0 WHERE key = ?', key);
      if (known.has(key)) continue;
      const { kind, what, line, stations, text, soon } = n;
      this.run('INSERT INTO told (key, notice) VALUES (?, ?)', key, JSON.stringify({ kind, what, line, stations, text, soon, at: timeText(n.start) }));
      if (/^[A-Z]{2}$/.test(line)) this.run('UPDATE devices SET due = ?, tries = 0 WHERE lines LIKE ?', now, `% ${line} %`);
      fresh++;
    }
    for (const [key, gone] of known) {
      if (list.has(key)) continue;
      if (!gone) this.run('UPDATE told SET gone = ? WHERE key = ?', now, key);
      else if (now - gone > FORGET) this.run('DELETE FROM told WHERE key = ?', key);
    }
    if (now % DAY < MINUTE) this.run('DELETE FROM devices WHERE seen < ?', now - UNSEEN);
    return fresh;
  }

  // Wakes the next devices. Gives how many could be woken.
  async send() {
    const rows = this.run('SELECT address, due FROM devices WHERE due > ? AND tries < ? ORDER BY tries, due LIMIT ?', this.now() - LATE, TRIES, AT_ONCE);
    if (!rows.length) return 0;
    const passes = new Map(), keys = await this.keys();
    const pass = (origin) => {
      if (!passes.has(origin)) passes.set(origin, this.pass(origin, keys.private));
      return passes.get(origin);
    };
    const done = await Promise.all(rows.map(async ({ address, due }) => {
      let status = 0;
      try {
        const res = await this.fetch(address, {
          method: 'POST',
          // Topic: when a phone was off, only the last call waits for it.
          headers: { Authorization: `vapid t=${await pass(new URL(address).origin)}, k=${keys.public}`, TTL: String(6 * 3600), Urgency: 'high', Topic: 'trains' },
          redirect: 'manual',
          signal: AbortSignal.timeout(10000),
        });
        ({ status } = res);
        if (res.ok) await res.body?.cancel();
        else console.warn('push', new URL(address).host, status, (await res.text()).slice(0, 200)); // why Google or Apple said no
      } catch (err) {
        console.warn('push', err.message);
      }
      if (status === 404 || status === 410) this.run('DELETE FROM devices WHERE address = ?', address); // no such device any more
      else if (status >= 200 && status < 300) {
        this.run('UPDATE devices SET due = 0, tries = 0 WHERE address = ? AND due = ?', address, due);
        return true;
      } else this.run('UPDATE devices SET tries = tries + 1 WHERE address = ?', address);
      return false;
    }));
    return done.filter(Boolean).length;
  }

  // The signed pass for one of the servers that wake devices (RFC 8292). It is kept, and used for half of the time that it is good: Apple wants no new one
  // within an hour.
  async pass(origin, own) {
    const now = this.now(), [kept] = this.run('SELECT pass FROM passes WHERE origin = ? AND made > ?', origin, now - PASS / 2);
    if (kept) return kept.pass;
    const key = await crypto.subtle.importKey('jwk', JSON.parse(own), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
    const words = `${text64({ typ: 'JWT', alg: 'ES256' })}.${text64({ aud: origin, exp: Math.floor((now + PASS) / 1000), sub: this.site })}`;
    const pass = `${words}.${b64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(words)))}`;
    this.run('DELETE FROM passes WHERE made < ?', now - PASS);
    this.run('INSERT OR REPLACE INTO passes VALUES (?, ?, ?)', origin, pass, now);
    return pass;
  }
}
