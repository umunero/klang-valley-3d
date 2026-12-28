// Goes along on a practice trip through the 3D city: says at every point what you do in real life,
// and lets you try the ticket machine and the gate where they stand.

import { inside, lesson, passOf, stepAt } from '../transit/lesson.js';
import { el, setClass, setText, show, tap } from './dom.js';
import { icon, setIcon } from './icons.js';
import { practice } from './practice.js';

const ICONS = { walk: 'walk', ticket: 'ticket', in: 'gate', out: 'gate', platform: 'learn', ride: 'train', change: 'change' };
const TRY = { in: 'Try the gate', out: 'Try the gate' };
const PAY = { token: 'Buy the token', ticket: 'Buy the ticket', card: 'Check the card' }; // what it is, says passOf()
const GATES = { in: ['ticket', 'in'], out: ['out'], change: ['out', 'ticket', 'in'], shop: ['ticket'] };
const ENDING = 14; // seconds the last words stay

export class Coach {
  constructor(ui) {
    this.ui = ui;
    this.game = ui.game;
    this.on = false;
    this.pay = 'token';
    this.did = new Set(); // steps that were tried out
    this.queue = [];
    this.picture = icon('learn', 20);
    this.title = el('div.kv-coach-title');
    this.text = el('div.kv-coach-text');
    this.button = tap(el('button.kv-btn.kv-coach-try', { type: 'button', hidden: true }), () => this.press());
    this.node = el('div.kv-panel.kv-coach', { hidden: true, role: 'status' }, this.picture, el('div.kv-coach-words', this.title, this.text), this.button);
    this.stage = el('div.kv-learn-stage');
    this.said = el('p.kv-learn-said', { role: 'status' });
    this.close = tap(el('button.kv-btn', { type: 'button' }), () => (this.queue.length ? this.fill() : ui.close()));
    const sheet = ui.sheet('Try it', el('div.kv-coach-sheet', this.stage, this.said, this.close));
    sheet.classList.add('kv-try');
    sheet.firstChild.classList.add('kv-paper');
    this.heading = sheet.querySelector('.kv-sheet-title');
    ui.register('try', { node: sheet, open: () => this.fill(), close: () => this.closed() });
    ui.game.gates = (way, station) => this.pass(way, station);
    ui.game.unpaid = () => (this.on ? this.owes : null); // true: the guide waits at the ticket machine, false: it leads past it, null: not known
  }

  start(pay) {
    this.on = true;
    this.pay = pay;
    this.did.clear();
    this.route = this.step = null;
    this.owes = null;
    this.left = 0;
    this.wait = 0;
  }

  end() {
    this.on = false;
    this.route = this.step = null;
    show(this.node, false);
  }

  update(dt) {
    if (!this.on) return;
    const { guide, network, input } = this.game;
    if (input.hit('try') && !this.button.hidden) return void this.press();
    if (this.left > 0) {
      this.left -= dt;
      if (this.left <= 0) this.end();
      return;
    }
    if (guide?.done) return this.finish();
    if (!guide?.route) return void (this.game.busy || this.end());
    if ((this.wait -= dt) > 0) return;
    this.wait = 0.25;
    this.plan();
    // In the first moments after a train the guide is still at the ride, and where they are is not right yet: what the lesson says stays.
    if (this.step && guide.route.legs[guide.index]?.kind === 'ride' && !guide.where().ride) return void (this.wait = 0);
    this.owes = this.between().some((s) => s.kind === 'ticket' && passOf(s.system, this.pay) !== 'card' && !this.did.has(keyOf(s)));
    const at = guide.where();
    // On the stairs of a station the game knows no station: nothing new there.
    if (this.step && at.street && !guide.low()) return;
    const step = this.steps[stepAt(network, this.steps, guide.route, guide.index, at, (s) => this.did.has(keyOf(s)))];
    show(this.node, true);
    if (step === this.step) return;
    this.step = step;
    this.write();
  }

