// The switch for notifications while Klang Valley 3D is closed. The server (server/post.js) only gets the lines of the saved
// trips and the address that wakes this device. The names for the words are left on the device for src/offline/sw.js.
// It must not say "on" when nothing can come: see look().

import { save, settings, takeOver } from '../core/settings.js';
import { WHAT } from '../transit/notices.js';
import { el, setClass, setText, show, tap } from './dom.js';

const SERVER = __PUSH__; // '' as long as there is none, see server/address.js
const MINUTE = 60e3, DAY = 864e5;
const NOTES = 'klang-valley-3d-news'; // as in sw.js
const home = () => new URL('./', document.baseURI).href;

const bytes = (text) => Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const same = (a, b) => !a || String(new Uint8Array(a)) === String(b); // not every browser tells

// An iPhone only allows it for pages on the home screen, since iOS 16.4.
function iphoneInBrowser() {
  const m = /(?:iPhone|iPad).* OS (\d+)_(\d+)/.exec(navigator.userAgent);
  return navigator.standalone === false && !!m && Number(m[1]) + Number(m[2]) / 10 >= 16.4;
}

// Waits for something, but not for ever.
async function within(ms, work, why) {
  let timer;
  const late = new Promise((_, no) => { timer = setTimeout(no, ms, new Error(why)); });
  try {
    return await Promise.race([work, late]);
  } finally {
    clearTimeout(timer);
  }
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
    this.wakes = true; // does the browser have an address that wakes this device? As long as nobody has looked, we believe it
    this.last = Promise.resolve(); // what is being done, see next()
    this.can = !!SERVER && __OFFLINE__ && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
    this.words = el('span');
    this.button = tap(el('button.kv-btn.kv-push-switch', { type: 'button' }, this.words), () => this.turn());
    this.note = el('p.kv-credit');
    if (this.can) this.node = el('div.kv-push', this.button, this.note);
    else if (SERVER && __OFFLINE__ && iphoneInBrowser()) {
      this.node = el('p.kv-credit.kv-push', 'For notifications on an iPhone: tap Share, then "Add to Home Screen". Open Klang Valley 3D there and save your trips again.');
    } else this.node = null;
    this.show();
    ui.trips.told.add(() => this.show());
    if (!this.can) return;
    ui.trips.told.add(() => this.keepUp());
    ui.finder.told.add(() => this.keepUp());
    document.addEventListener('visibilitychange', () => this.keepUp()); // an app on the home screen often only comes back
    addEventListener('online', () => this.keepUp());
  }

  get on() {
    return !!settings.push?.at && Notification.permission === 'granted' && this.wakes;
  }

  // Somebody switched it on, but nothing can come any more. For example, the app was installed afterwards on an Android phone: it needs a permission of its own,
  // and Chrome throws the address away.
  get stopped() {
    return !!settings.push?.at && !this.on;
  }

  show() {
    if (!this.node) return;
    show(this.node, this.lines().length > 0); // a way on foot has no line to hear of
    if (!this.can) return;
    const { busy, on, stopped } = this, { permission } = Notification, blocked = permission === 'denied';
    this.button.disabled = blocked || busy;
    this.button.setAttribute('aria-pressed', String(on));
    setText(this.words, busy ? 'One moment' : on ? 'Notifications are on. Tap to stop' : stopped ? 'Switch notifications on again' : 'Send me news about my trips');
    setText(this.note, blocked ? 'Notifications are blocked in the settings of this browser.'
      : stopped && permission === 'granted' ? 'They have stopped. As soon as this page has internet, it tries to switch them on by itself.'
      : stopped ? 'They have stopped. This device needs your permission again, for example because you installed the app later.'
      : 'For this, our server keeps only the lines of your trips, an address that wakes this device, and when you last opened this page. A notice can be about another part of the line.');
    setClass(this.node, 'kv-push--stopped', stopped && !blocked);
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
      if (!start) await this.next(() => this.stop());
      else if (await Notification.requestPermission() === 'granted') { // first of all: Safari only asks right after a tap
        await this.next(() => this.start());
        ui.toast('Notifications are on', 'You hear of news about the lines of your saved trips');
      } else {
        ui.toast('Notifications are not allowed', 'You can change that in the settings of the browser');
        await this.next(() => this.stop()); // or they would read for ever that it has stopped
      }
    } catch (err) {
      console.warn('push', err);
      if (!settings.push?.at) save({ push: null }); // it does not come on later by itself
      ui.toast('That did not work', 'Try again later');
    }
    this.busy = false;
    this.show();
    this.keepUp(); // trips may have changed meanwhile
  }

  // One after the other: what is tapped, and the looks in between.
  next(run) {
    const done = this.last.then(run);
    this.last = done.catch(() => {});
    return done;
  }

  // What the browser has to wake this device, if anything.
  async address() {
    const found = await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription();
    this.wakes = !!found;
    return found;
  }

  // From now on nothing can come to this address, whatever the server does.
  async drop(found) {
    await found.unsubscribe();
    this.wakes = false;
  }

  // Asks the browser for the address that wakes this device and tells it to the server. again: the server was told before, so it should know it.
  async start(again = !!settings.push?.lines) {
    if (!settings.push) save({ push: { lines: '', at: 0 } }); // or another tab takes the address for one that nobody wants, see look()
    await navigator.serviceWorker.register(new URL('sw.js', document.baseURI).href);
    const { pushManager } = await within(60000, navigator.serviceWorker.ready, 'the helper does not start'), key = bytes((await ask('/key')).key);
    let found = await pushManager.getSubscription();
    if (found && !same(found.options?.applicationServerKey, key)) {
      await this.drop(found);
      found = null;
    }
    again &&= !!found;
    found ??= await pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
    const lines = this.lines();
    await this.leaveNames(lines);
    const { gone } = await ask('/me', { address: found.endpoint, lines, again });
    if (gone) { // Google or Apple did not know the address any more. Another one is needed.
      await this.drop(found);
      return this.start(false);
    }
    takeOver('push');
    if (!settings.push) return this.stop(); // switched off in another tab meanwhile
    save({ push: { lines: lines.join(), at: Date.now() } });
    this.wakes = true;
  }

  async stop() {
    if (settings.push) save({ push: null });
    const found = await this.address();
    if (!found) return;
    const address = found.endpoint;
    await this.drop(found);
    await ask('/me', { address, lines: [] }).catch((err) => console.warn('push', err)); // it finds out by itself
  }

  // When it does not work, for example without internet, it tries again after a minute, and then waits twice as long every time: the server may be the one
  // that is down, with many pages open.
  keepUp(pause = MINUTE) {
    const done = (err) => {
      this.show();
      clearTimeout(this.timer);
      if (!err) return;
      console.warn('push', err);
      this.timer = setTimeout(() => this.keepUp(2 * pause), pause);
    };
    this.next(() => this.look()).then(() => done(), done);
  }

  // Can this device still be woken? Another tab may have switched it off, the browser may have dropped the address, the lines may have changed, and the
  // server may have deleted it: that one is asked once a day. Only the tab that somebody looks at does all this.
  async look() {
    const { ui } = this;
    if (document.hidden || !ui.finder.network) return;
    ui.trips.catchUp();
    const { push } = settings, lines = this.lines().join(), found = await this.address();
    if (!push) {
      // The memory of the page was cleared, but the browser still has the address: nobody could switch it off.
      if (found) await this.stop();
    } else if (Notification.permission === 'granted' && (lines !== push.lines || (lines && !(found && Date.now() - push.at < DAY)))) await this.start();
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
