// The button "back" of a phone, the swipe from the edge and the arrow of a browser. One press closes what lies on top: a list or a screen, and from
// the 3D city it leads to the guide. Only from the guide it leaves the page.
//
// A browser keeps a list of entries, and a press goes to the one before. So everything that is opened over the guide gets an entry of its own, always
// with the same address, and history.state.over says what was open there: ['city', 'map']. What is closed in another way, with its cross or a
// button, takes its entry away again: the page itself goes back to the one before.

import { leaving } from '../core/device.js';

const AGAIN = ['map', 'learn', 'settings', 'help']; // what "forward" can open again
const TAP = 300; // milliseconds after which the finger that opened something is gone again
const LONG = 5000; // milliseconds after which a browser that was sent to another entry has not gone there

const checking = (check) => check.running && check.stopped === null;

export class Back {
  constructor(ui) {
    this.ui = ui;
    this.at = this.entry.length; // how many things are open at the entry where the browser is, or where this page has sent it
    this.touched = false; // whether somebody has touched the page since the last press. For Chrome a tap, a drag and a click count, too, and scrolling does not.
    addEventListener('popstate', () => this.came());
    addEventListener('pointerup', () => (this.touched = true), true);
    // Somebody comes back from another page, and the browser has kept this one just as it was.
    addEventListener('pageshow', (e) => {
      if (!e.persisted) return;
      this.touched = leaving.now = false;
      this.changed();
    });
  }

  // What lies over the guide, the lowest first.
  get over() {
    const { chooser, check, current, intro, screens } = this.ui;
    return [!intro.open && 'city', current === 'camera' && screens.get(current).back, current, checking(check) && 'checking', chooser && 'list'].filter(Boolean);
  }

  get entry() {
    return history.state?.over ?? [];
  }

  // Is an entry of this page still there after this one? Old browsers do not say.
  get ahead() {
    const { navigation } = globalThis;
    return navigation?.entries()[navigation.currentEntry?.index + 1]?.sameDocument;
  }

  // To be called when something was opened or closed. Several changes in one go count as one, as on the way from the lesson into the city. A new
  // entry waits until the finger is gone: only then it is a tap for the browsers, and they pass over entries that were added without one.
  changed() {
    clearTimeout(this.soon);
    this.soon = setTimeout(() => this.settle(), this.over.length > this.entry.length ? TAP : 0);
  }

  // Everything that is open gets its entry, and nothing else keeps one.
  settle() {
    const { entry, over } = this, { length } = entry;
    if (leaving.now || (this.at !== length && performance.now() - this.sent < LONG)) return; // it is on its way, and came() goes on from there
    this.at = length;
    if (over.length < length) return void this.go(over.length - length);
    // Where a page adds an entry after a press and before the next touch, Chrome passes over all of its entries: one more press would leave the
    // page. An entry that is still there from before is not a new one.
    if (over.length > length && !this.touched && this.ahead) return void this.go(1);
    try {
      if (String(entry) !== String(over.slice(0, length))) history.replaceState({ over: over.slice(0, length) }, '');
      for (; this.at < over.length; this.at++) history.pushState({ over: over.slice(0, this.at + 1) }, '');
    } catch {
      // Some browsers allow only so many in a short time. The next change makes up for it.
    }
  }

  go(steps) {
    this.at += steps;
    this.sent = performance.now();
    history.go(steps); // it gets there a moment later, see came()
  }

  // The browser has come to another entry. If this page has not sent it there, somebody has pressed "back" or "forward".
  came() {
    const { entry } = this, steps = this.at - entry.length;
    this.at = entry.length;
    if (steps) this.touched = leaving.now = false; // a press also stops a page that is loading
    // One step for every press and not more: what comes up by itself when something is closed stays, such as news about a saved trip.
    for (let i = 0; i < steps; i++) this.close();
    if (steps < 0) this.open(entry);
    this.changed();
  }

  close() {
    const { ui } = this;
    if (ui.chooser) ui.chooser.done(-1);
    else if (checking(ui.check)) ui.check.stop();
    else if (ui.current === 'camera') ui.screens.get('camera').leave(); // to the map or the lesson, like its cross
    else if (ui.current) ui.close();
    else ui.intro.comeBack();
  }

  // Opens again what was closed, as far as it can. For the rest settle() sends the browser back again.
  open(entry) {
    const { ui } = this;
    for (const name of entry.slice(this.over.length)) {
      if (name === 'city' && ui.intro.walked) ui.intro.begin();
      else if (AGAIN.includes(name)) ui.open(name);
      else return;
    }
  }
}
