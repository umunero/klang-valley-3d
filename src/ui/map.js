// The map screen (key M): the big map with a panel to plan a trip by train, look at the eight
// lines and their stations, find places, and see which roads are jammed. On narrow phones the panel is a sheet at the bottom.

import './map.css';
import { doorName } from '../../shared/doors.js';
import { bridgeName } from '../../shared/footways.js';
import { LANDMARKS } from '../../shared/landmarks.js';
import { canPoint } from './camera.js';
import { badge, el, setText, show, tap } from './dom.js';
import { Combo, distance, farText } from './finder.js';
import { icon } from './icons.js';
import { MapView } from './mapview.js';
import { Traffic } from './traffic.js';

const REPLAN = 5; // seconds between new "next train" answers
const TABS = [['route', 'Route'], ['lines', 'Lines'], ['places', 'Places'], ['traffic', 'Traffic']];
const QUICK = ['KL Sentral', 'KLCC', 'Bukit Bintang', 'KLIA T1', 'Batu Caves', 'Sunway Pyramid'];

const mins = (s) => (s < 30 ? 'under 1 min' : `${Math.round(s / 60)} min`);
const soon = (s) => (s < 30 ? 'now' : `${Math.max(1, Math.round(s / 60))} min`);
const many = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const two = (n) => String(n).padStart(2, '0');
const clockAt = (ms) => `${two(new Date(ms).getHours())}:${two(new Date(ms).getMinutes())}`;

const button = (spec, props, run, ...kids) => tap(el(spec, { type: 'button', ...props }, ...kids), run);
const CLICK = matchMedia('(pointer: coarse)').matches ? 'tap' : 'click';
const HERE = { kind: 'here', name: 'Where I am' };
const MIDDLE = { x: 0, z: 0, turn: 0 }; // where the map opens when there is no player yet

// ---------- one way of making the trip ----------

class TripCard {
  constructor(planner, route, index) {
    this.planner = planner;
    this.route = route;
    this.index = index;
    this.open = false;
    this.unfolded = new Set(); // rides whose stations are listed
    this.minutes = el('span.kv-trip-min');
    this.arrive = el('span.kv-trip-arrive');
    this.tag = el('span.kv-trip-tag');
    this.bar = el('span.kv-tripbar', { 'aria-hidden': 'true' });
    this.summary = el('span.kv-trip-sum');
    this.head = el('button.kv-trip-head', { type: 'button', 'aria-expanded': 'false' },
      el('span.kv-trip-top', el('span.kv-trip-time', this.minutes, el('span.kv-trip-unit', ' min')), this.arrive, this.tag),
      this.bar, this.summary);
    this.steps = el('ol.kv-steps');
    this.notes = el('div.kv-trip-notes');
    this.actions = el('div.kv-trip-actions');
    this.body = el('div.kv-trip-body', { hidden: true }, this.actions, this.steps, this.notes);
    this.news = el('div.kv-trip-news', { hidden: true });
    this.node = el('div.kv-trip', this.head, this.news, this.body);
  }

  get signature() {
    return this.route.legs.map((g) => `${g.kind[0]}${g.line ?? ''}${g.kind === 'ride' ? `:${g.d}:${g.stations.join('.')}` : ''}`).join(' ');
  }

  setOpen(on) {
    this.open = on;
    this.body.hidden = !on;
    this.node.classList.toggle('kv-open', on);
    this.head.setAttribute('aria-expanded', String(on));
  }

  get lines() {
    return this.planner.network.lines;
  }

  exit(spot) {
    if (spot.door !== undefined) return doorName(this.planner.doors[spot.station][spot.door]);
    if (spot.bridge) return bridgeName(spot);
    const name = this.planner.network.stations[spot.station]?.exits?.[spot.exit ?? 0]?.name;
    return name ? `exit ${name}` : 'the exit';
  }

  // Writes the times and steps again, but only when something in them has changed.
  render(now, tag, notes, notices, news) {
    const r = this.route;
    const words = `${Math.round(r.total)} ${Math.floor((now + r.total * 1000) / 60000)} ${this.signature} ${tag} ${[...this.unfolded]} ${notes.join()} ${JSON.stringify(news)}`;
    if (words === this.words) return;
    this.words = words;
    setText(this.minutes, String(Math.max(1, Math.round(r.total / 60))));
    setText(this.arrive, `arrive ${clockAt(now + r.total * 1000)}`);
    setText(this.tag, tag);
    show(this.tag, !!tag);
    this.bar.replaceChildren(...r.legs.map((g) => this.segment(g)));
    const changes = r.changes ? many(r.changes, 'change') : r.stops ? 'No changes' : 'On foot';
    setText(this.summary, [changes, `${farText(r.metres)} on foot`, r.stops && many(r.stops, 'stop')].filter(Boolean).join(' · '));
    this.head.setAttribute('aria-label', `Route ${this.index + 1}: ${Math.round(r.total / 60)} minutes, ${this.summary.textContent}, ${this.lineWords()}`);
    const focused = this.steps.contains(document.activeElement) ? document.activeElement.dataset.ride : null;
    this.steps.replaceChildren(this.end(r.start.name, clockAt(now), 'start'), ...this.items(), this.end(r.end.name, clockAt(now + r.total * 1000), 'end'));
    if (focused != null) this.steps.querySelector(`[data-ride="${focused}"]`)?.focus({ preventScroll: true });
    this.news.replaceChildren(...notices.nodes(news));
    show(this.news, news.length > 0);
    this.notes.replaceChildren(...notes.map((n) => el('p.kv-note', n)));
  }

