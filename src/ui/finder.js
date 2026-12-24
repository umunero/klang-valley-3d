// Finding a way from one place to another: names of stations and places, the fields to type them in,
// and what to ask the planner. Shared by the map, the start screen and the lesson.

import { LANDMARKS } from '../../shared/landmarks.js';
import { loadPlaces } from '../load.js';
import { Planner } from '../transit/planner.js';
import { badge, el, show, tap } from './dom.js';
import { icon } from './icons.js';

const ROWS = 8; // search results shown at most
const POPULAR = ['KL Sentral', 'KLCC', 'Bukit Bintang', 'Pasar Seni', 'Masjid Jamek', 'Bandar Utama', 'KLIA T1'];

const KINDS = {
  place0: ['City', 2], place1: ['Town', 2], place2: ['District', 3], place3: ['Neighbourhood', 4], place4: ['Housing area', 5],
  mall: ['Mall', 3], sight: ['Sight', 4], park: ['Park', 4], school: ['School', 5], hospital: ['Hospital', 5], building: ['Building', 6],
  hotel: ['Hotel', 6], worship: ['Place of worship', 6], shop: ['Shop', 7], food: ['Food', 7],
};
// Other words people type for names as they stand in the data.
const ALIASES = [['kl ', 'kuala lumpur '], ['klia', 'kuala lumpur international airport klia'], ['upm', 'universiti putra malaysia'],
  ['ttdi', 'taman tun dr ismail'], ['pwtc', 'world trade centre pwtc']];

export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const farText = (m) => (m < 950 ? `${Math.max(10, Math.round(m / 10) * 10)} m` : `${(m / 1000).toFixed(m < 9950 ? 1 : 0)} km`);

// ---------- searching names ----------

const plain = (text) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const plainCode = (code) => code.toLowerCase().replace(/^([a-z]{2}) ?0*/, '$1');

// How well a name fits: exact, at the start, at the start of a word, inside, or all words somewhere.
function fit(name, q, words) {
  if (name.startsWith(q)) return name.length === q.length ? -1 : 0;
  const at = name.indexOf(q);
  if (at >= 0) return name.includes(` ${q}`) ? 1 : 2;
  if (words.length < 2) return 9;
  return words.every((w) => name.startsWith(w) || name.includes(` ${w}`)) ? 3 : 9;
}

export class Search {
  // stations: groups of the network
  constructor(stations) {
    this.list = [];
    this.taken = new Map();
    for (const s of stations) {
      this.add({ kind: 'station', label: s.label, rank: 0, name: s.name, x: s.x, z: s.z, group: s, codes: s.codes.map((c) => plainCode(c[1])) });
    }
    for (const m of LANDMARKS) this.add({ kind: 'landmark', label: 'Landmark', rank: 1, name: m.name, x: m.x, z: m.z });
    for (const e of this.list) {
      const found = ALIASES.filter(([short]) => `${e.plain} `.includes(short));
      if (found.length) e.also = found.map(([short, long]) => `${e.plain} `.replace(short, long).trim());
    }
  }

  add(entry) {
    entry.plain = plain(entry.name);
    const same = this.taken.get(entry.plain);
    if (same) {
      for (const o of same) if ((o.x - entry.x) ** 2 + (o.z - entry.z) ** 2 < 250000) return;
      same.push(entry);
    } else this.taken.set(entry.plain, [entry]);
    this.list.push(entry);
  }

  // The data of places.bin: thousands of names. They are taken in small bites, so that slow devices do not stall.
  async learn({ kinds, n, k, x, z }) {
    let from = performance.now();
    for (let i = 0; i < n.length; i++) {
      const [label, rank] = KINDS[kinds[k[i]]] ?? ['Place', 6];
      this.add({ kind: kinds[k[i]], label, rank, name: n[i], x: x[i], z: z[i] });
      if (i % 16 || performance.now() - from < 5) continue;
      await new Promise((r) => setTimeout(r, 4));
      from = performance.now();
    }
    return this;
  }