  // The guide may have found a new way.
  plan() {
    const { guide, network } = this.game;
    if (guide.route === this.route) return;
    this.route = guide.route;
    this.steps = lesson(network, guide.route, this.pay).steps;
    this.step = null;
  }

  // The steps between the last train and the next one.
  between() {
    const { legs } = this.route, { index } = this.game.guide, next = legs.findIndex((g, i) => i >= index && g.kind === 'ride');
    const to = next < 0 ? this.steps.length : this.steps.findIndex((s) => s.kind === 'ride' && s.leg === next);
    return this.steps.slice(this.steps.findLastIndex((s, i) => i < to && s.kind === 'ride') + 1, to);
  }

  write() {
    const { step } = this;
    setIcon(this.picture, ICONS[step.kind]);
    setText(this.title, step.title);
    setText(this.text, step.text[0]);
    this.label(step.kind === 'ticket' ? PAY[passOf(step.system, this.pay)] : TRY[step.kind]);
  }

  label(words) {
    show(this.button, !!words);
    setClass(this.node, 'kv-coach--do', !!words); // something to do here: a phone shows it also when it shows little
    if (words) this.button.replaceChildren(words, ...(this.ui.touch?.on ? [] : [el('kbd.kv-key', 'T')]));
  }

  // The trip is done.
  finish() {
    this.left = ENDING;
    setIcon(this.picture, 'check');
    setText(this.title, 'You made the trip');
    setText(this.text, 'Now you can do it for real.');
    this.label('Another trip');
    show(this.node, true);
  }

  press() {
    if (this.left > 0) {
      this.end();
      return this.ui.open('learn', {});
    }
    this.queue = [this.step];
    return this.ui.open('try');
  }

  // Below the ground what you do at the machine and at the gates comes up as pictures: in a hall one can walk through where these stand,
  // elsewhere on the way down and up. way: shop, in, out or change. station: whose machine or gates, if that is known: on the way through one
  // station to the train of another nothing is to do there. Null when there is nothing to show, else it resolves when done.
  pass(way, station) {
    const { guide, network: { stations } } = this.game;
    if (!this.on || this.left > 0 || !guide?.route || guide.done || this.passing) return null;
    this.plan();
    const here = (s) => station === undefined || inside(stations[s.from ?? s.station], stations[station]);
    const todo = this.between().filter((s) => GATES[way].includes(s.kind) && here(s) && !this.did.has(keyOf(s)));
    return todo.length ? this.present(todo) : null;
  }

  async present(todo) {
    this.queue = [...todo];
    this.passing = todo.length;
    await new Promise((done) => {
      this.passed = done;
      this.ui.open('try');
    });
    for (const step of todo) this.did.add(keyOf(step));
  }

  closed() {
    this.stopIt?.();
    this.stopIt = null;
    this.queue = [];
    this.passing = 0;
    const { passed } = this;
    this.passed = null;
    passed?.();
  }

  // Shows the next thing to try.
  fill() {
    this.stopIt?.();
    const step = this.queue.shift();
    if (!step) return;
    setText(this.heading, step.title);
    setText(this.close, this.passing ? 'Skip' : 'Back to the station');
    const tell = (text, good) => {
      setText(this.said, text);
      this.said.classList.toggle('kv-good', good);
      this.close.classList.toggle('kv-btn--main', good);
      if (good && this.passing) setText(this.close, 'Go on');
    };
    tell('', false);
    const doing = practice(step, {
      network: this.game.network, finder: this.ui.finder, pay: this.pay,
      say: (text) => tell(text, false),
      done: (text) => {
        this.did.add(keyOf(step));
        this.wait = 0;
        tell(text, true);
      },
      play: (name) => this.game.sound?.play?.(name),
    });
    this.stopIt = doing?.stop;
    this.stage.replaceChildren(...(doing ? [doing.node] : []));
    this.stage.scrollTop = 0;
  }
}

// The same step again after the guide has found a new way.
const keyOf = (step) => `${step.kind} ${step.from ?? step.station ?? step.title}`;