  lineWords() {
    return this.route.legs.filter((g) => g.kind === 'ride').map((g) => this.lines[g.line].name).join(', then ') || 'walking only';
  }

  segment(g) {
    const part = el(`span.kv-seg.kv-seg--${g.kind}`, { style: `flex-grow:${Math.max(1, g.seconds)}`, title: `${g.kind} ${mins(g.seconds)}` });
    if (g.kind === 'ride') {
      const b = badge(this.lines[g.line]);
      part.style.background = b.style.background;
      part.style.color = b.style.color;
      part.textContent = b.textContent;
    }
    return part;
  }

  end(name, time, which) {
    return el(`li.kv-step.kv-step--${which}`, el('span.kv-step-mark'), el('span.kv-step-words', el('span.kv-step-title', name)), el('span.kv-step-time', time));
  }

  step(kind, title, sub, seconds, ...more) {
    return el(`li.kv-step.kv-step--${kind}`, el('span.kv-step-mark'),
      el('span.kv-step-words', el('span.kv-step-title', title), sub && el('span.kv-step-sub', sub), ...more),
      el('span.kv-step-time', mins(seconds)));
  }

  // The legs as lines of text. A walk to a station and the way in are one step, the same at the end.
  items() {
    const { legs } = this.route;
    const out = [];
    let t = 0;
    for (let i = 0; i < legs.length; i++) {
      const g = legs[i], next = legs[i + 1];
      if (g.kind === 'walk' && g.part === 'street' && next?.part === 'in') {
        out.push(this.step('walk', `Walk to ${next.to.name}, ${this.exit(next.from)}`, `${farText(g.metres)}, then ${mins(next.seconds)} to the platform`, g.seconds + next.seconds));
        t += next.seconds;
        i++;
      } else if (g.part === 'out' && next?.part === 'street') {
        out.push(this.step('walk', `Walk to ${next.to.name}`, `Leave ${g.from.name} station by ${this.exit(g.to)}, ${farText(next.metres)} on foot`, g.seconds + next.seconds));
        t += next.seconds;
        i++;
      } else if (g.kind === 'walk') out.push(this.walkStep(g));
      else if (g.kind === 'wait') out.push(this.waitStep(g));
      else if (g.kind === 'change') out.push(this.changeStep(g, legs.slice(i + 1).find((o) => o.kind === 'ride')));
      else out.push(this.rideStep(g, i, t));
      t += g.seconds;
    }
    return out;
  }

  walkStep(g) {
    if (g.part === 'in') return this.step('walk', 'Go to the platform', `At ${g.to.name} station`, g.seconds);
    if (g.part === 'out') return this.step('walk', `Leave ${g.from.name} station`, `By ${this.exit(g.to)}`, g.seconds);
    return this.step('walk', `Walk to ${g.to.name}`, farText(g.metres), g.seconds);
  }

  waitStep(g) {
    const lines = g.any ?? [g];
    const every = Math.max(1, Math.round(g.headway / lines.length / 60));
    const either = g.any ? `Take the ${lines.map((c) => this.lines[c.line].id).join(' or ')} train, whichever comes first. ` : '';
    return this.step('wait', 'Wait for the train', `${either}A train every ${many(every, 'minute')}`, g.seconds);
  }

  changeStep(g, ride) {
    const title = ride ? `Change to the ${this.lines[ride.line].name}` : `Walk to ${g.to.name}`;
    if (g.from.name !== g.to.name) {
      return this.step('change', title, `Walk ${farText(g.metres)} from ${g.from.name} to ${g.to.name} station`, g.seconds);
    }
    const far = g.metres > 60 ? `, ${farText(g.metres)} on foot` : '';
    return this.step('change', title, g.same ? 'Stay on the same platform' : `Go to the other platform at ${g.to.name}${far}`, g.seconds);
  }

  rideStep(g, i, before) {
    const line = this.lines[g.line];
    const stations = this.planner.network.stations;
    const towards = [...new Set((g.any ?? [g]).map((c) => c.towards))].join(' or ');
    const count = g.stations.length - 1;
    const goal = stations[g.stations[count]].name;
    const open = this.unfolded.has(i);
    const times = open && this.planner.along(line, g.d);
    const toggle = button('button.kv-fold', { 'aria-expanded': String(open), 'data-ride': i }, () => this.fold(i), `${many(count, 'stop')}, get off at ${goal}`);
    const list = open && el('ol.kv-fold-list', ...g.stations.map((id, k) => el('li',
      el('span', stations[id].name), el('span.kv-fold-min', `${Math.round((before + times[g.i + k].seconds - times[g.i].seconds) / 60)} min`))));
    const node = this.step('ride', `${line.name}`, `To ${towards}`, g.seconds, toggle, list);
    node.querySelector('.kv-step-title').prepend(badge(line));
    node.style.setProperty('--line-color', line.color);
    return node;
  }

  fold(i) {
    if (!this.unfolded.delete(i)) this.unfolded.add(i);
    this.words = '';
    this.onFold?.();
  }
}

// ---------- the screen ----------

export class MapScreen {
  constructor(ui) {
    this.full = true; // nothing of the city can be seen behind it
    this.ui = ui;
    this.game = ui.game;
    this.finder = ui.finder;
    this.tab = 'route';
    this.from = null; // set when the map opens: where the player is, if there is one
    this.to = null;
    this.typical = false;
    this.cards = [];
    this.group = null; // the station whose card is shown
    this.line = null; // the line that is open
    this.direction = 0;
    this.found = null; // the place picked in the places tab
    this.sheet = 'half';
    this.opened = false;
    this.onKey = (e) => this.key(e);
    this.build();
  }