  find(text, from, most = ROWS) {
    const q = plain(text);
    if (!q) return [];
    const words = q.split(' ');
    const code = /^(kj|ag|sp|sa|kg|py|kt|mr) ?\d{1,2}a?$/.test(q) ? plainCode(q) : null;
    const found = [];
    for (const e of this.list) {
      let tier = fit(e.plain, q, words);
      if (e.also) for (const other of e.also) tier = Math.min(tier, fit(other, q, words));
      let key;
      if (code && e.codes?.some((c) => c.startsWith(code))) key = e.codes.includes(code) ? -40 : -20;
      else if (tier === 9) continue;
      // Stations and landmarks come before other places that fit a little better.
      else key = tier < 0 ? -30 + e.rank : tier * 10 + e.rank - (e.rank <= 1 ? 12 : 0);
      const d = from ? distance(e, from) : 0;
      const last = found[most - 1];
      if (last && (key > last.key || (key === last.key && d >= last.d))) continue;
      // The same name a few streets apart is listed once.
      if (found.some((f) => f.e.plain === e.plain && distance(f.e, e) < 2000)) continue;
      let i = found.length;
      while (i && (found[i - 1].key > key || (found[i - 1].key === key && found[i - 1].d > d))) i--;
      found.splice(i, 0, { e, key, d });
      if (found.length > most) found.pop();
    }
    return found.map((f) => f.e);
  }
}

// A row for a search result: badges or a mark, the name, what it is and how far.
function resultBody(entry, from, lines, typed) {
  const at = typed ? entry.name.toLowerCase().indexOf(typed.trim().toLowerCase()) : -1;
  const name = at < 0 ? [entry.name] : [entry.name.slice(0, at), el('b', entry.name.slice(at, at + typed.trim().length)), entry.name.slice(at + typed.trim().length)];
  const sub = [entry.label, from && farText(distance(entry, from))].filter(Boolean).join(' · ');
  return [
    el('span.kv-option-words', el('span.kv-option-name', ...name), el('span.kv-option-sub', sub)),
    entry.group && el('span.kv-badges', ...entry.group.lines.map((l) => badge(lines[l]))),
  ];
}

// A field with a list of suggestions below it.
export class Combo {
  constructor(screen, id, label, placeholder, onPick) {
    this.screen = screen;
    this.onPick = onPick;
    this.value = null;
    this.rows = [];
    this.active = 0;
    this.input = el('input.kv-field', {
      id, type: 'text', placeholder, autocomplete: 'off', spellcheck: false, enterKeyHint: 'search',
      role: 'combobox', 'aria-autocomplete': 'list', 'aria-expanded': 'false', 'aria-controls': `${id}-list`, 'aria-label': label,
    });
    this.list = el('ul.kv-options', { id: `${id}-list`, role: 'listbox', 'aria-label': label, hidden: true });
    this.node = el('div.kv-combo', el('label.kv-combo-label', { htmlFor: id }, label), this.input, this.list);
    this.input.addEventListener('focus', () => this.focus());
    this.input.addEventListener('input', () => this.suggest(this.input.value));
    this.input.addEventListener('blur', () => this.blur());
    this.input.addEventListener('keydown', (e) => this.key(e));
    // The first click selects the old name, so that typing replaces it.
    this.input.addEventListener('mouseup', (e) => this.fresh && (e.preventDefault(), (this.fresh = false)));
  }

  get open() {
    return !this.list.hidden;
  }

  set(value) {
    this.value = value;
    this.input.value = value?.name ?? '';
    this.close();
  }

  focus() {
    this.fresh = true;
    this.input.select();
    this.screen.expand();
    if (!this.value || this.value.kind === 'here') this.suggest('');
  }

  blur() {
    this.close();
    this.input.value = this.value?.name ?? '';
  }

