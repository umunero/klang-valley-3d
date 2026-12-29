// The tab "Traffic" of the map: the roads that are named for jams and for accidents, and a working day of jams, simulated.
// Where the facts come from and what is a guess stands in docs/roads.md.

import { END, EVENING, MORNING, RUSH, START, STEPS, jamMinutes, slowness, stepOf, weightOf } from '../roads/day.js';
import { CRASH, JAM, ONLY_OLD, RoadLayer, crashStep } from '../roads/layer.js';
import { LISTS, OLD, ROADS } from '../roads/lists.js';
import { loadRoads } from '../roads/courses.js';
import { HEAVY } from './mapview.js';
import { settings } from '../core/settings.js';
import { el, setText, show, tap } from './dom.js';
import { icon, setIcon } from './icons.js';

const HOUR = 2.5; // seconds that an hour takes while the day plays
const BAR = 30; // minutes of a bar in the strip of the day
const FIRST = 6 * 60, REST = 18 * 60; // the day starts to play here, or stands still here
const TIMES = [['Morning', 7 * 60 + 45], ['Noon', 13 * 60], ['Evening', 18 * 60]];
const LEVELS = ['Free', 'Slow', 'Jam', 'Bad jam'];
const AROUND = [-13500, -9700, 5500, 9700]; // the part of the map that is shown first, x0 z0 x1 z1: most of the roads are there

const LINKS = {
  tomtom: 'https://www.tomtom.com/traffic-index/city/kuala-lumpur/',
  buses: 'https://developer.data.gov.my/realtime-api/gtfs-static',
};

const button = (spec, props, run, ...kids) => tap(el(spec, { type: 'button', ...props }, ...kids), run);
const link = (href, text) => el('a', { href, target: '_blank', rel: 'noopener' }, text);
const many = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const clock = (m) => `${Math.floor(m / 60)}:${String(Math.floor(m % 60)).padStart(2, '0')}`;
const times = (slow) => `${slow.toFixed(1)} ×`;
const percent = (share) => `${Math.round(share * 100)}%`;

const JAMS = ROADS.filter((r) => r.jams);
const numberOf = (road) => ROADS.indexOf(road);
const recent = (ids) => ids.filter((id) => !OLD.includes(id)).length;

// What the time of the day is like
function partOf(m) {
  const { morning: [a, b], evening: [c, d] } = RUSH;
  if (m < a) return 'Early morning';
  if (m <= b) return 'Morning rush';
  if (m < c) return m < 12 * 60 ? 'Late morning' : m < 14 * 60 ? 'Noon' : 'Afternoon';
  if (m <= d) return 'Evening rush';
  return m < 21 * 60 ? 'Evening' : 'Late evening';
}

export class Traffic {
  constructor(map) {
    this.map = map;
    this.view = map.view;
    this.layer = new RoadLayer(this.view);
    this.kind = 'jams';
    this.road = null; // the road whose page is open
    this.minute = REST;
    this.playing = false;
    this.wait = 0; // seconds until the time is shown again
    this.on = false;
    this.note = el('p.kv-map-note', { hidden: true }, (this.noteTime = el('b')), 'Simulated, not live');
    this.buildDay();
  }

  // ---------- opening and leaving the tab ----------

  // on: the tab is open, and no page of a station lies over it
  show(on) {
    if (on === this.on) return;
    this.on = on;
    this.lay();
    if (on) this.load();
    else this.layer.rest();
  }

  // Lays the roads on the map or takes them away. Until they are loaded the map stays as it is.
  lay() {
    const roads = this.on && this.layer.near ? this.layer : null;
    show(this.note, !!roads && this.kind === 'jams');
    if (roads === this.view.roads) return;
    this.view.roads = roads;
    this.view.dirty = true;
  }

  load() {
    if (this.layer.near) return;
    this.failed = false;
    loadRoads().then((courses) => {
      this.layer.setRoads(courses);
      // The first time the day starts to run by itself, not for people who want little movement or save battery.
      this.playing = !this.view.still && !settings.calm;
      this.minute = this.playing ? FIRST : REST;
      if (!this.on) return;
      this.lay();
      this.around();
      this.render();
    }).catch((e) => {
      console.warn('roads', e.message);
      this.failed = true;
      if (this.on) this.render();
    });
  }