  build() {
    this.canvas = el('canvas.kv-map-canvas', { tabindex: 0, 'aria-label': 'Map of the Klang Valley. Arrow keys move it, plus and minus zoom.' });
    this.view = new MapView(this.canvas, this.game, { onTap: (p) => this.tapped(p) });
    const tool = (name, label, run) => button(`button.kv-btn.kv-btn--icon.kv-tool-${name}`, { title: label, 'aria-label': label }, run, icon(name, 20));
    this.tools = el('div.kv-map-tools.kv-paper', tool('plus', 'Zoom in (+)', () => this.view.zoom(1.8, undefined, true)),
      tool('minus', 'Zoom out (-)', () => this.view.zoom(1 / 1.8, undefined, true)), tool('locate', 'Where am I', () => this.locate()));
    this.credit = el('a.kv-map-credit', { href: 'https://www.openstreetmap.org/copyright', target: '_blank', rel: 'noopener' }, '© OpenStreetMap contributors');
    this.tabs = TABS.map(([id, name]) => button('button.kv-tab', { role: 'tab', 'aria-selected': 'false', id: `kv-tab-${id}` }, () => this.setTab(id), name));
    const tablist = el('div.kv-tabs', { role: 'tablist', 'aria-label': 'Route, lines, places, traffic' }, ...this.tabs);
    tablist.addEventListener('keydown', (e) => this.tabKeys(e));
    this.grip = el('button.kv-map-grip', { type: 'button', 'aria-label': 'Make the panel larger or smaller' }, el('span'));
    const close = button('button.kv-btn.kv-btn--icon.kv-btn--quiet', { 'aria-label': 'Close the map (Esc)', title: 'Close (Esc)' }, () => this.ui.close(), icon('close', 20));
    this.head = el('div.kv-map-head', this.grip, el('div.kv-map-bar', tablist, close));
    this.body = el('div.kv-map-body', { role: 'tabpanel' });
    this.panel = el('section.kv-map-panel.kv-paper', { 'aria-label': 'Trip planner', tabIndex: -1 }, this.head, this.body);
    this.traffic = new Traffic(this);
    this.node = el('div.kv-screen.kv-map', { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Map and route planner' },
      this.canvas, this.traffic.layer.canvas, this.traffic.note, this.tools, this.credit, this.panel);
    this.ui.trips.told.add(() => this.cards.forEach((c) => c.keep?.update()));
    this.dragSheet();
    this.buildRoute();
    this.buildPlaces();
  }

  // ---------- what the finder knows ----------

  get network() {
    return this.finder.network;
  }

  get lines() {
    return this.finder.lines;
  }

  get planner() {
    return this.finder.planner;
  }

  get groups() {
    return this.finder.groups;
  }

  get places() {
    return this.finder.places;
  }

  here() {
    return this.playing ? this.finder.here() : null;
  }

  value(entry) {
    return this.finder.value(entry);
  }

  suggestions(box, text) {
    return this.finder.suggestions(text, box === this.fromBox, !this.playing);
  }

  // Everything that needs the train network, once.
  prepare() {
    if (this.prepared) return true;
    if (!this.finder.prepare()) return false;
    this.prepared = true;
    this.view.setNetwork(this.network);
    if (this.places) this.named(this.places);
    this.finder.told.add((data) => this.named(data));
    return true;
  }

  // The names of towns for the map, and better suggestions in a field that is open.
  named(data) {
    if (!data) return;
    const rank = { place0: 0, place1: 1, place2: 2 };
    this.view.setAreas(data.n.map((name, i) => ({ name, x: data.x[i], z: data.z[i], rank: rank[data.kinds[data.k[i]]] })).filter((a) => a.rank !== undefined));
    const open = [this.fromBox, this.toBox, this.placeBox].find((c) => c.open);
    open?.suggest(open.input.value);
  }

  // ---------- opening, closing, keys ----------

  open(arg) {
    this.ui.notices.load();
    this.playing = !!this.game.player && this.ui.intro.walked; // a player walks about in the city
    this.node.classList.toggle('kv-map--no-go', !this.playing || !this.game.go);
    this.layout();
    this.resized = () => this.layout();
    addEventListener('resize', this.resized);
    addEventListener('keydown', this.onKey, true);
    this.late = null;
    if (this.prepare()) this.enter(arg);
    else {
      this.late = { arg };
      this.body.replaceChildren(el('p.kv-note', { role: 'status' }, 'The train lines are still loading ...'));
    }
  }

  // The second half of opening, as soon as the train network is there.
  enter(arg) {
    this.view.resize();
    const player = this.game.player ?? MIDDLE;
    this.view.setPlayer(player.x, player.z, player.turn);
    const at = this.view.toScreen(player.x, player.z);
    const gone = at.x < this.view.insets.left || at.x > this.view.w || at.y < 0 || at.y > this.view.h - this.view.insets.bottom;
    if (!this.opened || (gone && this.tab !== 'traffic')) this.view.show(player.x, player.z, this.opened ? this.view.view.k : 0.11, false);
    this.opened = true;
    const guide = this.game.guide?.route;
    this.view.nobody = !this.playing;
    if (this.playing) this.from ??= HERE;
    else if (this.from === HERE) this.from = null;
    this.fromBox.set(this.from);
    this.fromBox.input.placeholder = this.playing ? 'Where I am' : 'Station or place';
    if (guide && !this.to) this.to = this.finder.valueOf(guide.to, guide.end);
    if (arg?.to) {
      [this.from, this.to] = [arg.from, arg.to];
      if (this.tab !== 'route') this.setTab('route');
      for (const [box, value] of [[this.fromBox, this.from], [this.toBox, this.to]]) box.set(value);
    }
    if (arg?.station !== undefined) this.showStation(this.groups.of.get(arg.station));
    else this.render();
    if (this.tab === 'route' && this.to) this.plan(!!arg?.to);
    this.since = 0;
    // The panel has the focus, not a field: M still closes the map, and Tab starts at the tabs.
    this.panel.focus({ preventScroll: true });
    this.view.dirty = true;
  }

  close() {
    this.late = null;
    removeEventListener('resize', this.resized);
    removeEventListener('keydown', this.onKey, true);
    this.view.rest();
    for (const box of [this.fromBox, this.toBox, this.placeBox]) box.close();
  }

  key(e) {
    if (this.ui.chooser || e.ctrlKey || e.metaKey || e.altKey) return;
    const typing = e.target.closest?.('input[type="text"]');
    let used = true;
    if (e.code === 'Escape') {
      const open = [this.fromBox, this.toBox, this.placeBox].find((c) => c.open);
      if (open) open.close();
      else this.ui.close();
    } else if (typing) used = false;
    else if (e.code === 'Equal' || e.code === 'NumpadAdd') this.view.zoom(1.5, undefined, true);
    else if (e.code === 'Minus' || e.code === 'NumpadSubtract') this.view.zoom(1 / 1.5, undefined, true);
    else if (e.target === this.canvas && e.code.startsWith('Arrow')) {
      const [dx, dy] = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.code];
      this.view.pan(dx * 90, dy * 90, true);
    } else used = false;
    if (!used) return;
    e.preventDefault();
    e.stopImmediatePropagation();
  }