  suggest(text) {
    const entries = this.screen.suggestions(this, text);
    this.entries = entries;
    this.active = 0;
    const from = this.screen.here();
    this.rows = entries.map((entry, i) => {
      const row = el('li.kv-option', { role: 'option', id: `${this.input.id}-${i}` }, ...resultBody(entry, entry.kind === 'here' ? null : from, this.screen.lines, text));
      tap(row, () => this.pick(i));
      return row;
    });
    const none = !entries.length && !!text.trim();
    this.list.replaceChildren(...(none ? [el('li.kv-empty', this.screen.lines ? 'No place with that name.' : 'The names are still loading.')] : this.rows));
    show(this.list, none || entries.length > 0);
    this.input.setAttribute('aria-expanded', String(this.open));
    this.mark();
    if (this.open) this.list.scrollIntoView({ block: 'nearest' });
  }

  mark() {
    this.rows.forEach((row, i) => row.setAttribute('aria-selected', String(i === this.active)));
    if (this.rows[this.active]) {
      this.input.setAttribute('aria-activedescendant', this.rows[this.active].id);
      this.rows[this.active].scrollIntoView({ block: 'nearest' });
    } else this.input.removeAttribute('aria-activedescendant');
  }

  key(e) {
    const step = e.code === 'ArrowDown' ? 1 : e.code === 'ArrowUp' ? -1 : 0;
    if (step) {
      e.preventDefault();
      if (!this.open) return this.suggest(this.input.value);
      this.active = (this.active + step + this.rows.length) % (this.rows.length || 1);
      this.mark();
    } else if (e.code === 'Enter' || e.code === 'NumpadEnter') {
      e.preventDefault();
      if (this.open && this.rows.length) this.pick(this.active);
    }
    return undefined;
  }

  pick(i) {
    const entry = this.entries[i];
    this.close();
    this.input.value = entry.name;
    this.onPick(entry);
  }

  close() {
    this.list.hidden = true;
    this.input.setAttribute('aria-expanded', 'false');
    this.input.removeAttribute('aria-activedescendant');
  }
}

// The fields From and To with a button to swap them. changed() is called with every new choice.
export class Ends {
  constructor(finder, id, { mine = false, changed, expand } = {}) {
    this.finder = finder;
    this.mine = mine;
    this.changed = changed;
    this.expand = expand ?? (() => {});
    this.from = this.to = null;
    this.fromBox = new Combo(this, `${id}-from`, 'From', 'Station or place', (e) => this.pick('from', e));
    this.toBox = new Combo(this, `${id}-to`, 'To', 'Where do you want to go?', (e) => this.pick('to', e));
    const swap = tap(el('button.kv-btn.kv-btn--icon.kv-swap', { type: 'button', title: 'Swap start and destination', 'aria-label': 'Swap start and destination' }, icon('swap', 20)),
      () => this.set(this.to, this.from, true));
    this.node = el('div.kv-fields', this.fromBox.node, this.toBox.node, swap);
    finder.told.add(() => {
      const open = [this.fromBox, this.toBox].find((c) => c.open || document.activeElement === c.input);
      open?.suggest(open.input.value);
    });
  }

  get lines() {
    return this.finder.lines;
  }

  here() {
    return this.mine && !this.finder.game.ui.intro.open ? this.finder.here() : null;
  }

  suggestions(box, text) {
    if (!this.finder.prepare()) return [];
    const other = box === this.fromBox ? this.to : this.from;
    return this.finder.suggestions(text, this.mine && box === this.fromBox, true).filter((e) => text.trim() || e.name !== other?.name);
  }

  set(from, to, tell = false) {
    this.from = from;
    this.to = to;
    this.fromBox.set(from);
    this.toBox.set(to);
    if (tell) this.changed?.();
  }

  pick(which, entry) {
    this[which] = this.finder.value(entry);
    this[`${which}Box`].set(this[which]);
    if (which === 'from' && !this.to) this.toBox.input.focus({ preventScroll: true });
    else document.activeElement?.blur?.();
    this.changed?.();
  }
}

// ---------- from here to there ----------

export class Finder {
  constructor(game) {
    this.game = game;
    this.places = null; // the data of places.bin
    this.search = null;
    this.told = new Set(); // called when more names are there
  }

  // Everything that needs the train network, as soon as it is there.
  prepare() {
    const { network } = this.game;
    if (!network) return false;
    if (this.network === network) return true;
    this.network = network;
    this.lines = network.lines;
    this.planner = this.game.planner ??= new Planner(network);
    this.groups = this.groupStations();
    this.search = new Search(this.groups.list);
    this.loadPlaces();
    for (const run of this.told) run(this.places);
    return true;
  }