  // Shows the part of the valley with most of the roads. A slow device goes there at once: on the way it would have to draw the map many times.
  around() {
    const [x0, z0, x1, z1] = AROUND, { w, h, cost, insets: { left, right, top, bottom } } = this.view;
    this.view.show((x0 + x1) / 2, (z0 + z1) / 2, Math.min((w - left - right - 24) / (x1 - x0), (h - top - bottom - 24) / (z1 - z0)), cost < HEAVY);
  }

  render() {
    this.map.render();
  }

  // ---------- the pages ----------

  page() {
    if (!this.layer.near) {
      return el('div.kv-page', this.failed
        ? el('div.kv-blank', el('p', { role: 'status' }, 'The roads could not be loaded.'), button('button.kv-btn', {}, () => {
          this.load();
          this.render();
        }, 'Try again'))
        : el('p.kv-note', { role: 'status' }, 'The roads are loading ...'));
    }
    this.layer.set({ kind: this.kind, picked: this.road ? numberOf(this.road) : -1, minute: this.minute });
    show(this.note, this.on && this.kind === 'jams');
    this.rows = [];
    const page = this.road ? this.roadPage(this.road) : this.kind === 'jams' ? this.jamPage() : this.crashPage();
    this.strip();
    this.showTime();
    return page;
  }

  setKind(kind) {
    if (this.kind === kind) return;
    this.kind = kind;
    this.turn('.kv-chip[aria-pressed="true"]');
  }

  // Shows another page. With the keyboard the focus goes on to a part of it.
  turn(next) {
    const keys = this.map.body.contains(document.activeElement);
    this.render();
    const part = this.map.body.querySelector(next);
    if (keys) part?.focus({ preventScroll: true });
    return part;
  }

  chips() {
    const chip = (kind, name) => button('button.kv-chip', { 'aria-pressed': String(this.kind === kind) }, () => this.setKind(kind), name);
    return el('div.kv-when', { role: 'group', 'aria-label': 'What the map shows' }, chip('jams', 'Jams'), chip('crashes', 'Accidents'));
  }

  legend(colors, words, old) {
    return el('ul.kv-road-legend', ...words.map((word, i) => el('li', this.sample(colors[i], old && i === words.length - 1), word)));
  }

  // A short piece of road in its colour
  sample(color, dashed = false) {
    const node = el(`span.kv-road-line${dashed ? '.kv-road-line--old' : ''}`, { 'aria-hidden': 'true' });
    node.style.setProperty('--road', color ?? CRASH[0]);
    return node;
  }

  jamPage() {
    return el('div.kv-page', this.chips(), this.day, this.sum, this.legend(JAM, LEVELS),
      el('h3.kv-head.kv-road-head', 'Roads named for jams'),
      el('p.kv-hint-line', 'A working day, simulated, not live. The number says how many times as long a drive takes as on an empty road.'),
      el('ul.kv-line-list', ...JAMS.map((road) => el('li', this.jamRow(road)))),
      this.about([
        ['Which roads', 'Lists of the police, city halls, the works ministry, universities and news, 2022 to 2026. One old list is from 2019. We found no open data with the jams of each road.'],
        ['How bad', el('span', `In 2025 a drive in Kuala Lumpur took ${percent(MORNING)} longer in the morning rush and ${percent(EVENING)} longer in the evening rush than on empty roads, says `, link(LINKS.tomtom, 'TomTom'), '.')],
        ['At what time', el('span', 'The shape of the day follows the ', link(LINKS.buses, 'bus timetable of Rapid KL'), ' for working days.')],
        ['How long', 'The minutes of jam a day were measured on four roads. For the others they are a guess: more lists, more minutes.'],
        ['Where', 'A jam begins where a list says so, and grows along the road. Where no list names a place, it is a guess.'],
        ['The colours', `Slow: a drive takes ${STEPS[0]} times as long as on an empty road, or more. Jam: from ${STEPS[1]}. Bad jam: from ${STEPS[2]}.`],
        ['The dots', 'They show where traffic flows and where it crawls. They are not single cars.'],
        ...(this.map.playing && this.map.game.quality?.jam ? [['In the city', 'Go to one of these roads: cars stand and crawl there as the map shows it for that time.']] : []),
      ]));
  }