  tabKeys(e) {
    const step = e.code === 'ArrowRight' ? 1 : e.code === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const i = (TABS.findIndex(([id]) => id === this.tab) + step + TABS.length) % TABS.length;
    this.setTab(TABS[i][0]);
    this.tabs[i].focus();
  }

  // ---------- size: a panel at the side, or a sheet from the bottom ----------

  layout() {
    const wide = innerWidth, high = innerHeight;
    const sheet = wide <= 700;
    this.node.classList.toggle('kv-map--sheet', sheet);
    this.node.classList.toggle('kv-map--full', sheet && this.sheet === 'full');
    this.node.classList.toggle('kv-map--low', !sheet && high <= 520);
    const side = sheet ? 0 : wide <= 900 ? 340 : 400;
    const height = sheet ? this.sheetHeight() : 0;
    this.node.style.setProperty('--side', `${side}px`);
    this.node.style.setProperty('--sheet', `${height}px`);
    // With the sheet fully up there is hardly any map left, so the map stays where it was.
    // The zoom buttons at the right also need room.
    const tools = this.node.classList.contains('kv-map--low') ? 0 : 56;
    this.view.setInsets({ left: side, right: tools, bottom: this.sheet === 'full' && sheet ? Math.round(high * 0.55) : height });
    this.traffic.layer.covered = sheet && this.sheet === 'full'; // then nobody sees its dots
  }

  sheetHeight(state = this.sheet) {
    const high = innerHeight;
    if (state === 'peek') return 196;
    return state === 'full' ? high - 56 : Math.round(high * 0.55);
  }

  setSheet(state) {
    this.sheet = state;
    this.layout();
  }

  expand() {
    if (this.node.classList.contains('kv-map--sheet')) this.setSheet('full');
  }

  // The head of the sheet can be pulled up and down.
  dragSheet() {
    let from = null;
    const reach = (y) => Math.max(120, Math.min(innerHeight - 56, from.high + from.y - y));
    this.head.addEventListener('pointerdown', (e) => {
      if (!this.node.classList.contains('kv-map--sheet') || e.target.closest('.kv-tab, .kv-btn')) return;
      from = { y: e.clientY, high: this.panel.offsetHeight, id: e.pointerId, moved: false };
      this.head.setPointerCapture(e.pointerId);
    });
    this.head.addEventListener('pointermove', (e) => {
      if (from?.id !== e.pointerId) return;
      from.last = e.clientY;
      if (!from.moved && Math.abs(from.y - e.clientY) > 6) {
        from.moved = true;
        this.view.dirty ||= this.traffic.on; // what comes into sight now shows the roads as they are at this time of day, see tint()
      }
      if (from.moved) this.node.style.setProperty('--sheet', `${reach(e.clientY)}px`);
    });
    const end = (e) => {
      if (from?.id !== e.pointerId) return;
      const order = ['peek', 'half', 'full'];
      // Where the finger let go: a quick swipe may report no move close to its end.
      const y = e.type === 'pointerup' ? e.clientY : from.last ?? from.y;
      if (from.moved || Math.abs(from.y - y) > 6) {
        const high = reach(y);
        this.setSheet(order.reduce((a, b) => (Math.abs(this.sheetHeight(b) - high) < Math.abs(this.sheetHeight(a) - high) ? b : a)));
      } else if (e.type === 'pointerup') this.setSheet(order[(order.indexOf(this.sheet) + 1) % 3]);
      from = null;
    };
    this.head.addEventListener('pointerup', end);
    this.head.addEventListener('pointercancel', end);
    this.grip.addEventListener('click', (e) => e.detail === 0 && this.setSheet(this.sheet === 'full' ? 'peek' : 'full'));
  }

