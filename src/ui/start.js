// The first screen, the guide. The city is already there behind it, so it stays at the side (at the bottom on
// an upright phone) and leaves the middle of the view free. From the city one comes back to it, see comeBack().

import { tryCity } from '../core/device.js';
import { DRIVING, save, settings } from '../core/settings.js';
import { el, key, setText, show, tap } from './dom.js';
import { icon, setIcon } from './icons.js';
import { reportLink } from './notices.js';

export const PLACES = [
  { name: 'KLCC', x: 197, z: 183, turn: -2.418, pitch: 0.22 }, // in the park at the lake, facing the mall and the twin towers
  { name: 'KL Sentral', station: 'KJ15', x: -2783, z: 2628 },
  { name: 'Batu Caves', x: -3109, z: -8745, turn: -1.02, pitch: 0.18 }, // on the square in front of the stairs
  { name: 'Merdeka Square', x: -1995, z: 1080, turn: 0, pitch: 0.06 },
  { name: 'Bukit Bintang', x: -60, z: 1270 },
  { name: 'Putrajaya', x: -2340, z: 24585, turn: -2.81, pitch: 0.1 }, // on Dataran Putra, beside the mosque
  { name: 'KLIA T1', station: 'KT5', x: -792, z: 44590 },
];

const KEYS = [
  [['W', 'A', 'S', 'D'], 'walk'], [['Mouse'], 'look around'], [['Shift'], 'run'], [['Space'], 'jump'], [['E'], 'use, get on'],
  ...(DRIVING ? [[['F'], 'car']] : []), [['V'], 'change view'], [['M'], 'map'], [['G'], 'guide'], [['H'], 'help'],
];
const FINGERS = [
  [['Left thumb'], 'walk'], [['Drag right'], 'look around'], [['Big button'], 'use, get on'], [['Round buttons'], `run, jump, view, map, guide${DRIVING ? ', car' : ''}`],
];

// The controls as key caps with their meaning. Also used by the help screen.
export function controlList(touch) {
  return el('ul.kv-controls', ...(touch ? FINGERS : KEYS).map(([caps, what]) => el('li', el('span.kv-caps', ...caps.map(key)), el('span', what))));
}

const BACK = 'Back to the 3D city';

// Stations named on the loading line: a part of the LRT Kelana Jaya Line.
const STOPS = ['Gombak', 'Wangsa Maju', 'Ampang Park', 'KLCC', 'Masjid Jamek', 'Pasar Seni', 'KL Sentral'];

export class Start {
  constructor(ui) {
    this.ui = ui;
    this.game = ui.game;
    this.open = false;
    this.place = PLACES[0];
    this.at = PLACES[0]; // where the player really is
    this.share = 0;
    this.real = false; // the real progress is known
    this.ready = false;
    this.walked = false; // somebody has been in the city already, and can come back from there
  }