  // Until all names are there, the search knows stations and landmarks.
  loadPlaces() {
    loadPlaces().then(async (data) => {
      const search = await new Search(this.groups.list).learn(data);
      this.places = data;
      this.search = search;
      for (const run of this.told) run(data);
    }).catch((e) => console.warn('place names', e.message));
  }

  // A station group by one of its codes, such as KJ15.
  byCode(code) {
    return this.groups.list.find((g) => g.codes.some((c) => c[1] === code));
  }

  // The platforms of one station, such as Masjid Jamek on three lines, count as one station here.
  groupStations() {
    const byKey = new Map();
    const of = new Map(); // station id -> group
    for (const st of this.network.stations) {
      const key = `${st.hub} ${st.name}`;
      let group = byKey.get(key);
      if (!group) byKey.set(key, (group = { name: st.name, hub: st.hub, x: st.x, z: st.z, ids: [], codes: [], lines: [] }));
      group.ids.push(st.id);
      for (const [line, code] of Object.entries(st.codes)) group.codes.push([line, code]);
      for (const q of st.stops) if (!group.lines.includes(q.l)) group.lines.push(q.l);
      of.set(st.id, group);
    }
    const list = [...byKey.values()];
    for (const g of list) {
      g.lines.sort((a, b) => a - b);
      const types = [...new Set(g.lines.map((l) => this.network.lines[l].type))].map((t) => (t === 'ERL' ? 'KLIA Transit' : t));
      g.label = `${types.join(' and ')} station`;
    }
    return { list, of };
  }

  // Where the player is. Null while there is no city yet.
  here() {
    const { player, travel } = this.game;
    if (!player) return null;
    if (travel?.ride) {
      const { now, line } = travel.ride;
      const stop = now.stop ?? now.next;
      return { x: player.x, z: player.z, name: 'Where I am', aboard: { line: line.index, d: now.d, i: stop.i, left: now.stop ? 0 : now.left } };
    }
    const station = travel?.room?.id ?? travel?.at?.s?.id;
    if (station !== undefined) return { x: player.x, z: player.z, name: 'Where I am', station, platform: travel.room ? true : !!travel.at.on };
    return { x: player.x, z: player.z, name: 'Where I am' };
  }

  // A search result, a station group or a point as the value of a field.
  value(entry) {
    if (entry.kind === 'here') return { kind: 'here', name: 'Where I am' };
    const group = entry.group ?? (entry.ids ? entry : null);
    if (group) return { kind: 'station', name: group.name, ids: group.ids, x: group.x, z: group.z };
    return { kind: 'point', name: entry.name, x: entry.x, z: entry.z };
  }

  valueOf(to, end) {
    return to.station !== undefined ? this.value(this.groups.of.get(to.station)) : { kind: 'point', name: end.name, x: end.x, z: end.z };
  }

  // What the planner is asked: a station has one entry for each of its platforms.
  asks(value) {
    if (value.kind === 'here') return [this.here()];
    if (value.kind === 'station') return value.ids.map((id) => ({ station: id }));
    return [{ x: value.x, z: value.z, name: value.name }];
  }

  // A name for a point clicked on the map.
  pointName(p) {
    const data = this.places;
    if (!data) return 'Point on the map';
    let near = 150 ** 2, name = null, wide = 2500 ** 2, area = null;
    for (let i = 0; i < data.n.length; i++) {
      const d = (data.x[i] - p.x) ** 2 + (data.z[i] - p.z) ** 2;
      if (d < near) [near, name] = [d, data.n[i]];
      if (d < wide && /^place[1-3]$/.test(data.kinds[data.k[i]])) [wide, area] = [d, data.n[i]];
    }
    return name || area ? `Point ${name ? 'near' : 'in'} ${name ?? area}` : 'Point on the map';
  }