  locate() {
    const player = this.game.player ?? MIDDLE;
    this.view.show(player.x, player.z, Math.max(this.view.view.k, 0.6));
  }

  // ---------- which page of the panel ----------

  setTab(tab) {
    this.tab = tab;
    this.group = null;
    this.line = null;
    if (this.late) return; // enter() shows it
    this.view.setMarks({ line: null, station: null });
    this.render();
    if (tab === 'route' && this.to) this.plan(false);
  }

  render() {
    this.tabs.forEach((t, i) => t.setAttribute('aria-selected', String(TABS[i][0] === this.tab)));
    this.body.setAttribute('aria-labelledby', `kv-tab-${this.tab}`);
    if (this.tab !== 'route' || this.group) this.view.setMarks({ route: null, start: null, end: null });
    this.traffic.show(this.tab === 'traffic' && !this.group);
    let page;
    if (this.group) page = this.stationPage(this.group);
    else if (this.tab === 'route') page = this.routePage;
    else if (this.tab === 'lines') page = this.line == null ? this.linesPage() : this.linePage(this.lines[this.line]);
    else if (this.tab === 'traffic') page = this.traffic.page();
    else page = this.placesPage;
    this.body.replaceChildren(page);
    this.body.scrollTop = 0;
  }

  tapped(p) {
    if (this.late) return;
    const station = this.traffic.on ? this.traffic.tapped(p) : p.station;
    const group = station ? this.groups.of.get(station.id) : null;
    if (this.tab === 'lines' || this.tab === 'traffic' || this.group) {
      if (group) this.showStation(group);
      return;
    }
    const entry = group ?? { name: this.finder.pointName(p), x: p.x, z: p.z };
    if (this.tab === 'places') {
      if (group) return this.showStation(group);
      this.tab = 'route';
    }
    this.routeTo(this.value(entry), false);
    if (this.node.classList.contains('kv-map--sheet') && this.sheet === 'peek') this.setSheet('half');
    return undefined;
  }

  routeTo(value, move = true) {
    this.tab = 'route';
    this.group = null;
    this.line = null;
    this.view.setMarks({ line: null, station: null });
    this.to = value;
    this.toBox.set(value);
    this.render();
    this.plan(move);
  }

  // On into the city, also from a map that was opened on the first page.
  leave() {
    this.ui.close();
    this.ui.intro.leave();
  }

  goThere(place) {
    const { game } = this;
    this.leave();
    Promise.resolve(game.go?.(place)).catch((e) => console.warn('go', e));
  }

  // ---------- route page ----------

  buildRoute() {
    this.fromBox = new Combo(this, 'kv-from', 'From', 'Where I am', (e) => this.setEnd('from', e));
    this.toBox = new Combo(this, 'kv-to', 'To', 'Station, landmark or place', (e) => this.setEnd('to', e));
    this.fromBox.set(this.from);
    const swap = button('button.kv-btn.kv-btn--icon.kv-swap', { title: 'Swap start and destination', 'aria-label': 'Swap start and destination' }, () => this.swap(), icon('swap', 20));
    this.whens = [['Next train now', false], ['Typical day', true]].map(([name, typical]) =>
      button('button.kv-chip', { 'aria-pressed': String(typical === this.typical) }, () => this.setTypical(typical), name));
    this.whenRow = el('div.kv-when', { role: 'group', 'aria-label': 'How waiting is counted' }, ...this.whens);
    this.stationLink = el('button.kv-link', { type: 'button', hidden: true });
    tap(this.stationLink, () => this.showStation(this.groups.of.get(this.to.ids[0])));
    this.results = el('div.kv-trips', { 'aria-live': 'off' });
    this.emptyText = el('p.kv-hint-line', `Choose where you want to go: search above, or ${CLICK} the map or a station.`);
    const quick = QUICK.map((name) => button('button.kv-chip', {}, () => this.quick(name), name));
    this.empty = el('div.kv-blank', this.emptyText, el('div.kv-chips', ...quick));
    this.routePage = el('div.kv-page', el('div.kv-fields', this.fromBox.node, this.toBox.node, swap), this.whenRow, this.stationLink, this.results, this.empty);
  }

  quick(name) {
    const [entry] = this.finder.search.find(name, this.game.player, 1);
    if (entry) this.routeTo(this.value(entry));
  }

  setEnd(which, entry) {
    const value = this.value(entry);
    this[which] = value;
    this[`${which}Box`].set(value);
    this.plan(true);
    if (which === 'from' && !this.to) this.toBox.input.focus();
    else if (this.node.classList.contains('kv-map--sheet')) {
      document.activeElement?.blur?.();
      this.setSheet('half');
    }
  }

  swap() {
    if (!this.to || !this.from) return;
    [this.from, this.to] = [this.to, this.from];
    this.fromBox.set(this.from);
    this.toBox.set(this.to);
    this.plan(true);
  }

  setTypical(typical) {
    this.typical = typical;
    this.whens.forEach((chip, i) => chip.setAttribute('aria-pressed', String(!!i === typical)));
    this.plan(false);
  }