  build() {
    this.fillBar = el('div.kv-load-fill');
    this.dots = STOPS.map((_, i) => el('span.kv-load-dot', { style: `left:${(i / (STOPS.length - 1)) * 100}%` }));
    this.station = el('span');
    this.state = el('span', 'Loading the city');
    const line = el('div.kv-load', { role: 'progressbar', 'aria-label': 'Loading the city', 'aria-valuemin': 0, 'aria-valuemax': 100 },
      el('div.kv-load-line', el('div.kv-load-track', this.fillBar), ...this.dots),
      el('div.kv-load-words', this.station, this.state));
    this.bar = line;
    this.go = tap(el('button.kv-btn.kv-btn--light.kv-start-go', { type: 'button', disabled: true }, 'Start walking'), () => this.begin());

    this.chips = PLACES.map((p) => tap(el('button.kv-chip', { type: 'button', 'aria-pressed': String(p === this.place) }, p.name), () => this.choose(p)));
    this.soundIcon = icon(settings.sound ? 'sound' : 'mute', 20);
    this.soundText = el('span', settings.sound ? 'Sound on' : 'Sound off');
    this.sound = tap(el('button.kv-btn.kv-btn--quiet.kv-start-sound', { type: 'button', 'aria-pressed': String(settings.sound) }, this.soundIcon, this.soundText), () => this.ui.setSound(!settings.sound));

    this.test = tap(el('button.kv-btn.kv-btn--quiet.kv-start-sound', { type: 'button' }, 'Check this device'), () => this.checkNow());

    this.fields = [this.field('from', 'From', 'Station or place'), this.field('to', 'To', 'Where do you want to go?')];
    const teach = tap(el('button.kv-btn.kv-btn--main.kv-start-go', { type: 'button' }, 'Show me how'), () => this.teach());

    this.shut = tap(el('button.kv-btn.kv-btn--icon.kv-btn--quiet', { type: 'button', hidden: true, title: BACK, 'aria-label': BACK }, icon('close', 20)), () => this.begin());

    this.node = el('div.kv-start', { role: 'dialog', tabIndex: -1, 'aria-modal': 'true', 'aria-labelledby': 'kv-title' },
      el('div.kv-start-inner',
        el('div.kv-start-top', el('h1.kv-title', { id: 'kv-title' }, 'Klang Valley 3D'), this.shut),
        el('p.kv-lead', 'See the Klang Valley by public transport: learn a trip, then ride it in 3D.'),
        this.news = el('section.kv-notices', { 'aria-label': 'Notices about trains', hidden: true }),
        el('section.kv-start-part', { 'aria-labelledby': 'kv-learn-title' },
          el('h2.kv-start-head', { id: 'kv-learn-title' }, 'Learn a trip by train'),
          ...this.fields.map((f) => f.node),
          teach,
          this.saved = el('div.kv-saved', { hidden: true })),
        el('section.kv-start-part.kv-start-city', { 'aria-labelledby': 'kv-walk-title' },
          el('h2.kv-start-head', { id: 'kv-walk-title' }, 'Walk around in 3D'),
          line,
          this.go),
        el('section.kv-start-part.kv-start-flat', { 'aria-labelledby': 'kv-map-title' },
          el('h2.kv-start-head', { id: 'kv-map-title' }, 'Look at the map'),
          this.why = el('p.kv-start-why'),
          tap(el('button.kv-btn.kv-btn--light.kv-start-go', { type: 'button' }, 'Open the map'), () => this.ui.open('map')),
          this.again = tap(el('button.kv-btn.kv-btn--quiet.kv-start-again', { type: 'button', hidden: true }), () => tryCity())),
        el('div.kv-start-places', { role: 'group', 'aria-labelledby': 'kv-places-title' }, this.placesHead = el('h2.kv-head', { id: 'kv-places-title' }, 'Start at'), this.chipRow = el('div.kv-chips', ...this.chips)),
        el('div.kv-start-keys', el('h2.kv-head', 'Controls'), controlList(this.game.input.touch || this.ui.touch?.on)),
        el('div.kv-start-foot', this.sound, this.test, el('p.kv-credit', 'Map data © OpenStreetMap contributors'),
          el('p.kv-credit', reportLink(), '. Check ', el('a', { href: 'https://myrapid.com.my', target: '_blank', rel: 'noopener' }, 'Rapid KL'), ' before you travel.'))));
    this.ui.notices.told.add(() => this.tellNews());
    this.ui.finder.told.add(() => this.tellNews()); // now the lines have their names
    this.ui.trips.told.add(() => this.tellTrips());
    this.tellTrips();
    this.ui.notices.load();
  }

  tellNews() {
    const { notices } = this.ui, nodes = notices.nodes(notices.list());
    this.news.replaceChildren(...nodes);
    show(this.news, nodes.length > 0);
    this.tellTrips();
  }

  tellTrips() {
    const rows = this.ui.trips.rows();
    this.saved.replaceChildren(el('h3.kv-head', 'Your saved trips'), ...rows, this.ui.push.node ?? '');
    show(this.saved, rows.length > 0);
  }

  // Looks like a field to type in and opens the lesson with that field ready.
  field(which, label, hint) {
    const text = el('span.kv-start-field-text', hint);
    const node = tap(el('button.kv-start-field', { type: 'button' }, el('span.kv-start-field-label', label), text), () => this.ui.open('learn', { focus: which }));
    return { node, text, hint };
  }

  // The trip chosen in the lesson, to come back to.
  trip(from, to) {
    this.trips = [from, to];
    this.fields?.forEach((f, i) => {
      setText(f.text, this.trips[i]?.name ?? f.hint);
      f.node.classList.toggle('kv-filled', !!this.trips[i]);
    });
  }

  teach() {
    const [from, to] = this.trips ?? [];
    this.ui.open('learn', from && to ? {} : { focus: from ? 'to' : 'from' });
  }

  // How smooth is it on this device? The check needs the city, or to know that there will be none.
  checkNow() {
    if (this.ready || this.game.lite) return void this.ui.check.start();
    this.checking = true;
    setText(this.test, 'The check starts when the city is there');
  }

  // Without the 3D city there are only the lesson and the map. why: what to tell people, again: what
  // the button says that tries the city anyway.
  flat({ why, again }) {
    clearInterval(this.timer);
    this.game.lite = true;
    this.reason = why;
    this.readyAt = performance.now();
    this.ui.root.classList.add('kv--flat');
    setText(this.why, why);
    setText(this.again, again ?? '');
    show(this.again, !!again);
    if (this.checking) this.check();
  }

  check() {
    this.checking = false;
    setText(this.test, 'Check this device');
    this.ui.check.start();
  }

  // After a restart: go on where somebody was.
  goBack(place) {
    this.place = this.at = { ...place, name: 'Where you were' };
    const chip = (this.backChip = tap(el('button.kv-chip', { type: 'button', 'aria-pressed': 'true' }, 'Where you were'), () => this.choose(this.back)));
    this.back = this.place;
    this.chips.forEach((c) => c.setAttribute('aria-pressed', 'false'));
    this.chips.push(chip);
    this.chipRow.prepend(chip);
    if (place.station) this.at = null; // it takes a step more to get there
  }

