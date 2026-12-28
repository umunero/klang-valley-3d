// The lesson: choose where you are and where you want to go, and learn the trip step by step with
// the real line, platform and fare. Every step has something to try out. Works without 3D as well.

import './map.css';
import './learn.css';
import { save, settings } from '../core/settings.js';
import { FARES_FROM, WORDS, lesson, ringgit } from '../transit/lesson.js';
import { sameWay } from '../transit/planner.js';
import { canPoint } from './camera.js';
import { badge, el, setText, show, tap } from './dom.js';
import { Ends } from './finder.js';
import { icon } from './icons.js';
import { reportLink } from './notices.js';
import { number, practice } from './practice.js';

const EXAMPLES = [['KL Sentral', 'KLCC', 'One train, a good first trip'], ['KLCC', 'Bukit Bintang', 'Change to another line'], ['KL Sentral', 'KLIA T1', 'To the airport with KLIA Transit']];
const ICONS = { walk: 'walk', ticket: 'ticket', in: 'gate', out: 'gate', platform: 'learn', ride: 'train', change: 'change' };
const PAY = [['token', 'Token', 'for one trip'], ['card', 'Touch \'n Go card', 'cheaper']];
const EXTRA_GATE = 300, EXTRA_CHANGE = 120; // seconds that paying again and changing count for, to find the easiest way

const button = (spec, props, run, ...kids) => tap(el(spec, { type: 'button', ...props }, ...kids), run);
const many = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const mins = (s) => Math.max(1, Math.round(s / 60));

export class LearnScreen {
  constructor(ui) {
    this.full = true; // nothing of the city can be seen behind it
    this.ui = ui;
    this.game = ui.game;
    this.finder = ui.finder;
    this.pay = settings.pay === 'card' ? 'card' : 'token';
    this.ways = []; // { route, parts, steps, price, tag }
    this.way = null;
    this.at = 0;
    this.stop = null;
    this.build();
    ui.notices.told.add(() => this.way && this.tellNews());
  }