  jamRow(road) {
    const value = el('span.kv-road-value'), line = this.sample(JAM[0]);
    const lists = recent(road.jams), words = road.minutes ? `${road.minutes} minutes of jam a day, measured` : lists ? `Named on ${many(lists, 'list')}` : 'Named in 2019 only';
    this.rows.push({ road, weight: weightOf(road), value, line });
    return this.row(road, line, words, value);
  }

  crashPage() {
    const roads = this.layer.order.crashes.map((r) => ROADS[r]);
    return el('div.kv-page', this.chips(),
      el('p.kv-hint-line', 'Darker: more lists name the road. It does not say how many accidents happen there: we have no open numbers for each road.'),
      this.legend(CRASH, ['1 list', '2 lists', '3 or more', 'only in 2014'], true),
      el('h3.kv-head.kv-road-head', 'Roads named for accidents'),
      el('ul.kv-line-list', ...roads.map((road) => el('li', this.crashRow(road)))),
      this.about([
        ['Which roads', 'Lists of the police, the road transport department (JPJ), Parliament and news, 2023 to 2026. One old list is from 2014.'],
        ['Which part', 'Most lists name a road but not the place, so the whole road is drawn.'],
      ]));
  }

  crashRow(road) {
    const step = crashStep(road), n = recent(road.crashes);
    return this.row(road, this.sample(CRASH[step], step === ONLY_OLD), road.crash ?? road.more, el('span.kv-road-value', n ? many(n, 'list') : '2014'));
  }

  row(road, line, sub, value) {
    return button('button.kv-row.kv-road-row', { 'data-road': road.id }, () => this.pick(road), line,
      el('span.kv-option-words', el('span.kv-option-name', road.name), sub && el('span.kv-option-sub', sub)), value);
  }

  roadPage(road) {
    const jams = this.kind === 'jams', page = [
      this.map.backButton('All roads', () => this.unpick()),
      el('div', el('h2.kv-page-title.kv-road-title', road.name), road.more && el('p.kv-step-sub', road.more)),
    ];
    if (jams) {
      const value = el('b'), line = this.sample(JAM[0]);
      this.rows.push({ road, weight: weightOf(road), value, line });
      page.push(this.day, el('p.kv-road-now', line, el('span', 'A drive takes ', value, ' as long as on an empty road.')), this.legend(JAM, LEVELS));
    }
    const facts = [];
    if (jams) {
      facts.push(['Minutes of jam a day', road.minutes ? `${road.minutes}, measured in 2024, says University UPM.` : `About ${jamMinutes(road)}, a guess from the number of lists.`]);
      facts.push([road.where ? 'Where' : 'Where (a guess)', road.where ? `${road.where}.` : road.from ? 'It begins where another busy road meets it.' : 'All of it.']);
    }
    if (road.crash && (!jams || road.crashes)) facts.push(['Accidents', `${road.crash}.`]);
    if (facts.length) page.push(this.facts(facts));
    for (const [title, ids] of jams ? [['Named for jams by', road.jams], ['Named for accidents by', road.crashes]] : [['Named for accidents by', road.crashes], ['Named for jams by', road.jams]]) {
      if (ids) page.push(el('h3.kv-head.kv-road-head', title), el('ul.kv-road-lists', ...ids.map((id) => el('li', link(LISTS[id][1], LISTS[id][0]), OLD.includes(id) && ' (old)'))));
    }
    return el('div.kv-page', ...page);
  }

  about(parts) {
    return el('details.kv-road-about', el('summary', 'Where this comes from'), this.facts(parts));
  }

  facts(list) {
    return el('dl.kv-road-facts', ...list.flatMap(([title, text]) => [el('dt', title), el('dd', text)]));
  }

  // ---------- one road ----------

  pick(road, move = true) {
    if (!road[this.kind]) this.kind = road.jams ? 'jams' : 'crashes';
    this.road = road;
    this.turn('.kv-back');
    if (this.map.node.classList.contains('kv-map--sheet')) this.map.setSheet('half');
    const points = this.layer.pointsOf(numberOf(road)); // none, if the file of the roads is older than this code
    if (move && points.length) this.view.fit(points, true, 0.12);
  }

  unpick() {
    const { id } = this.road;
    this.road = null;
    this.turn(`[data-road="${id}"]`)?.scrollIntoView({ block: 'center' });
  }