  // Resolves when the player presses the button.
  show(ready) {
    if (!this.node) this.build();
    this.open = true;
    this.game.input.free = false;
    this.ui.root.append(this.node);
    this.ui.root.classList.add('kv--start');
    this.since = performance.now();
    this.timer = setInterval(() => this.creep(), 120);
    this.paint();
    Promise.resolve(ready).then(() => this.loaded(), (err) => this.failed(err));
    this.ui.back.changed(); // a page that was loaded anew begins where it was left
    return new Promise((done) => (this.done = done));
  }

  // The share of loading that is done, 0 to 1. May be called at any time.
  progress(share) {
    this.real = true;
    this.share = Math.max(this.share, Math.min(1, share));
    if (this.open) this.paint();
  }

  // Without real numbers the line creeps on, slower the further it is.
  creep() {
    if (this.ready) return;
    const t = (performance.now() - this.since) / 1000;
    const guess = this.real ? Math.min(0.96, this.share + 0.002) : 0.92 * (1 - Math.exp(-t / 4));
    this.share = Math.max(this.share, guess);
    this.paint();
  }

  paint() {
    const share = this.ready ? 1 : this.share;
    this.fillBar.style.transform = `scaleX(${share.toFixed(3)})`;
    const at = Math.floor(share * (STOPS.length - 1) + 0.001);
    this.dots.forEach((dot, i) => dot.classList.toggle('kv-on', i <= at));
    setText(this.station, this.ready ? `Arrived at ${STOPS[at]}` : `Passing ${STOPS[at]}`);
    setText(this.state, this.ready ? 'The city is ready' : `Loading the city, ${Math.round(share * 100)} %`);
    this.bar.setAttribute('aria-valuenow', Math.round(share * 100));
  }

  loaded() {
    clearInterval(this.timer);
    if (this.game.lite) return;
    this.ready = true;
    this.readyAt = performance.now();
    if (!this.node) return;
    if (this.back) this.goBack(this.back);
    this.paint();
    this.go.disabled = false;
    this.move();
    if (this.checking) this.check();
  }

  // Not even the train network could be loaded.
  failed(err) {
    console.error(err);
    this.flat({ why: 'Klang Valley 3D could not be loaded. Check your connection.', again: 'Try again' });
  }

  choose(place) {
    this.place = place;
    this.chips.forEach((chip, i) => chip.setAttribute('aria-pressed', String((PLACES[i] ?? this.back) === place)));
    this.move();
  }

  // Goes to the chosen place as soon as the game can, so that it shows behind this screen.
  move() {
    const { game, place } = this;
    if (!this.ready || place === this.at || !game.go) return;
    this.at = place;
    Promise.resolve(game.go(place)).catch((e) => console.warn('go', e));
  }

  begin() {
    if (!this.ready || !this.open) return;
    this.move();
    this.leave();
  }

  // From the city back to this page. The city goes on behind it, and nobody is moved: whoever goes back stands, rides or is led as before.
  comeBack() {
    const { ui, game: { input } } = this;
    if (this.open || !this.walked || ui.current || ui.chooser) return;
    this.open = true;
    ui.back.changed();
    this.at = null; // they can be anywhere by now, so every place in the list leads somewhere
    this.choose(null);
    input.free = false;
    input.unlock?.();
    ui.touch?.release();
    ui.notices.load();
    ui.root.append(this.node);
    ui.root.classList.add('kv--start');
    this.node.scrollTop = 0;
    this.node.focus({ preventScroll: true }); // so that a reader says its title, and Tab begins there
  }

  // While this page lies over the city, Escape leads back, as from every other screen.
  update() {
    if (this.walked && this.game.input.hit('back')) this.begin();
  }

  // The first time in the city: from now on this page is there to come back to.
  enter() {
    this.walked = true;
    show(this.bar, false);
    show(this.shut, true);
    setText(this.go, BACK);
    setText(this.placesHead, 'Go to');
    this.backChip?.remove();
  }

  // Takes this screen away; the city is all there is now.
  leave() {
    if (!this.open) return;
    this.open = false;
    this.ui.back.changed();
    if (!this.walked) this.enter();
    const { game } = this;
    game.sound?.unlock?.();
    game.input.free = true;
    game.input.pressed.clear();
    game.input.lock?.();
    this.ui.root.classList.remove('kv--start');
    this.node.remove();
    this.done?.();
  }

  // Sound was switched on or off.
  sounds(on) {
    if (!this.node) return;
    setIcon(this.soundIcon, on ? 'sound' : 'mute');
    setText(this.soundText, on ? 'Sound on' : 'Sound off');
    this.sound.setAttribute('aria-pressed', String(on));
  }
}
