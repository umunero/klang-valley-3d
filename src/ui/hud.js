// On-screen information while playing: where you are, what you can do, the way you are being
// led, the next trains, the stations ahead and the speed of the car.
// Every part looks often but changes the page only when what it shows has changed.

import { LANDMARKS } from '../../shared/landmarks.js';
import { time as mmss } from '../core/math.js';
import { loadPlaces } from '../load.js';
import { badge, el, key, setClass, setText, show, tap } from './dom.js';
import { icon, setIcon } from './icons.js';

export const KEY_NAMES = { use: 'E', car: 'F', map: 'M', view: 'V', try: 'T', learn: 'L', skip: 'N', help: 'H', back: 'Esc', horn: 'Q', run: 'Shift', jump: 'Space' };

const two = (n) => String(n).padStart(2, '0');
const minutes = (s) => (s < 30 ? 'now' : `${Math.max(1, Math.round(s / 60))} min`);
// Never '0 m': as long as a way is shown there is still something to walk.
const metres = (m) => (m < 30 ? `${Math.max(1, Math.round(m / 5)) * 5} m` : m < 950 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1)} km`);

// ---------- place and time, top left ----------

// Well-known parts of the city that have no name of their own in the map data.
const AREAS = [
  ['KLCC', 60, 130], ['Ampang Park', 900, -300], ['Tun Razak Exchange', 880, 1700], ['Merdeka Square', -1970, 1090], ['Chinatown', -1530, 1560],
  ['Masjid India', -1640, 650], ['Dang Wangi', -1080, 90], ['Bukit Nanas', -880, 560], ['KL Sentral', -2780, 2640], ['Perdana Botanical Gardens', -2960, 1650],
  ['Titiwangsa', -620, -2220], ['KLIA Terminal 1', -790, 44590], ['KLIA Terminal 2', -2940, 45710],
];

export class Place {
  constructor(ui) {
    this.game = ui.game;
    this.area = el('div.kv-place-area', 'Klang Valley');
    this.street = el('div.kv-place-street');
    this.sky = icon('sun', 16);
    this.clock = el('span', '08:40');
    this.node = el('div.kv-panel.kv-place', this.area, this.street, el('div.kv-place-time', this.sky, this.clock));
    this.bigName = el('div.kv-bigname-name');
    this.bigInfo = el('div.kv-bigname-info');
    this.big = el('div.kv-bigname', { role: 'status' }, this.bigName, this.bigInfo);
    this.wait = 0;
    this.minute = -1;
    this.bigLeft = 0;
    this.inside = new Set(); // landmarks the player is at
    this.seen = new Map(); // area name -> when it was last shown large
    this.places = null;
    loadPlaces().then((data) => this.keep(data)).catch((e) => console.warn('place names', e.message));
  }

  // Only the names of towns and quarters are needed: place0 is a city, place1 to place3 smaller.
  keep({ kinds, n, k, x, z }) {
    const pick = (list) => n.map((name, i) => ({ name, x: x[i], z: z[i], kind: kinds[k[i]] })).filter((p) => list.includes(p.kind));
    this.places = { near: [...AREAS.map(([name, x, z]) => ({ name, x, z })), ...pick(['place1', 'place2', 'place3'])], city: pick(['place0']) };
    this.wait = 0;
  }

  update(dt) {
    const minute = Math.floor(this.game.time ?? 0);
    if (minute !== this.minute) {
      this.minute = minute;
      setText(this.clock, `${two(Math.floor(minute / 60) % 24)}:${two(minute % 60)}`);
      const day = minute >= 7 * 60 && minute < 19 * 60 + 15;
      setIcon(this.sky, day ? 'sun' : 'moon');
    }
    if (this.bigLeft > 0 && (this.bigLeft -= dt) <= 0) this.big.classList.remove('kv-on');
    // Once a second is enough, but at once on getting in or out of a train, car or station.
    const { travel, mode } = this.game;
    const inside = travel?.ride ?? mode ?? travel?.station ?? null;
    if (inside !== this.within) {
      this.within = inside;
      this.wait = 0;
    }
    if ((this.wait -= dt) > 0 || !this.game.player) return;
    this.wait = 1;
    const { x, z } = this.game.player;
    this.landmark(x, z);
    this.name(x, z);
    this.greet();
    // In a station its own name is the one that counts.
    const at = travel?.ride ? null : travel?.station;
    setText(this.area, at?.name ?? this.areaName ?? 'Klang Valley');
    setText(this.street, at ? (this.areaName ? `Station in ${this.areaName}` : 'Station') : this.where(x, z));
    setClass(this.node, 'kv-place--station', !!at);
    show(this.street, !!this.street.textContent);
  }

  nearest(list, x, z) {
    let best = null, near = Infinity;
    for (const p of list) {
      const d = (p.x - x) ** 2 + (p.z - z) ** 2;
      if (d < near) [best, near] = [p, d];
    }
    return best && { name: best.name, away: Math.sqrt(near) };
  }

  name(x, z) {
    if (!this.places) return;
    const near = this.nearest(this.places.near, x, z);
    const name = (near && near.away < 3500 ? near : this.nearest(this.places.city, x, z))?.name ?? 'Klang Valley';
    if (name === this.areaName) return;
    // At the border between two areas the name must not jump to and fro.
    if (name !== this.maybe) {
      this.maybe = name;
      if (this.areaName) return;
    }
    this.areaName = name;
  }

  // The name of a quarter in large letters, for people who come into it. Not in a station or a train, where it would
  // be taken for the name of the stop: then it comes up when they are out in the street.
  greet() {
    const { areaName: name, game: { travel, clock: now = 0 } } = this;
    if (!name || name === this.greeted || travel?.ride || travel?.station) return;
    if (this.greeted && now - (this.seen.get(name) ?? -999) > 90 && this.bigLeft <= 0) this.announce(name, '');
    this.greeted = name;
    this.seen.set(name, now);
  }

  landmark(x, z) {
    for (const m of LANDMARKS) {
      const d = Math.hypot(m.x - x, m.z - z);
      if (d < m.r && !this.inside.has(m.id)) {
        this.inside.add(m.id);
        this.announce(m.name, m.second ? `${m.second} · ${m.info}` : m.info);
      } else if (d > m.r * 1.3 + 15) this.inside.delete(m.id);
    }
  }

  announce(name, info) {
    setText(this.bigName, name);
    setText(this.bigInfo, info);
    this.big.classList.add('kv-on');
    this.bigLeft = 3 + (info ? 1.5 : 0);
  }

  // The train line or the street.
  where(x, z) {
    const { game } = this;
    if (game.travel?.ride) return `On the ${game.travel.ride.line.name}`;
    if (game.mode?.isCar) return game.mode.road || '';
    return this.road(x, z);
  }

  // The closest road with a name, from the road network of the tile under the player.
  road(x, z) {
    const tile = this.game.world?.tileAt?.(x, z);
    const graph = tile?.graph;
    if (!graph || !tile.names) return '';
    const { edges, pts } = graph;
    const height = this.game.player.y;
    let best = -1, near = 40 * 40;
    for (let e = 0; e < edges.length; e += 9) {
      const name = edges[e + 6];
      if (name < 0) continue;
      const end = edges[e + 7] + edges[e + 8];
      for (let i = edges[e + 7] + 1; i < end; i++) {
        const ax = pts[i * 3 - 3], az = pts[i * 3 - 2], bx = pts[i * 3] - ax, bz = pts[i * 3 + 1] - az;
        const t = Math.max(0, Math.min(1, ((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz || 1)));
        const d = (ax + bx * t - x) ** 2 + (az + bz * t - z) ** 2;
        if (d < near && Math.abs(pts[i * 3 + 2] - height) < 6) [best, near] = [name, d];
      }
    }
    return best < 0 ? '' : tile.names[best] ?? '';
  }
}

// ---------- what you can do, bottom middle ----------

export class Hints {
  constructor(ui) {
    this.ui = ui;
    this.game = ui.game;
    this.node = el('div.kv-hints', { role: 'group', 'aria-label': 'What you can do' });
    this.rows = [];
    this.count = 0;
  }

  row(i) {
    if (this.rows[i]) return this.rows[i];
    const cap = key('');
    const text = el('span.kv-hint-text');
    const node = el('button.kv-hint', { type: 'button' }, cap, text);
    const row = { node, cap, text, key: '', words: '' };
    tap(node, (e) => this.run(row.key, e));
    this.node.append(node);
    return (this.rows[i] = row);
  }

  // The game runs a hint when its key is pressed, so a tap presses that key.
  run(name, e) {
    if (!name || this.game.busy) return;
    this.game.input.pressed.add(name);
    if (e?.pointerType === 'mouse') this.game.input.lock?.();
  }

  // Compares first: the list is made new every frame but hardly ever differs.
  update() {
    const hints = this.game.busy ? [] : (this.game.hints ?? []);
    const touch = this.ui.touch?.on;
    let changed = hints.length !== this.count || touch !== this.touched;
    for (let i = 0; !changed && i < hints.length; i++) {
      const row = this.rows[i];
      changed = row.key !== hints[i].key || row.words !== hints[i].text;
    }
    if (!changed) return;
    this.count = hints.length;
    this.touched = touch;
    hints.forEach((h, i) => {
      const row = this.row(i);
      row.key = h.key;
      row.words = h.text;
      setText(row.cap, KEY_NAMES[h.key] ?? h.key);
      setText(row.text, h.text);
      row.node.setAttribute('aria-label', touch ? h.text : `${h.text} (key ${KEY_NAMES[h.key] ?? h.key})`);
      // On phones the first hint is on the big button, so it is not listed twice.
      show(row.node, !(touch && i === 0));
    });
    for (let i = hints.length; i < this.rows.length; i++) {
      this.rows[i].key = this.rows[i].words = '';
      show(this.rows[i].node, false);
    }
  }
}

// ---------- the way you are being led, top middle ----------

const LEG_ICONS = { walk: 'walk', wait: 'wait', ride: 'train', change: 'change' };

export class Guidance {
  constructor(ui) {
    this.game = ui.game;
    this.picture = icon('walk', 28);
    this.text = el('div.kv-guide-text');
    this.meta = el('span.kv-guide-meta');
    this.then = el('span.kv-guide-then');
    this.mins = el('span.kv-guide-mins');
    this.track = el('div.kv-guide-track');
    this.here = el('div.kv-guide-here');
    this.stop = tap(el('button.kv-btn.kv-guide-stop', { type: 'button', 'aria-label': 'Stop guiding' }, 'Stop'), () => this.game.guide?.stop());
    // On a phone only the next thing to do is shown. This button brings the rest, and takes it away again, see "calm" in ui.css.
    this.fold = icon('more', 22);
    this.more = tap(el('button.kv-btn.kv-guide-more', { type: 'button', 'aria-label': 'Show more', 'aria-expanded': 'false' }, this.fold), () => this.unfold(!this.open));
    this.time = el('div.kv-guide-time', this.mins, el('span.kv-guide-unit', ' min'));
    this.node = el('div.kv-panel.kv-guide', { hidden: true },
      el('div.kv-guide-top', el('div.kv-guide-icon', this.picture), el('div.kv-guide-words', this.text, el('div.kv-guide-sub', this.meta, this.then)), this.time),
      el('div.kv-guide-bottom', el('div.kv-guide-bar', this.track, this.here), this.stop, this.more));
    this.wait = 0;
    this.arrived = 0;
    this.ui = ui;
  }

  unfold(open) {
    this.open = open;
    setClass(this.ui.root, 'kv--more', open);
    setIcon(this.fold, open ? 'less' : 'more');
    this.more.setAttribute('aria-label', open ? 'Show less' : 'Show more');
    this.more.setAttribute('aria-expanded', String(open));
  }

  update(dt) {
    const guide = this.game.guide;
    // "You have arrived" is shown once, however long the guide goes on saying so.
    const done = !!guide?.done;
    const arrivedNow = done && !this.done;
    this.done = done;
    if (arrivedNow) return this.finish(guide);
    if (this.arrived > 0) {
      this.arrived -= dt;
      // A new route may start while the message is still there.
      if (this.arrived > 0 && (done || !guide?.route)) return undefined;
      this.arrived = 0;
      this.route = null;
    }
    const route = done ? null : guide?.route;
    if (!route) {
      this.route = null;
      return show(this.node, false);
    }
    if (route !== this.route || guide.index !== this.index) this.wait = 0;
    if ((this.wait -= dt) > 0) return undefined;
    this.wait = 0.25;
    if (route !== this.route) this.build(route);
    this.index = guide.index;
    const leg = route.legs[Math.min(guide.index, route.legs.length - 1)];
    show(this.node, true);
    setClass(this.node, 'kv-arrived', false);
    setIcon(this.picture, LEG_ICONS[leg?.kind] ?? 'walk');
    setText(this.text, guide.text ?? '');
    setText(this.meta, this.detail(guide, leg));
    setText(this.then, guide.next ?? '');
    setText(this.mins, String(Math.max(1, Math.ceil(guide.left / 60))));
    this.progress(route, guide);
    return undefined;
  }

  finish(guide) {
    this.route = null;
    this.arrived = 4;
    show(this.node, true);
    setClass(this.node, 'kv-arrived', true);
    setIcon(this.picture, 'flag');
    setText(this.text, guide.text || 'You have arrived');
    setText(this.meta, '');
    setText(this.then, '');
  }

  // Distance on foot, stops on a train, or how long until the train comes.
  detail(guide, leg) {
    if (!leg) return '';
    if (leg.kind === 'ride') {
      // Not said twice when the instruction already counts the stops.
      const left = this.stopsLeft(leg);
      if (left < 1 || /\bstops?\b/i.test(guide.text)) return '';
      return left === 1 ? 'Next stop' : `${left} stops left`;
    }
    const walk = guide.metres > 0 ? metres(guide.metres) : '';
    if (leg.kind !== 'wait') return walk;
    // The train is only of interest once you are on the platform.
    if (!this.game.travel?.at?.on && !this.game.travel?.room) return walk;
    const s = this.nextTrain(leg);
    if (s === Infinity) return walk;
    return s < 30 ? 'Train at the platform' : `Train in ${minutes(s)}`;
  }

  // Seconds until the next train that will do. On shared track two lines may serve.
  nextTrain(leg) {
    const { network } = this.game;
    let soon = Infinity;
    for (const c of leg.any ?? [leg]) {
      const stop = network.lines[c.line].stops[c.d].find((q) => q.station.id === leg.station);
      if (stop) soon = Math.min(soon, network.waits(stop, 1)[0]);
    }
    return soon;
  }

  stopsLeft(leg) {
    const ride = this.game.travel?.ride;
    const all = leg.stations.length - 1;
    if (!ride) return all;
    const { now, line } = ride;
    const goal = line.stops[now.d].find((q) => q.station.id === leg.stations[all]);
    if (!goal) return all;
    return goal.i - (now.stop ?? now.next).i + (now.stop ? 0 : 1);
  }

  // One piece for every leg, as long as it takes.
  build(route) {
    this.route = route;
    const lines = this.game.network.lines;
    let before = 0;
    this.spans = [];
    this.track.replaceChildren(...route.legs.map((leg) => {
      this.spans.push([before, (before += leg.seconds)]);
      const part = el(`div.kv-leg.kv-leg--${leg.kind}`, { style: `flex-grow:${Math.max(leg.seconds, route.total * 0.015)}` });
      if (leg.kind === 'ride') part.style.background = lines[leg.line].color;
      return part;
    }));
  }

  // The dot moves along the bar with the time left, but never out of the leg you are on.
  progress(route, guide) {
    const [from, to] = this.spans[Math.min(guide.index, this.spans.length - 1)] ?? [0, 0];
    const done = Math.max(from, Math.min(to, route.total - guide.left));
    const share = Math.round((done / (route.total || 1)) * 1000) / 10;
    if (share !== this.share) this.here.style.left = `${(this.share = share)}%`;
  }
}

// ---------- in a station: the next trains, right side ----------

export class Departures {
  constructor(ui) {
    this.game = ui.game;
    this.title = el('div.kv-side-title');
    this.note = el('div.kv-side-note');
    this.list = el('div.kv-deps');
    this.rows = Array.from({ length: 6 }, () => {
      const code = el('span.kv-badge');
      const to = el('span.kv-dep-to');
      const soon = el('span.kv-dep-soon');
      const then = el('span.kv-dep-then');
      const node = el('div.kv-dep', { hidden: true }, code, to, el('span.kv-dep-times', soon, then));
      this.list.append(node);
      return { node, code, to, soon, then };
    });
    this.node = el('div.kv-panel.kv-side.kv-station', { hidden: true }, this.title, this.note, this.list);
    this.wait = 0;
  }

  // The station the player is in and the platform edges to show.
  station() {
    const travel = this.game.travel;
    if (!travel || travel.ride || this.game.mode) return null;
    // On the way from one platform to another the signs are more useful, and a panel would hide them.
    const part = travel.foot?.part;
    if (part && part.platform === undefined) return null;
    const at = travel.at;
    const s = at?.s ?? travel.room;
    return s ? { s, on: !!at?.on, edges: at?.on ? at.edges : s.edges } : null;
  }

  update(dt) {
    const here = this.station();
    if (!here) {
      this.was = null;
      return show(this.node, false);
    }
    const id = `${here.s.id} ${here.on ? here.edges[0]?.platform : ''}`;
    if (id !== this.was) this.wait = 0;
    if ((this.wait -= dt) > 0) return undefined;
    this.wait = 0.5;
    this.was = id;
    const trains = this.trains(here.edges);
    show(this.node, trains.length > 0);
    setText(this.title, here.s.name);
    setText(this.note, here.on ? 'Next trains at this platform' : 'Next trains');
    this.rows.forEach((row, i) => this.fill(row, trains[i], trains[i - 1]));
    return undefined;
  }

  trains(edges) {
    const { network } = this.game;
    const out = [];
    for (const edge of [...edges].sort((a, b) => a.platform - b.platform || a.side - b.side)) {
      const here = [];
      for (const q of edge.stops) {
        if (q.i >= q.line.stops[q.d].length - 1) continue; // trains end here
        const [soon, then] = network.waits(q, 2);
        here.push({ line: q.line, to: q.line.ends[q.d], soon, then, platform: edge.platform });
      }
      out.push(...here.sort((a, b) => a.soon - b.soon));
    }
    return out.slice(0, 6);
  }

  fill(row, train, before) {
    show(row.node, !!train);
    if (!train) return;
    badge(train.line, row.code);
    setText(row.to, train.to);
    setText(row.soon, minutes(train.soon));
    setText(row.then, `then ${minutes(train.then)}`);
    setClass(row.node, 'kv-new-platform', !!before && before.platform !== train.platform);
  }
}

// ---------- in a train: the line ahead, right side ----------

// Places in the strip: the stop behind, the next one, four more, the one to get off at, the last.
const SLOTS = ['prev', 'next', 'later', 'later', 'later', 'later', 'off', 'end'];

export class Strip {
  constructor(ui) {
    this.game = ui.game;
    this.code = el('span.kv-badge');
    this.to = el('div.kv-side-title');
    this.doorText = el('span');
    this.door = el('div.kv-doors', { hidden: true }, icon('door', 16), this.doorText);
    this.list = el('ol.kv-stops');
    this.rows = SLOTS.map((slot, i) => {
      const dot = el('span.kv-stop-dot');
      const name = el('span.kv-stop-name');
      const links = el('span.kv-stop-links');
      const mark = el('span.kv-stop-off', 'Get off here');
      const when = el('span.kv-stop-when');
      const node = el(`li.kv-stop.kv-stop--${slot}`, { hidden: true }, dot, el('span.kv-stop-text', name, links, mark), when);
      if (i === 2) node.classList.add('kv-stop--first');
      this.list.append(node);
      return { node, dot, name, links, mark, when, at: -1 };
    });
    this.node = el('div.kv-panel.kv-side.kv-train', { hidden: true }, el('div.kv-side-head', this.code, this.to), this.door, this.list);
    this.joined = new Map(); // station id -> other lines there
    this.wait = 0;
    this.line = null;
  }

  others(station, line) {
    const id = `${station.id} ${line.index}`;
    let out = this.joined.get(id);
    if (!out) {
      const { network } = this.game;
      const found = new Set((network.hubs.get(station.hub) ?? [station]).flatMap((s) => s.stops.map((q) => q.l)));
      found.delete(line.index);
      this.joined.set(id, (out = [...found].sort((a, b) => a - b).map((l) => network.lines[l])));
    }
    return out;
  }

  // Stop number where the guide wants you to leave this train, or -1.
  offAt(ride) {
    const guide = this.game.guide;
    const route = guide?.route;
    if (!route) return -1;
    for (let k = guide.index; k < route.legs.length && k <= guide.index + 1; k++) {
      const leg = route.legs[k];
      if (leg.kind !== 'ride') continue;
      // Any train with that station ahead will do.
      const goal = leg.stations[leg.stations.length - 1];
      return ride.line.stops[ride.now.d].find((q) => q.station.id === goal)?.i ?? -1;
    }
    return -1;
  }

  update(dt) {
    const ride = this.game.travel?.ride;
    if (!ride?.now?.next) {
      this.line = null;
      return show(this.node, false);
    }
    const { now, line } = ride;
    const state = `${now.d} ${now.next.i} ${!!now.stop}`;
    if (line !== this.line || state !== this.state) this.wait = 0;
    if ((this.wait -= dt) > 0) return undefined;
    this.wait = 0.2;
    this.line = line;
    this.state = state;
    show(this.node, true);
    badge(line, this.code);
    setText(this.to, `To ${line.ends[now.d]}`);
    this.node.style.setProperty('--line-color', line.color);
    this.fill(ride);
    return undefined;
  }

  fill(ride) {
    const { now, line } = ride;
    const list = line.stops[now.d];
    const standing = !!now.stop;
    const cur = now.stop ?? now.next;
    const last = list.length - 1;
    const base = standing ? now.left : ride.untilNext();
    const after = (q) => base + this.game.network.ride(cur, q);
    const off = this.offAt(ride);
    const picks = [list[cur.i - 1], cur];
    for (let k = 1; k <= 4; k++) picks.push(cur.i + k < last ? list[cur.i + k] : null);
    picks.push(off > cur.i + 4 && off < last ? list[off] : null, cur.i < last ? list[last] : null);

    const opening = standing && now.doors > 0;
    const leaving = standing && now.left < 6;
    show(this.door, standing);
    if (standing) {
      setText(this.doorText, leaving ? 'Doors closing' : cur.i === last ? 'End of the line' : opening ? 'Doors open' : 'Doors opening');
      setClass(this.door, 'kv-closing', leaving);
    }
    let before = -1;
    this.rows.forEach((row, k) => {
      const q = picks[k];
      show(row.node, !!q);
      if (!q) return;
      this.stopRow(row, q, line, off);
      // Dashes where stations are left out.
      setClass(row.node, 'kv-gap', before >= 0 && q.i > before + 1);
      before = q.i;
      if (k === 0) setText(row.when, '');
      else if (k === 1) setText(row.when, standing ? (cur.i === last ? '' : mmss(now.left)) : mmss(base));
      else setText(row.when, minutes(after(q)));
    });
    setClass(this.rows[1].node, 'kv-standing', standing);
  }

  stopRow(row, q, line, off) {
    setText(row.name, q.station.name);
    setClass(row.node, 'kv-off', q.i === off);
    if (row.station === q.station && row.line === line) return;
    row.station = q.station;
    row.line = line;
    const others = this.others(q.station, line);
    setClass(row.node, 'kv-joined', others.length > 0);
    // A ring around the dot for each other line that stops here.
    const rings = others.slice(0, 2).map((l, i) => `0 0 0 ${i * 4 + 2}px var(--night), 0 0 0 ${i * 4 + 4}px ${l.color}`);
    row.dot.style.boxShadow = rings.join(', ');
    row.links.replaceChildren(...others.slice(0, 3).map((l) => badge(l)));
  }
}

// ---------- driving: speed and road, bottom right ----------

export class Speed {
  constructor(ui) {
    this.game = ui.game;
    this.number = el('span.kv-speed-number', '0');
    this.gear = el('span.kv-speed-gear', 'R');
    this.road = el('div.kv-speed-road');
    this.node = el('div.kv-panel.kv-speed', { hidden: true }, el('div', this.gear, this.number, el('span.kv-speed-unit', ' km/h')), this.road);
  }

  update() {
    const car = this.game.mode?.isCar ? this.game.mode : null;
    show(this.node, !!car);
    if (!car) return;
    const speed = Math.round(Math.abs(car.speed ?? 0) * 3.6);
    if (speed !== this.speed) setText(this.number, String((this.speed = speed)));
    show(this.gear, car.speed < -0.3);
    setText(this.road, car.road || '');
  }
}