  build() {
    this.ends = new Ends(this.finder, 'kv-learn', { mine: true, changed: () => this.plan() });
    const close = button('button.kv-btn.kv-btn--icon.kv-btn--quiet', { 'aria-label': 'Close (Esc)', title: 'Close (Esc)' }, () => this.ui.close(), icon('close', 20));
    this.overview = button('button.kv-btn.kv-btn--quiet.kv-learn-all', {}, () => this.look('plan'), icon('back', 18), 'All steps');
    this.trip = el('h2.kv-learn-trip', 'Learn a trip by train');
    this.wayList = el('div.kv-learn-ways', { role: 'group', 'aria-label': 'Ways to go' });
    this.keep = this.ui.trips.keeper(() => this.way && { from: this.ends.from, to: this.ends.to, route: this.way.route });
    this.ui.trips.told.add(() => (this.way ? this.keep.update() : this.blank()));
    this.notes = el('div.kv-learn-notes');
    this.pays = PAY.map(([id, name, note]) => button('button.kv-chip.kv-learn-pay', { 'aria-pressed': String(id === this.pay) }, () => this.payWith(id), el('b', name), el('span', note)));
    this.payRow = el('div.kv-learn-payrow', el('span.kv-head', 'Pay with'), ...this.pays);
    this.list = el('ol.kv-learn-list');
    this.begin = button('button.kv-btn.kv-btn--main.kv-learn-begin', {}, () => {
      this.go(0);
      this.look('step');
    }, 'Start the lesson');
    this.side = el('section.kv-learn-side', { 'aria-label': 'Trip and steps' }, this.ends.node, this.wayList, this.keep.node, this.notes, this.payRow, this.list, this.begin);

    this.count = el('div.kv-learn-count');
    this.dots = el('div.kv-learn-dots', { 'aria-hidden': 'true' });
    this.stage = el('div.kv-learn-stage');
    this.said = el('p.kv-learn-said', { role: 'status' });
    this.title = el('h3.kv-learn-title', { tabIndex: -1 });
    this.words = el('div.kv-learn-words');
    this.back = button('button.kv-btn', {}, () => this.go(this.at - 1), icon('back', 18), 'Back');
    this.next = button('button.kv-btn', {}, () => this.go(this.at + 1), 'Next', icon('next', 18));
    this.box = el('div.kv-learn-stagebox', this.stage, this.said);
    this.text = el('div.kv-learn-text', this.count, this.title, this.words);
    this.inner = el('div.kv-learn-in', this.box, this.text);
    this.scroll = el('div.kv-learn-scroll', this.inner);
    this.card = el('section.kv-learn-card', { 'aria-label': 'Step' }, this.dots, this.scroll, el('div.kv-learn-foot', this.back, this.next));
    this.card.addEventListener('keydown', (e) => this.key(e));

    this.node = el('div.kv-screen.kv-learn.kv-paper', { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Learn a trip by train' },
      el('header.kv-learn-head', this.overview, this.trip, close), el('div.kv-learn-main', this.side, this.card));
  }

  // from, to: values of the finder's fields. route: a way that was chosen on the map. focus: the field
  // to type in at once, 'from' or 'to'.
  open({ from, to, route, focus } = {}) {
    this.finder.prepare();
    this.ui.notices.load();
    if (from !== undefined || to !== undefined) {
      this.ends.set(from ?? null, to ?? null);
      this.plan(route);
    } else if (!this.way) this.blank();
    else this.go(this.at);
    if (!focus) return;
    this.look('plan');
    this.ends[`${focus}Box`].input.focus({ preventScroll: true });
  }

  update() {
    // The lines or the city arrived while this screen was open.
    if (!this.finder.network && this.finder.prepare() && this.ends.from && this.ends.to) this.plan();
    if (this.asleep && this.at === this.way?.steps.length && this.ui.intro.ready) this.end();
  }

  close() {
    this.ui.intro.trip(this.ends.from, this.ends.to);
    this.stop?.();
    this.stop = null;
    for (const box of [this.ends.fromBox, this.ends.toBox]) box.close();
  }

  key(e) {
    if (e.target.closest('input') || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'ArrowRight' && !this.next.disabled) this.go(this.at + 1);
    else if (e.code === 'ArrowLeft' && !this.back.disabled) this.go(this.at - 1);
    else return;
    e.preventDefault();
  }

  // Phones show either the trip or one step; wide screens show both beside each other.
  look(which) {
    this.node.classList.toggle('kv-learn--step', which === 'step');
    (which === 'step' ? this.scroll : this.side).scrollTop = 0;
  }

  // ---------- the trip ----------

  blank(text) {
    this.way = null;
    this.ways = [];
    this.keep.update();
    this.look('plan');
    this.node.classList.add('kv-learn--blank');
    setText(this.trip, 'Learn a trip by train');
    const examples = EXAMPLES.map(([a, b, note]) => button('button.kv-row.kv-learn-example', {}, () => this.example(a, b), icon('train', 20), el('span.kv-learn-example-words', `${a} to ${b}`, el('span', note))));
    this.notes.replaceChildren(el('p.kv-learn-hint', text ?? 'Choose where you start and where you want to go. Then you go through the trip step by step: pay, pass the gate, find the platform, get off at the right stop.'),
      ...(this.ui.trips.list.length ? [el('h3.kv-head', 'Your saved trips'), ...this.ui.trips.rows()] : []),
      ...(text ? [] : [el('h3.kv-head', 'Or try one of these'), el('div', ...examples)]));
  }

  example(a, b) {
    if (!this.finder.prepare()) return this.ui.toast('The station names are still loading');
    const find = (name) => this.finder.value(this.finder.search.find(name, null, 1)[0]);
    this.ends.set(find(a), find(b));
    return this.plan();
  }

  // All ways, the easiest first: few gates to pay at and few changes count for more than a minute or two.
  waysOf(from, to) {
    const { finder } = this, ease = (w) => w.route.total + EXTRA_GATE * Math.max(0, w.parts.length - 1) + EXTRA_CHANGE * w.route.changes;
    return finder.plan(from, to, { typical: true, trains: true }).map((route) => ({ route, ...lesson(finder.network, route, this.pay) })).sort((a, b) => ease(a) - ease(b));
  }

  plan(chosen) {
    const { from, to } = this.ends;
    if (!from || !to) return this.blank();
    if (!this.finder.prepare()) return this.blank('The train lines are still loading. Try again in a moment.');
    const ways = this.waysOf(from, to);
    if (!ways.length) return this.blank('Start and destination are the same place.');
    this.ways = ways;
    this.tags();
    this.node.classList.remove('kv-learn--blank');
    const lines = (r) => r.legs.filter((g) => g.kind === 'ride').map((g) => g.line).join();
    this.choose((chosen && this.ways.find((w) => lines(w.route) === lines(chosen))) || this.ways[0]);
    this.look('plan');
    return undefined;
  }

  // Easiest, fastest, cheapest: said only where it is true and there is a choice.
  tags() {
    const { ways } = this;
    for (const w of ways) w.tag = '';
    if (ways.length < 2) return;
    const least = (value) => {
      const best = Math.min(...ways.map(value));
      const those = ways.filter((w) => value(w) === best);
      return those.length === 1 ? those[0] : null;
    };
    const mark = (w, tag) => w && !w.tag && (w.tag = tag);
    ways[0].tag = 'Easiest';
    mark(least((w) => mins(w.route.total)), 'Fastest');
    mark(least((w) => w.price?.[this.pay === 'card' ? 'card' : 'cash'] ?? 999), 'Cheapest');
  }

  choose(way) {
    this.way = way;
    // KLIA Transit has its own fares, the same for cards and tickets.
    show(this.payRow, way.parts.some((p) => p.system !== 'klia'));
    this.go(0);
    this.showWays();
    this.tellNews();
    this.writeList();
    const { start, end } = way.route;
    setText(this.trip, `${start.name} to ${end.name}`);
    this.keep.update();
  }

  // Notices about the real trains of this way, and plain words when trains do not help much.
  tellNews() {
    const { notices } = this.ui, { route } = this.way;
    this.notes.replaceChildren(...notices.nodes(notices.along(route)), ...this.finder.notes(route).map((n) => el('p.kv-note', n)));
  }

  // The lines of a way in order. Where two lines will do, both.
  linesOf(route) {
    return route.legs.filter((g) => g.kind === 'ride').flatMap((g) => g.any ?? [g]).map((g) => this.finder.lines[g.line]);
  }

  cost(way) {
    return way.price ? ringgit(way.price[this.pay === 'card' ? 'card' : 'cash']) : 'fare not known';
  }

  showWays() {
    this.wayList.replaceChildren(...this.ways.map((w) => {
      const bar = this.linesOf(w.route).map((l) => badge(l));
      return button('button.kv-learn-way', { 'aria-pressed': String(w === this.way) }, () => this.choose(w),
        el('span.kv-learn-way-time', el('b', String(mins(w.route.total))), ' min'),
        el('span.kv-learn-way-mid', el('span.kv-badges', ...bar), el('span', w.route.changes ? many(w.route.changes, 'change') : 'no change')),
        el('span.kv-learn-way-cost', el('b', this.cost(w)), w.tag && el('span', w.tag)));
    }));
  }

  payWith(id) {
    this.pay = id;
    save({ pay: id });
    this.pays.forEach((chip, i) => chip.setAttribute('aria-pressed', String(PAY[i][0] === id)));
    if (!this.way) return;
    for (const w of this.ways) Object.assign(w, lesson(this.finder.network, w.route, id));
    this.tags();
    this.showWays();
    this.writeList();
    this.go(Math.min(this.at, this.way.steps.length - 1));
  }

  // ---------- the steps ----------

  colorOf(step) {
    return step.line === undefined ? '' : `--line-color:${this.finder.lines[step.line].color}`;
  }

  writeList() {
    const { steps } = this.way;
    this.rows = steps.map((s, i) => button(`button.kv-learn-item.kv-learn-item--${s.kind}`, { style: this.colorOf(s) }, () => {
      this.go(i);
      this.look('step');
    }, el('span.kv-learn-mark', icon(ICONS[s.kind], 18)), el('span.kv-learn-item-text', s.title), s.seconds >= 30 && el('span.kv-learn-item-min', `${mins(s.seconds)} min`)));
    this.list.replaceChildren(...this.rows.map((r) => el('li', r)));
    this.dots.replaceChildren(...steps.map(() => el('i')), el('i'));
    this.mark();
  }

  mark() {
    this.rows?.forEach((r, i) => (i === this.at ? r.setAttribute('aria-current', 'step') : r.removeAttribute('aria-current')));
    [...this.dots.children].forEach((d, i) => d.classList.toggle('kv-on', i <= this.at));
  }

  // Shows one step. The page after the last step sums up.
  go(i) {
    if (!this.way) return;
    const { steps } = this.way;
    this.stop?.();
    this.stop = null;
    this.at = Math.max(0, Math.min(i, steps.length));
    this.back.disabled = this.at === 0;
    show(this.next, this.at < steps.length);
    setText(this.count, this.at < steps.length ? `Step ${this.at + 1} of ${steps.length}` : 'Done');
    this.mark();
    setText(this.said, '');
    this.said.classList.remove('kv-good');
    if (this.at === steps.length) this.end();
    else this.step(steps[this.at]);
    for (const part of [this.scroll, this.box, this.text]) part.scrollTop = 0;
    if (this.side.offsetParent && this.card.offsetParent) this.rows?.[this.at]?.scrollIntoView({ block: 'nearest' });
  }

  step(step) {
    this.asleep = false;
    this.inner.classList.remove('kv-learn-in--wide');
    this.ready(true);
    setText(this.title, step.title);
    this.words.replaceChildren(...step.text.map((t) => el('p', t)), ...(step.tip ? [el('p.kv-learn-tip', el('b', 'Tip '), step.tip)] : []));
    // Who stands in the street now can be led to the first station.
    if (this.at === 0 && step.station !== undefined && canPoint()) {
      const { name } = this.finder.network.stations[step.station];
      this.words.append(button('button.kv-btn', {}, () => this.ui.open('camera', { ids: [step.station], name, back: 'learn' }), icon('camera', 20), 'Lead me there with the camera'));
    }
    const doing = practice(step, {
      network: this.finder.network, finder: this.finder, pay: this.pay,
      say: (text) => this.tell(text, false), done: (text) => this.tell(text, true),
      play: (name) => this.game.sound?.play?.(name),
    });
    this.stop = doing?.stop ?? null;
    this.stage.replaceChildren(...(doing ? [doing.node] : []));
    show(this.box, !!doing);
  }

  // What the thing to try out answers. good: this step is understood.
  tell(text, good) {
    setText(this.said, text);
    this.said.classList.toggle('kv-good', good);
    this.ready(good);
  }

  // The button to go on is yellow as soon as there is nothing left to do here. It always works.
  ready(yes) {
    this.next.classList.toggle('kv-btn--main', yes);
  }

  // Everything done: what it costs, the words to remember, and the same trip in the 3D city.
  end() {
    const { route } = this.way;
    setText(this.title, `You know the way to ${route.end.name}`);
    show(this.box, true);
    this.inner.classList.add('kv-learn-in--wide');
    const lines = this.linesOf(route).map((l) => number(l));
    this.stage.replaceChildren(el('div.kv-pr.kv-learn-sum',
      el('span.kv-sign-top', ...lines),
      el('span', el('b', String(mins(route.total))), ' min'),
      el('span', el('b', this.cost(this.way)), this.pay === 'card' ? ' by card' : ' in cash')));
    const three = this.ui.intro.ready && !!this.game.guide;
    this.asleep = !three && !this.game.lite; // look again when the city is there
    this.words.replaceChildren(
      el('div.kv-trip-actions',
        three && button('button.kv-btn.kv-btn--main', {}, () => this.walk(), 'Practise it in 3D'),
        this.asleep && el('p.kv-learn-hint', 'The 3D city is still loading. When it is ready, you can practise this trip there.'),
        button('button.kv-btn', {}, () => this.ui.open('map', { from: this.ends.from, to: this.ends.to, route }), 'See it on the map'),
        button('button.kv-btn.kv-btn--quiet', {}, () => {
          this.ends.set(null, null);
          this.blank();
        }, 'Another trip')),
      el('h4.kv-head', 'Words on the signs'),
      el('dl.kv-learn-dl', ...WORDS.map(([malay, english]) => el('div', el('dt', malay), el('dd', english)))),
      el('h4.kv-head', 'Good to know'),
      el('ul.kv-learn-know',
        el('li', 'Trains run every day from about 6 am to midnight. Busy times are 7 to 9 am and 5 to 7 pm on weekdays.'),
        el('li', 'You ride a lot? Rapid KL sells passes: My50 for Malaysians (30 days) and Rapid Kembara for visitors (1 or 3 days).'),
        el('li', 'Half fare for children, students, older people and people with a disability: ask at the Customer Service Counter.')),
      el('p.kv-credit', `Fares from the official tables as at ${FARES_FROM}. This is not an app of Rapid KL. Check before you travel: `,
        el('a', { href: 'https://myrapid.com.my', target: '_blank', rel: 'noopener' }, 'myrapid.com.my'), '. ', reportLink()));
  }

  // The same trip on foot and by train in the 3D city, led from the start to the end.
  async walk() {
    const { game, ui, ends, finder } = this;
    const { route } = this.way;
    const { start } = route;
    ui.close();
    ui.intro.leave();
    // At the entrance the player looks at the door.
    const enter = route.legs.find((g) => g.kind === 'walk');
    if (ends.from.kind === 'station') await game.go({ station: enter?.to?.station ?? ends.from.ids[0], exit: enter?.from?.exit, inward: true });
    else if (ends.from.kind !== 'here') await game.go({ x: start.x, z: start.z, name: start.name });
    // The way that was learned, with the trains that really run now.
    game.guide.start(sameWay(route, finder.plan(ends.from, ends.to, { trains: true, max: 9 })), { whole: true });
    ui.coach.start(this.pay);
  }
}
