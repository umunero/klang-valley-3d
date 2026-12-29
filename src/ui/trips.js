// Saved trips: the list on the start page and in the lesson, and the pop-up when a notice touches one of them.

import { save, settings, takeOver } from '../core/settings.js';
import { MOST, keyOf, opened, packed, sameTrip, tidy } from '../transit/saved.js';
import { el, setText, show, tap } from './dom.js';
import { icon } from './icons.js';

const button = (spec, props, run, ...kids) => tap(el(spec, { type: 'button', ...props }, ...kids), run);
const nameOf = (t) => `${t.from.name} to ${t.to.name}`;

export class Trips {
  constructor(ui) {
    this.ui = ui;
    this.list = tidy(settings.trips);
    this.told = new Set(); // run when a trip was saved or deleted
    this.body = el('div.kv-warn');
    this.node = ui.sheet('Your saved trips', this.body, button('button.kv-btn.kv-btn--main', {}, () => ui.close(), 'OK'));
    this.node.classList.add('kv-warn-screen');
    this.node.addEventListener('keydown', (e) => {
      if (e.code !== 'Escape') return;
      e.stopPropagation();
      ui.close();
    });
    ui.notices.told.add(() => this.look());
    ui.finder.told.add(() => this.look());
    // An app on the home screen is often not opened anew, it only comes back.
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) return;
      ui.notices.load();
      this.catchUp();
      this.look();
    });
    addEventListener('storage', () => this.catchUp()); // another tab has saved something
  }

  // What was saved, deleted or switched in another tab counts here as well.
  catchUp() {
    if (!takeOver('trips', 'seen', 'push')) return;
    this.list = tidy(settings.trips);
    for (const run of this.told) run();
  }

  // ---------- save and delete ----------

  // Where somebody stands is no place to come back to.
  can(from, to) {
    return !!from && !!to && from.kind !== 'here' && to.kind !== 'here' && !!this.ui.finder.network;
  }

  find(from, to) {
    const trip = packed(from, to, [], this.ui.finder);
    return this.list.find((t) => sameTrip(t, trip));
  }

  write(list) {
    const kept = save({ trips: list });
    if (!kept) {
      save({ trips: this.list });
      this.ui.toast('The trip could not be saved', 'This browser does not allow it, for example in a private window');
      return;
    }
    this.list = list;
    for (const run of this.told) run();
  }

  add(from, to, route) {
    this.catchUp();
    const { finder } = this.ui, ids = route.legs.filter((g) => g.kind === 'ride').map((g) => finder.lines[g.line].id);
    const trip = packed(from, to, ids, finder), others = this.others(trip);
    if (others.length >= MOST) return void this.ui.toast(`You have ${MOST} saved trips`, 'Delete one of them first');
    this.saw(this.ui.notices.along(route).map(keyOf)); // these stand beside the button
    return this.write([...others, trip]);
  }

  drop(trip) {
    this.catchUp();
    this.write(this.others(trip));
  }

  others(trip) {
    return this.list.filter((t) => !sameTrip(t, trip));
  }

  // A button that saves a trip and takes it back. ask: gives { from, to, route } of the trip that is shown.
  keeper(ask) {
    const words = el('span'), node = button('button.kv-btn.kv-keep', { hidden: true }, () => {
      const { from, to, route } = ask(), old = this.find(from, to);
      if (old) this.drop(old);
      else this.add(from, to, route);
    }, words);
    const update = () => {
      const { from, to, route } = ask() ?? {}, can = !!route && this.can(from, to), kept = can && !!this.find(from, to);
      show(node, can);
      setText(words, kept ? 'Saved. Tap to delete' : 'Save this trip');
      node.setAttribute('aria-pressed', String(kept));
    };
    return { node, update };
  }

  // ---------- the list ----------

  // The rows of all saved trips.
  rows() {
    const hit = this.touched();
    return this.list.map((t) => el('div.kv-saved-row',
      button('button.kv-row.kv-saved-open', {}, () => this.open(t), icon('train', 20), el('span.kv-saved-name', nameOf(t), hit.has(t) && el('span.kv-saved-mark', 'See the notice'))),
      button('button.kv-btn.kv-btn--icon.kv-btn--quiet', { title: 'Delete', 'aria-label': `Delete ${nameOf(t)}` }, () => this.drop(t), icon('close', 18))));
  }

  open(trip) {
    const { ui } = this;
    if (!ui.finder.prepare()) return void ui.toast('The station names are still loading');
    const ends = opened(trip, ui.finder);
    if (!ends) return void ui.toast('This trip is not known any more', 'Delete it and save it again');
    return ui.open('learn', { ...ends, route: this.way(trip, ends) });
  }

  // ---------- warnings ----------

  // The way that was saved, or the easiest one if it is not among them any more.
  way(trip, { from, to }) {
    const { lines } = this.ui.finder, ways = this.ui.screens.get('learn').waysOf(from, to);
    const ids = (r) => r.legs.filter((g) => g.kind === 'ride').map((g) => lines[g.line].id).join();
    return (ways.find((w) => ids(w.route) === (trip.lines ?? []).join()) ?? ways[0])?.route;
  }

  // Saved trips that a notice touches now: trip -> its notices.
  touched() {
    const { ui: { notices, finder } } = this, out = new Map();
    if (!this.list.length || !finder.network || !notices.list().length) return out;
    for (const trip of this.list) {
      const ends = opened(trip, finder), route = ends && this.way(trip, ends), those = route ? notices.along(route) : [];
      if (those.length) out.set(trip, those);
    }
    return out;
  }

  // The pop-up, if there is something new for a saved trip and nothing else is open.
  look() {
    const { ui } = this;
    if (ui.current || ui.chooser || ui.check?.running || ui.game.busy || document.hidden) return;
    const { seen } = this, news = new Map();
    for (const [trip, those] of this.touched()) {
      for (const n of those) {
        const key = keyOf(n);
        if (seen.includes(key)) continue;
        if (!news.has(key)) news.set(key, { n, trips: [] });
        news.get(key).trips.push(trip);
      }
    }
    if (!news.size) return;
    this.body.replaceChildren(
      el('p', 'There is news about real trains on a trip you saved.'),
      ...[...news.values()].flatMap(({ n, trips }) => [ui.notices.node(n),
        ...trips.map((t) => button('button.kv-btn.kv-warn-trip', {}, () => this.open(t), icon('train', 18), el('span', nameOf(t))))]),
      el('p.kv-credit', 'Check ', el('a', { href: 'https://myrapid.com.my', target: '_blank', rel: 'noopener' }, 'Rapid KL'), ' before you travel.'));
    ui.open('warning');
    if (ui.current !== 'warning') return;
    this.saw([...news.keys()]);
  }

  get seen() {
    return Array.isArray(settings.seen) ? settings.seen : [];
  }

  // What is not in the file any more is forgotten, so that the list stays short.
  saw(keys) {
    if (!keys.length) return;
    takeOver('seen');
    const now = this.ui.notices.list().map(keyOf);
    save({ seen: [...new Set([...this.seen.filter((key) => now.includes(key)), ...keys])] });
  }
}
