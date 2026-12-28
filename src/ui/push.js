// The switch for notifications while Klang Valley 3D is closed. The server (server/post.js) only gets the lines of the saved
// trips and the address that wakes this device. The names for the words are left on the device for src/offline/sw.js.

import { save, settings } from '../core/settings.js';
import { WHAT } from '../transit/notices.js';
import { el, setText, tap } from './dom.js';

const SERVER = __PUSH__; // '' as long as there is none, see server/address.js
const WEEK = 7 * 864e5;
const NOTES = 'klang-valley-3d-news'; // as in sw.js
const home = () => new URL('./', document.baseURI).href;

const bytes = (text) => Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const same = (a, b) => !a || String(new Uint8Array(a)) === String(b); // not every browser tells

// An iPhone only allows it for pages on the home screen, since iOS 16.4.
function iphoneInBrowser() {
  const m = /(?:iPhone|iPad).* OS (\d+)_(\d+)/.exec(navigator.userAgent);
  return navigator.standalone === false && !!m && Number(m[1]) + Number(m[2]) / 10 >= 16.4;
}

async function ask(path, body) {
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 15000);
  try {
    const res = await fetch(`${SERVER}${path}`, { signal: stop.signal, cache: 'no-store', ...(body && { method: 'POST', body: JSON.stringify(body) }) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

export class Push {
  constructor(ui) {
    this.ui = ui;
    this.busy = false;
    this.can = !!SERVER && __OFFLINE__ && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
    this.words = el('span');
    this.button = tap(el('button.kv-btn.kv-push-switch', { type: 'button' }, this.words), () => this.turn());
    this.note = el('p.kv-credit');
    if (this.can) this.node = el('div.kv-push', this.button, this.note);
    else if (SERVER && __OFFLINE__ && iphoneInBrowser()) {
      this.node = el('p.kv-credit.kv-push', 'For notifications on an iPhone: tap Share, then "Add to Home Screen". Open Klang Valley 3D there and save your trips again.');
    } else this.node = null;
    this.show();
    if (!this.can) return;
    ui.trips.told.add(() => this.keepUp());
    ui.finder.told.add(() => this.keepUp());
  }

  get on() {
    return !!settings.push && Notification.permission === 'granted';
  }

  show() {
    if (!this.can) return;
    const blocked = Notification.permission === 'denied';
    this.button.disabled = blocked || this.busy;
    this.button.setAttribute('aria-pressed', String(this.on));
    setText(this.words, this.busy ? 'One moment' : this.on ? 'Notifications are on. Tap to stop' : 'Send me news about my trips');
    setText(this.note, blocked ? 'Notifications are blocked in the settings of this browser.'
      : 'Our server only knows the lines of your trips, not the trips. The notice can be about another part of the line.');
  }

  lines() {
    return [...new Set(this.ui.trips.list.flatMap((t) => t.lines ?? []))].sort();
  }

  async turn() {
    if (this.busy) return;
    const { ui } = this, start = !this.on;
    this.busy = true;
    this.show();
    try {
      if (!start) await this.stop();
      else if (await Notification.requestPermission() === 'granted') {
        await this.start();
        ui.toast('Notifications are on', 'You hear of news about the lines of your saved trips');
      } else ui.toast('Notifications are not allowed', 'You can change that in the settings of the browser');
    } catch (err) {
      console.warn('push', err);
      ui.toast('That did not work', 'Try again later');
    }
    this.busy = false;
    this.show();
    this.keepUp(); // trips may have changed meanwhile
  }

  // Asks the browser for the address that wakes this device and tells it to the server.
  async start() {
    await navigator.serviceWorker.register(new URL('sw.js', document.baseURI).href);
    const late = new Promise((_, no) => setTimeout(no, 60000, new Error('the helper does not start')));
    const { pushManager } = await Promise.race([navigator.serviceWorker.ready, late]), key = bytes((await ask('/key')).key);
    let found = await pushManager.getSubscription();
    if (found && !same(found.options?.applicationServerKey, key)) {
      await found.unsubscribe();
      found = null;
    }
    found ??= await pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
    const lines = this.lines();
    await this.leaveNames(lines);
    await ask('/me', { address: found.endpoint, lines });
    save({ push: { lines: lines.join(), at: Date.now() } });
  }

  async stop() {
    if (settings.push) save({ push: null });
    const found = await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription();
    if (!found) return;
    const address = found.endpoint;
    await found.unsubscribe(); // from now on nothing can come, whatever the server does
    await ask('/me', { address, lines: [] }).catch((err) => console.warn('push', err)); // it finds out by itself
  }

  // Tells the server when the lines have changed, and once a week that this device is still there.
  async keepUp() {
    const { push } = settings;
    if (!push && !this.busy && !this.looked) {
      // The memory of the page was cleared, but the browser still has the address: nobody could switch it off.
      this.looked = true;
      this.stop().catch((err) => console.warn('push', err));
      return;
    }
    if (!this.on || this.busy || !this.ui.finder.network || (push.lines === this.lines().join() && Date.now() - push.at < WEEK)) return;
    this.busy = true;
    try {
      await this.start();
    } catch (err) {
      console.warn('push', err); // at the next start again
    }
    this.busy = false;
    this.show();
  }

  async leaveNames(lines) {
    const { network } = this.ui.finder, names = {};
    for (const line of network.lines) {
      names[line.id] = line.name;
      for (const s of network.stations) if (s.codes[line.id]) names[s.codes[line.id]] = s.name;
    }
    const store = await caches.open(`${NOTES} ${home()}`);
    await store.put(`${home()}me`, new Response(JSON.stringify({ server: SERVER, lines, names, what: WHAT })));
  }
}