  // Asks the planner and shows the answers. move: bring the route into view.
  plan(move) {
    const { to, from } = this;
    this.planned = 0;
    show(this.empty, !to);
    show(this.stationLink, to?.kind === 'station');
    if (to?.kind === 'station') setText(this.stationLink, `${to.name}: trains and exits`);
    if (!to) return this.clearRoutes('');
    if (!from) {
      this.view.setMarks({ route: null, start: null, end: to });
      return this.clearRoutes('Choose where you start.');
    }
    if (this.finder.same(this.finder.asks(from), this.finder.asks(to))) {
      this.view.setMarks({ route: null, start: null, end: to });
      return this.clearRoutes(from.kind === 'here' ? 'You are already there.' : 'Start and destination are the same place.');
    }
    const found = this.finder.plan(from, to, { typical: this.typical });
    if (!found.length) return this.clearRoutes('No way found between these two places.');
    this.showRoutes(found, move);
    return undefined;
  }

  clearRoutes(message) {
    this.cards = [];
    this.results.replaceChildren(...(message ? [el('p.kv-blank', message)] : []));
    if (!message) this.view.setMarks({ route: null, start: null, end: null });
  }

  showRoutes(routes, move) {
    const before = new Map(this.cards.map((c) => [c.signature, c]));
    const chosen = this.cards.find((c) => c.open)?.signature;
    const cards = routes.map((route, i) => {
      const fresh = new TripCard(this.planner, route, i);
      const old = !move && before.get(fresh.signature);
      if (!old) {
        tap(fresh.head, () => this.choose(fresh));
        fresh.onFold = () => this.writeCards();
        return fresh;
      }
      old.route = route;
      old.index = i;
      return old;
    });
    const open = (!move && cards.find((c) => c.signature === chosen)) || cards[0];
    const rebuilt = cards.length !== this.cards.length || cards.some((c, i) => c !== this.cards[i]);
    this.cards = cards;
    for (const c of cards) {
      c.setOpen(c === open);
      this.fillActions(c);
    }
    this.writeCards();
    if (rebuilt) this.results.replaceChildren(...cards.map((c) => c.node));
    this.showOnMap(open.route);
    if (move) this.view.fitRoute(open.route);
  }

  choose(card) {
    for (const c of this.cards) c.setOpen(c === card);
    this.showOnMap(card.route);
    if (this.node.classList.contains('kv-map--sheet') && this.sheet === 'peek') this.setSheet('half');
    this.view.fitRoute(card.route);
    card.node.scrollIntoView({ block: 'nearest' });
  }

  showOnMap(route) {
    const station = this.to.kind === 'station' ? this.to.ids[0] : undefined;
    this.view.setMarks({
      route,
      start: { x: route.start.x, z: route.start.z, here: this.from.kind === 'here', name: '' },
      end: { x: this.to.x ?? route.end.x, z: this.to.z ?? route.end.z, name: this.to.name, station },
    });
  }

  // Fastest, fewest changes, least walking: said only where it is true.
  tagOf(card) {
    const all = this.cards.map((c) => c.route);
    if (all.length < 2) return '';
    const r = card.route;
    const others = all.filter((o) => o !== r);
    if (card === this.cards[0]) return 'Fastest';
    if (others.every((o) => r.changes < o.changes)) return 'Fewest changes';
    if (others.every((o) => r.metres < o.metres - 100)) return 'Least walking';
    return '';
  }

  writeCards() {
    const now = Date.now();
    for (const c of this.cards) c.render(now, this.tagOf(c), this.finder.notes(c.route), this.ui.notices, this.ui.notices.along(c.route));
  }

  // Is the player where the trip starts?
  atStart() {
    const { from } = this;
    if (!this.playing) return true;
    if (from.kind === 'here') return true;
    if (from.kind === 'point') return distance(from, this.game.player) < 60;
    const at = this.here().station;
    return (at !== undefined && from.ids.includes(at)) || distance(from, this.game.player) < 100;
  }

  fillActions(card) {
    const guide = !!this.game.guide && this.playing, go = !this.atStart() && !!this.game.go;
    const state = `${guide} ${go}`;
    if (card.actionState === state) return;
    card.actionState = state;
    const { trips } = this.ui;
    if (!card.keep) {
      card.keep = trips.keeper(() => ({ from: this.from, to: this.to, route: card.route }));
    }
    card.keep.update();
    card.actions.replaceChildren(...[
      guide && button('button.kv-btn.kv-btn--main', {}, () => this.guide(card), 'Guide me'),
      button('button.kv-btn', {}, () => this.ui.open('learn', { from: this.from, to: this.to, route: card.route }), 'Teach me this trip'),
      card.keep.node,
      go && button('button.kv-btn', {}, () => this.takeToStart(), 'Take me to the start'),
      guide && go && el('p.kv-step-sub', 'Guide me leads you from where you are now.'),
    ].filter(Boolean));
  }

  guide(card) {
    let { route } = card;
    // From somewhere else the trip starts again where the player stands.
    if (!this.atStart()) {
      [route = card.route] = this.finder.plan({ kind: 'here' }, this.to, { max: 1 });
    }
    this.leave();
    this.game.guide?.start(route);
  }

  takeToStart() {
    const { from } = this;
    this.from = HERE;
    this.fromBox.set(this.from);
    this.goThere(from.kind === 'station' ? { station: from.ids[0] } : { x: from.x, z: from.z, name: from.name });
  }

  // ---------- lines ----------