  // Names that fit what is typed. mine: also offer the player's own position. popular: with nothing
  // typed yet, offer well-known places.
  suggestions(text, mine, popular = false) {
    if (!this.search) return [];
    const { player, ui } = this.game;
    const own = mine && player && !ui.intro.open && { kind: 'here', label: 'Your position', name: 'Where I am', x: player.x, z: player.z };
    if (!text.trim() || text === 'Where I am') {
      const known = popular ? POPULAR.map((name) => this.search.find(name, null, 1)[0]).filter(Boolean) : [];
      return [...(own ? [own] : []), ...known];
    }
    const found = this.search.find(text, player);
    if (own && 'where i am'.startsWith(plain(text))) found.unshift(own);
    return found.slice(0, ROWS);
  }

  // Are the two ends the same place?
  same(froms, tos) {
    const a = froms[0];
    if (a.aboard) return false;
    return tos.some((b) => (b.station !== undefined
      ? a.station !== undefined && this.groups.of.get(a.station) === this.groups.of.get(b.station)
      : a.station === undefined && distance(a, b) < 30));
  }

  // The best ways between two values of the fields.
  plan(from, to, options = {}) {
    const froms = this.asks(from), tos = this.asks(to);
    if (this.same(froms, tos)) return [];
    return this.planner.pick(froms.flatMap((a) => tos.flatMap((b) => this.planner.routes(a, b, options))), options.max ?? 3);
  }

  // Plain words when the trains do not help much.
  notes(route) {
    const { name } = route.end;
    const rides = route.legs.filter((g) => g.kind === 'ride');
    if (!rides.length) {
      return [route.total > 25 * 60 ? 'No train helps with this trip. It is a long walk, a car or taxi is the better way.' : 'No train needed: walking is the quickest way.'];
    }
    const straight = distance(route.start, route.end);
    if (route.total > 45 * 60 && route.walk > route.total * 0.8 && route.metres > straight * 0.8) {
      return ['The trains do not help much here: nearly all of this is on foot. A car or taxi is the better way.'];
    }
    return route.legs.filter((g) => g.part === 'street' && g.metres >= 2000).map((g) => {
      const atEnd = g === route.legs[route.legs.length - 1];
      const part = atEnd ? `${name}: the last ${farText(g.metres)}, from ${g.from.name},` : `the start: the first ${farText(g.metres)}, to ${g.to.name},`;
      return `No station is close to ${part} are on foot. A car or taxi would be quicker for that part.`;
    });
  }

  // The exits of a station: { name, side: 'south east', near: 'Suria KLCC' }.
  exitsOf(id) {
    const st = this.network.stations[id];
    return (st.exits ?? []).map((exit, i) => {
      const spot = this.planner.exits[id][i] ?? st;
      return { name: exit.name, side: this.side(st, spot), near: this.landmarkNear(spot, st.name) };
    });
  }

  side(st, p) {
    const names = ['east', 'south east', 'south', 'south west', 'west', 'north west', 'north', 'north east'];
    return names[(Math.round(Math.atan2(p.z - st.z, p.x - st.x) / (Math.PI / 4)) + 8) % 8];
  }

  // The best known thing close to an exit: a landmark, else a mall or hospital before a hotel.
  // Something named after the station itself tells nothing, so it is passed over.
  landmarkNear(p, station) {
    const tells = (name) => !name.toLowerCase().includes(station.toLowerCase());
    const famous = LANDMARKS.find((m) => distance(m, p) < 180 && tells(m.name));
    const data = this.places;
    if (famous || !data) return famous?.name ?? '';
    const worth = { mall: 0, hospital: 0, park: 1, worship: 1, school: 2, sight: 2, hotel: 2, building: 3 };
    let best = '', score = Infinity;
    for (let i = 0; i < data.n.length; i++) {
      const dx = data.x[i] - p.x, dz = data.z[i] - p.z;
      if (Math.abs(dx) > 160 || Math.abs(dz) > 160) continue;
      const rank = worth[data.kinds[data.k[i]]];
      const s = rank * 60 + Math.hypot(dx, dz);
      if (rank !== undefined && s < score && data.n[i].length < 40 && tells(data.n[i])) [best, score] = [data.n[i], s];
    }
    return best;
  }
}