  // A tap on the map. The nearest thing counts: a station opens its page, a road is picked. Beside them the road is left.
  tapped(p) {
    if (!this.layer.near) return null;
    const at = this.view.toScreen(p.x, p.z), station = this.view.stationAt(at.x, at.y, 9);
    if (station) return station;
    const road = ROADS[this.layer.roadAt(p.x, p.z, p.reach)];
    if (road && road !== this.road) this.pick(road, false);
    else if (!road && p.station) return p.station;
    else if (!road && this.road) this.unpick();
    return null;
  }

  // ---------- the day ----------

  buildDay() {
    this.playIcon = icon('play', 20);
    this.playButton = button('button.kv-btn.kv-btn--icon', {}, () => this.play(!this.playing), this.playIcon);
    this.time = el('output.kv-day-time');
    this.bars = Array.from({ length: (END - START) / BAR }, () => el('span'));
    this.slider = el('input.kv-slider', { type: 'range', min: START, max: END, step: 5, 'aria-label': 'Time of day' });
    this.slider.addEventListener('input', () => this.jump(Number(this.slider.value)));
    const hours = [6, 9, 12, 15, 18, 21, 24].map((h) => el('span', { style: `left:${((h * 60 - START) / (END - START)) * 100}%` }, String(h)));
    this.chosen = TIMES.map(([name, minute]) => button('button.kv-chip', {}, () => this.jump(minute), name));
    this.day = el('div.kv-day', this.playButton, this.time,
      el('div.kv-day-strip', el('div.kv-day-bars', { 'aria-hidden': 'true' }, ...this.bars), this.slider, el('div.kv-day-hours', { 'aria-hidden': 'true' }, ...hours)),
      el('div.kv-when', { role: 'group', 'aria-label': 'Jump to' }, ...this.chosen));
    this.sum = el('p.kv-day-sum');
  }

  // The bars of the day: how long a drive takes on the road that is open, or on all of them on average.
  strip() {
    if (this.kind !== 'jams') return;
    const roads = this.road ? [this.road] : JAMS, weight = roads.reduce((sum, r) => sum + weightOf(r), 0) / roads.length;
    this.bars.forEach((bar, i) => {
      const slow = slowness(START + (i + 0.5) * BAR, weight);
      bar.style.height = `${Math.round(8 + Math.min(1, (slow - 1) / 1.6) * 92)}%`;
      bar.style.background = JAM[stepOf(slow)];
    });
  }

  play(on) {
    this.playing = on;
    this.wait = 0;
    this.showTime();
  }

  jump(minute) {
    this.minute = minute;
    this.play(false);
  }

  // Writes the time and what the roads are like then.
  showTime() {
    if (this.kind !== 'jams') return;
    const { minute } = this, text = clock(Math.round(minute / 5) * 5);
    this.layer.setMinute(minute);
    setText(this.time, text);
    setText(this.noteTime, text);
    this.slider.value = minute;
    setIcon(this.playIcon, this.playing ? 'pause' : 'play');
    const name = this.playing ? 'Stop the day' : 'Play the day';
    if (this.playButton.title !== name) {
      this.playButton.title = name;
      this.playButton.setAttribute('aria-label', name);
    }
    this.chosen.forEach((chip, i) => chip.setAttribute('aria-pressed', String(!this.playing && TIMES[i][1] === minute)));
    let jammed = 0;
    for (const row of this.rows) {
      const slow = slowness(minute, row.weight), step = stepOf(slow);
      jammed += step > 1;
      setText(row.value, times(slow));
      if (row.step === step) continue;
      row.step = step;
      row.line.style.setProperty('--road', JAM[step]);
    }
    const sum = `${partOf(minute)}: ${jammed ? `${jammed} of ${JAMS.length} roads ${jammed === 1 ? 'is' : 'are'} jammed` : 'no road is jammed'}`;
    if (!this.road) setText(this.sum, sum);
    this.slider.setAttribute('aria-valuetext', this.road ? `${text}, ${this.rows[0].value.textContent} as long` : `${text}, ${sum}`);
  }

  // ---------- every picture ----------

  update(dt) {
    if (!this.on || !this.layer.near || !this.playing || this.kind !== 'jams') return;
    this.minute += (dt / HOUR) * 60;
    if (this.minute >= END) this.minute = START;
    // The roads change their colours four times a second, on slow devices twice.
    if ((this.wait -= dt) > 0) return;
    this.wait = this.layer.slow ? 0.5 : 0.25;
    this.showTime();
  }
}