  linesPage() {
    const rows = this.lines.map((line) => {
      const end = this.planner.along(line, 0).at(-1).seconds;
      const info = `${line.stops[0].length} stations · ${Math.round(end / 60)} min end to end · every ${many(Math.round(line.headway / 60), 'minute')}`;
      return el('li', button('button.kv-row.kv-line-row', {}, () => this.showLine(line.index), badge(line),
        el('span.kv-option-words', el('span.kv-option-name', line.name), el('span.kv-option-sub', info))));
    });
    return el('div.kv-page', el('ul.kv-line-list', ...rows), el('p.kv-hint-line', `Choose a line, or ${CLICK} a station on the map.`));
  }

  showLine(index, move = true) {
    this.tab = 'lines';
    this.group = null;
    if (this.line !== index) this.direction = 0;
    this.line = index;
    const line = this.lines[index];
    this.view.setMarks({ line: index, station: null });
    this.render();
    this.body.querySelector('.kv-back')?.focus({ preventScroll: true });
    if (move) this.view.fit(line.stops[0].flatMap((q) => [q.station.x, q.station.z]));
    if (move && this.node.classList.contains('kv-map--sheet')) this.setSheet('half');
  }

  backButton(label, run) {
    return button('button.kv-link.kv-back', {}, run, icon('back', 16), label);
  }

  linePage(line) {
    const d = this.direction;
    const times = this.planner.along(line, d);
    const chips = [0, 1].map((k) => button('button.kv-chip', { 'aria-pressed': String(k === d) }, () => {
      this.direction = k;
      this.render();
      this.body.querySelectorAll('.kv-when .kv-chip')[k]?.focus({ preventScroll: true });
    }, `To ${line.ends[k]}`));
    const rows = line.stops[d].map((q, i) => {
      const group = this.groups.of.get(q.station.id);
      const others = this.othersAt(q.station, line.index);
      return el('li', button('button.kv-strip-row', {}, () => this.showStation(group),
        el('span.kv-strip-min', i ? `${Math.round(times[i].seconds / 60)} min` : '0'),
        el(`span.kv-strip-dot${others.length ? '.kv-strip-dot--change' : ''}`),
        el('span.kv-strip-name', q.station.name, el('span.kv-badges', ...others.map((l) => badge(this.lines[l]))))));
    });
    const strip = el('ol.kv-strip', { style: `--line-color:${line.color}` }, ...rows);
    return el('div.kv-page',
      this.backButton('All lines', () => {
        this.line = null;
        this.view.setMarks({ line: null });
        this.render();
        this.body.querySelector('.kv-line-row')?.focus({ preventScroll: true });
      }),
      el('div.kv-title-row', badge(line), el('h2.kv-page-title', line.name)),
      el('p.kv-step-sub', `A train every ${many(Math.round(line.headway / 60), 'minute')}. Minutes are counted from ${line.stops[d][0].station.name}.`),
      el('div.kv-when', { role: 'group', 'aria-label': 'Direction' }, ...chips), strip);
  }

  // Other lines that can be reached on foot from a station.
  othersAt(station, line) {
    const hub = this.network.hubs.get(station.hub);
    return [...new Set(hub.flatMap((s) => s.stops.map((q) => q.l)))].filter((l) => l !== line).sort((a, b) => a - b);
  }

  // ---------- one station ----------

  showStation(group) {
    if (!this.group) this.cameFrom = { tab: this.tab, line: this.line };
    this.group = group;
    this.view.setMarks({ station: group.ids, line: null });
    this.render();
    this.body.querySelector('.kv-back')?.focus({ preventScroll: true });
    this.view.show(group.x, group.z, Math.max(this.view.view.k, 0.45));
    if (this.node.classList.contains('kv-map--sheet')) this.setSheet('half');
  }

  leaveStation() {
    const from = this.cameFrom ?? { tab: 'route', line: null };
    this.group = null;
    this.tab = from.tab;
    this.line = from.line;
    this.view.setMarks({ station: null, line: from.line });
    this.render();
    if (this.tab === 'route' && this.to) this.plan(false);
    this.tabs.find((t) => t.getAttribute('aria-selected') === 'true').focus({ preventScroll: true });
  }

  stationPage(group) {
    const stations = group.ids.map((id) => this.network.stations[id]);
    const kinds = { under: 'underground', high: 'above the street on a viaduct', ground: 'at street level' };
    const levels = [...new Set(stations.map((s) => (s.sunken ? 'below the street in a cutting' : kinds[s.kind] ?? kinds.ground)))].join(', and ');
    this.trains = el('div.kv-deps-list');
    this.fillTrains(group);
    const near = this.network.hubs.get(group.hub).map((s) => this.groups.of.get(s.id)).filter((g, i, all) => g !== group && all.indexOf(g) === i);
    const actions = el('div.kv-trip-actions',
      button('button.kv-btn.kv-btn--main', {}, () => this.routeTo(this.value(group)), 'Route to here'),
      this.playing && this.game.go && button('button.kv-btn', {}, () => this.goThere({ station: group.ids[0] }), 'Go there now'),
      canPoint() && button('button.kv-btn', {}, () => this.ui.open('camera', { ids: group.ids, name: group.name }), icon('camera', 20), 'Lead me there with the camera'),
      button('button.kv-btn.kv-btn--quiet', {}, () => {
        this.from = this.value(group);
        this.fromBox.set(this.from);
        this.group = null;
        this.tab = 'route';
        this.view.setMarks({ station: null, line: null });
        this.render();
        if (this.to) this.plan(true);
        else this.toBox.input.focus();
      }, 'Start from here'));
    return el('div.kv-page',
      this.backButton('Back', () => this.leaveStation()),
      el('h2.kv-page-title', group.name),
      el('div.kv-code-row', ...group.codes.map(([id, code]) => {
        const tag = badge(this.lines.find((l) => l.id === id));
        tag.textContent = code;
        return tag;
      })),
      el('p.kv-step-sub', `${group.lines.map((l) => this.lines[l].name).join(', ')}. ${levels[0].toUpperCase()}${levels.slice(1)}.`),
      actions,
      el('h3.kv-head', 'Next trains'), this.trains,
      el('h3.kv-head', 'Exits'), this.exitList(stations),
      near.length > 0 && el('h3.kv-head', 'On foot from here'),
      near.length > 0 && el('ul', ...near.map((g) => el('li', button('button.kv-row', {}, () => this.showStation(g),
        el('span.kv-option-words', el('span.kv-option-name', g.name), el('span.kv-option-sub', farText(distance(g, group) * 1.3))),
        el('span.kv-badges', ...g.lines.map((l) => badge(this.lines[l]))))))));
  }

  // Departures of every platform, both directions; refreshed every second.
  fillTrains(group) {
    const rows = [];
    for (const line of this.lines) {
      for (const list of line.stops) {
        for (const q of list) {
          if (!group.ids.includes(q.station.id) || q.i === list.length - 1) continue;
          const [first, then] = this.network.waits(q, 2);
          rows.push(el('div.kv-dep-row', badge(line), el('span.kv-dep-name', `To ${line.ends[q.d]}`),
            el('span.kv-dep-when', el('b', soon(first)), el('span', `then ${soon(then)}`))));
        }
      }
    }
    this.trains.replaceChildren(...rows);
  }

  exitList(stations) {
    const rows = stations.flatMap((st) => this.finder.exitsOf(st.id).map((exit) => el('li',
      el('span.kv-exit', `${stations.length > 1 ? `${st.code} ` : ''}${exit.name}`),
      el('span', `The ${exit.side} side${exit.near ? `, near ${exit.near}` : ''}`))));
    for (const st of stations) for (const door of this.planner.doors[st.id]) rows.push(el('li', el('span.kv-exit', icon('right', 16)), el('span', `${doorName(door)[0].toUpperCase()}${doorName(door).slice(1)}, from the ticket hall`)));
    return rows.length ? el('ul.kv-exits', ...rows) : el('p.kv-step-sub', 'No exits are known for this station.');
  }

  // ---------- places ----------

  buildPlaces() {
    this.placeBox = new Combo(this, 'kv-place-search', 'Search all places', 'Mall, school, street food ...', (e) => this.pickPlace(e));
    this.picked = el('div.kv-picked');
    this.famous = el('ul.kv-marks', ...LANDMARKS.map((m) => {
      const spot = { kind: 'landmark', name: m.name, second: m.second, x: m.x, z: m.z };
      return el('li.kv-mark',
        button('button.kv-mark-name', { title: 'Show on the map' }, () => this.lookAt(spot), m.name),
        m.second && el('p.kv-mark-second', m.second),
        el('p', m.info), this.placeActions(spot));
    }));
    this.placesPage = el('div.kv-page', this.placeBox.node, this.picked, el('h2.kv-head', 'Famous places'), this.famous);
  }

  placeActions(place) {
    return el('div.kv-trip-actions',
      button('button.kv-btn', { 'aria-label': `Route to ${place.name}` }, () => this.routeTo(this.value(place)), 'Route to here'),
      button('button.kv-btn.kv-btn--quiet.kv-go', { 'aria-label': `Go to ${place.name} now` }, () => this.goThere(place.group ? { station: place.group.ids[0] } : { x: place.x, z: place.z, name: place.name }), 'Go there now'));
  }

  pickPlace(entry) {
    this.found = entry;
    this.picked.replaceChildren(el('div.kv-mark.kv-mark--picked',
      el('div.kv-option-words', el('span.kv-option-name', entry.name), entry.second && el('span.kv-mark-second', entry.second), el('span.kv-option-sub', `${entry.label}${this.playing ? ` · ${farText(distance(entry, this.game.player))} from you` : ''}`)),
      this.placeActions(entry)));
    this.lookAt(entry);
    document.activeElement?.blur?.();
    this.picked.querySelector('button')?.focus({ preventScroll: true });
  }

  lookAt(place) {
    this.view.setMarks({ end: { x: place.x, z: place.z, name: place.name, station: place.group?.ids[0] } });
    if (this.node.classList.contains('kv-map--sheet')) this.setSheet('half');
    this.view.show(place.x, place.z, Math.max(this.view.view.k, 0.5));
  }

  // ---------- every frame ----------

  update(dt) {
    if (this.late) {
      if (!this.prepare()) return;
      const { arg } = this.late;
      this.late = null;
      this.enter(arg);
    }
    const player = this.game.player ?? MIDDLE;
    this.view.setPlayer(player.x, player.z, player.turn);
    this.traffic.update(dt);
    this.view.update(dt);
    if ((this.since += dt) < 1) return;
    this.since = 0;
    if (this.group) this.fillTrains(this.group);
    else if (this.tab === 'route' && this.cards.length) {
      // With real trains the answer changes as they come and go.
      if (!this.typical && ++this.planned >= REPLAN && !this.view.pointers.size) this.plan(false);
      else this.writeCards();
    }
  }
}
