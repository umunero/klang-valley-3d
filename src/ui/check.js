// "Check this device": goes through the city by itself for about a minute, counts the pictures and says
// how smooth it is here. The result can be copied to show it to somebody. Nothing is sent anywhere.

import './check.css';
import { goFlat } from '../core/device.js';
import { arrivals, describe, judge, Pictures, seen, stoodStill, verdict } from '../core/evenness.js';
import { brainSpeed, nextLevel, settings, testChip } from '../core/settings.js';
import { misplaced } from '../core/settle.js';
import { troubles } from '../core/troubles.js';
import { el, setClass, setText, tap } from './dom.js';

const WATCH = 8; // seconds at every place
const FIRST = 1200; // ms before these, in which a late picture belongs to the arrival, see Pictures
const TOUCH = 12000; // ms without a finger after which a phone asks for one, see stayOn
const PLACES = [
  { name: 'KLCC park', at: { x: 197, z: 183, turn: -2.418, pitch: 0.16 }, look: 0.35 },
  { name: 'Bukit Bintang', at: { x: -60, z: 1270, turn: 0.4 }, walk: true, look: 0.12 },
  { name: 'Jalan Alor', at: { x: -240, z: 1283, turn: 2.47 }, walk: true, run: true, look: 0 },
  { name: 'Monorail', at: { x: 40, z: 1330 }, ride: true, look: 0.1 },
];
const TOUR = PLACES.length * (WATCH + 4) * 1000; // ms for all of them

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const percent = (v) => `${Math.round(v * 100)} %`;
const after = (ms) => `${(ms / 1000).toFixed(1)} s`;
// The test of the graphics chip from the first visit once more, now that the chip is awake, and for longer. On an iPhone the first one was far off.
const chipNow = () => {
  try {
    return testChip(300).toFixed(2);
  } catch {
    return '?';
  }
};
const button = (spec, run, ...kids) => tap(el(spec, { type: 'button' }, ...kids), run);

export class Check {
  constructor(ui) {
    this.ui = ui;
    this.game = ui.game;
    this.what = el('div.kv-check-what', 'Checking this device');
    this.left = el('div.kv-check-left');
    this.node = el('div.kv-check', { role: 'dialog', 'aria-label': 'Checking this device' },
      el('div.kv-panel.kv-check-bar', el('div.kv-check-words', this.what, this.left), button('button.kv-btn', () => this.stop(), 'Stop')));
    this.node.addEventListener('pointerup', () => {
      this.touched = performance.now();
      if (this.dims) this.stayOn();
    });
    this.body = el('div.kv-check-result');
    ui.register('check', { node: this.sheet = ui.sheet('This device', this.body) });
    this.sheet.classList.add('kv-side-screen');
    this.keys = (e) => {
      e.stopPropagation();
      if (e.code === 'Escape') this.stop();
    };
    this.gone = () => document.hidden && this.stop('The check stopped, because the page was not visible.');
  }

  stop(why = '') {
    this.stopped ??= why;
    this.ui.back.changed();
  }

  async start() {
    const { game, ui } = this;
    if (this.running || (!game.lite && !game.ready)) return;
    this.running = true;
    this.stopped = null;
    const before = { time: game.time, clock: game.network?.clock, at: performance.now(), place: game.lite ? null : game.whereabouts() };
    ui.close();
    ui.root.append(this.node);
    addEventListener('keydown', this.keys, true);
    document.addEventListener('visibilitychange', this.gone);
    this.touched = performance.now();
    this.stayOn();
    const parts = [];
    try {
      if (game.lite) parts.push(await this.map());
      else {
        ui.intro.leave();
        game.input.unlock?.();
        // Right after the start the last details are still made, and that disturbs the pictures.
        game.programs.hurry();
        for (let i = 0; i < 160 && game.completeAt === 0 && this.stopped === null; i++) {
          this.until = performance.now() + TOUR;
          this.tell('the last details');
          await wait(250);
        }
        this.until = performance.now() + TOUR;
        for (const place of PLACES) if (this.stopped === null) parts.push(await this.visit(place));
      }
    } catch (err) {
      console.error(err);
    }
    removeEventListener('keydown', this.keys, true);
    document.removeEventListener('visibilitychange', this.gone);
    game.tally = null;
    game.input.held.clear();
    if (!game.lite) {
      setText(this.left, 'Going back');
      game.time = before.time;
      game.network.clock = before.clock + (performance.now() - before.at) / 1000;
      await game.go(before.place);
    }
    this.node.remove();
    this.running = false;
    this.awake?.release();
    this.awake = null;
    if (this.stopped) ui.toast(this.stopped);
    if (this.stopped === null) await this.show(parts.filter(Boolean));
  }

  // Many phones go dark after half a minute without a finger. An iPhone lets the page prevent that only
  // after a touch, and without https no phone does. As long as it may go dark, tell() asks for a touch.
  async stayOn() {
    this.dims = matchMedia('(pointer: coarse)').matches;
    const lock = await navigator.wakeLock?.request?.('screen').catch(() => null);
    if (!lock) return;
    if (!this.running || this.awake) return void lock.release();
    this.awake = lock;
    this.dims = false;
  }

  tell(what) {
    setText(this.what, `Checking this device: ${what}`);
    const now = performance.now(), dark = this.dims && now - this.touched > TOUCH;
    setText(this.left, dark ? 'Touch the screen, so that it stays on' : `${Math.max(1, Math.ceil((this.until - now) / 1000))} seconds left`);
    setClass(this.left, 'kv-now', dark);
  }

  // Goes to a place, waits until everything is there and watches the pictures.
  async visit(place) {
    const { game } = this, { input, world, follow } = game;
    this.tell(place.name);
    game.time = 11 * 60; // the same light every time
    input.held.clear();
    const begun = performance.now();
    await game.go(place.at);
    const lit = performance.now(), pictures = new Pictures(lit); // from now on one sees the place
    game.tally = (now) => pictures.add(now);
    if (place.ride) await this.board();
    for (let i = 0; i < 60 && (world.waiting > 4 || game.busy) && this.stopped === null; i++) await wait(100);
    if (place.walk) input.held.add('up');
    if (place.run) input.held.add('run');
    const from = performance.now();
    let shown = null, look = '';
    await new Promise((done) => {
      const ask = setInterval(() => {
        this.tell(place.name);
        if (this.stopped !== null || performance.now() - from > (WATCH + 6) * 1000) done(clearInterval(ask));
      }, 250);
      game.tally = (now) => {
        const t = performance.now() - from;
        follow.yaw += place.look * Math.min(0.1, (now - pictures.last) / 1000);
        pictures.add(now, t > FIRST);
        if (t < FIRST + WATCH * 1000) return;
        shown = this.snap();
        look = `, sharpness ${game.scale.toFixed(2)}${game.chip.ms === null ? '' : `, chip ${game.chip.ms.toFixed(1)} ms`}`;
        const lost = misplaced(game.scene);
        if (lost) troubles.push(`${place.name}: ${lost} things are drawn in the wrong place`);
        game.tally = null;
        done(clearInterval(ask));
      };
    });
    game.tally = null;
    if (!pictures.counts) pictures.add(performance.now()); // it stands still to the end
    const { still, since } = pictures;
    return { name: place.name, shown, look, dark: lit - begun, still, met: game.programs.met(since, since + still), ...judge(pictures.gaps) };
  }

  // Into a monorail train that leaves Bukit Bintang.
  async board() {
    const { game } = this, { network, trains, travel } = game;
    const line = network.lines.find((l) => l.id === 'MR'), stop = line?.stops[0].find((q) => q.station.name === 'Bukit Bintang');
    if (!stop) return;
    network.clock += Math.max(0, network.waits(stop, 1)[0] ?? 0) + 4;
    for (let i = 0; i < 40; i++) {
      await wait(50);
      const train = trains.standing(stop.edge);
      if (!train) continue;
      const now = network.train(line, train.k, {}), q = trains.car(line, now, 1, {});
      travel.start(train, q.x, q.z);
      network.clock += Math.max(0, now.left - 1); // it leaves now
      return;
    }
  }

  // A small copy of the picture, and whether there is something to see in it. Only right after drawing.
  snap() {
    const { width, height } = this.game.renderer.domElement;
    const canvas = document.createElement('canvas');
    canvas.width = 260;
    canvas.height = 168;
    const g = canvas.getContext('2d', { willReadFrequently: true });
    const wide = Math.min(width, (height * canvas.width) / canvas.height), high = (wide * canvas.height) / canvas.width;
    g.drawImage(this.game.renderer.domElement, (width - wide) / 2, (height - high) / 2, wide, high, 0, 0, canvas.width, canvas.height);
    return { canvas, ...seen(g.getImageData(0, 0, canvas.width, canvas.height).data) };
  }

  // Without the city: moves the map about.
  async map() {
    const { ui } = this;
    this.until = performance.now() + (WATCH + 2) * 1000;
    ui.open('map');
    const { view } = ui.screens.get('map');
    for (let i = 0; i < 40 && !view.shown; i++) await wait(100);
    view.show(0, 1500, 0.1, false);
    await wait(1200);
    const gaps = [], from = performance.now();
    let last = 0;
    await new Promise((done) => {
      const step = (now) => {
        if (last) gaps.push(now - last);
        last = now;
        const t = (performance.now() - from) / 1000;
        this.tell('map');
        view.pan(Math.cos(t * 1.9) * 5, Math.sin(t * 1.4) * 4);
        if (t < WATCH && this.stopped === null) requestAnimationFrame(step);
        else done();
      };
      requestAnimationFrame(step);
    });
    ui.close();
    return { name: 'Map', ...judge(gaps) };
  }

  // ---------- the result ----------

  async show(parts) {
    const { game, ui } = this, all = verdict(parts), still = stoodStill(parts);
    const text = await this.report(parts, all);
    window.lastCheck = text;
    // Not with tap(): browsers let a page copy only after a full click.
    const copy = el('button.kv-btn.kv-btn--main', { type: 'button', onclick: () => this.copy(text, copy) }, 'Copy the result');
    const place = (p) => el('figure.kv-check-shot', p.shown?.canvas, el('span', p.name), el('span', `${Math.round(p.rate)} a second, ${percent(p.even)} even`));
    this.body.replaceChildren(
      el('p.kv-check-number', el('strong', all.text), `: ${Math.round(all.rate)} pictures a second, ${percent(all.even)} of them even.`),
      ...(parts.some((p) => p.shown && p.shown.word !== 'fine') ? [el('p.kv-check-number', 'But something is missing in the pictures. Another quality level in the settings may help.')] : []),
      ...(still ? [el('p.kv-check-number', `On arriving the picture stood still: ${still}.`)] : []),
      el('div.kv-check-shots', ...parts.map(place)),
      el('div.kv-check-buttons', copy, all.slow && !game.lite && button('button.kv-btn', () => goFlat(), 'Use the light version'), button('button.kv-btn', () => this.start(), 'Check again')),
      this.text = el('pre.kv-check-text', { tabindex: 0 }, text));
    ui.open('check');
  }

  async report(parts, all) {
    const { game } = this, nav = navigator, { found } = settings;
    const { browser, system } = describe(nav.userAgent, nav.maxTouchPoints);
    // Newer browsers for Android tell the model only when they are asked.
    const more = await nav.userAgentData?.getHighEntropyValues?.(['model', 'platformVersion']).catch(() => null);
    const line = (p) => `${p.name}: ${Math.round(p.rate)} a second, ${percent(p.even)} even, longest wait ${Math.round(p.longest)} ms${p.look ?? ''}${p.shown ? `, picture ${p.shown.word} (${Math.round(p.shown.mean)}/${Math.round(p.shown.spread)}/${Math.round(p.shown.black * 100)})` : ''}`;
    const arrived = arrivals(parts), next = nextLevel(), now = new Date(), here = new Date(now - now.getTimezoneOffset() * 60000);
    return [
      `Klang Valley 3D, ${here.toISOString().slice(0, 16).replace('T', ' ')}`,
      `${all.text}: ${Math.round(all.rate)} pictures a second, ${percent(all.even)} even`,
      ...parts.map(line),
      ...(arrived ? [`On arriving: ${arrived}`] : []),
      game.lite ? `Light version. ${this.ui.intro.reason ?? ''}` : `Level ${game.level}${game.like === game.level ? '' : ` (now like ${game.like})`}, sharpness ${game.scale?.toFixed(2)}, screen of ${(1000 / game.pace.period).toFixed(0)} Hz${game.pace.period > 25 ? ' (does the device save power?)' : ''}, ${game.pace.every === 1 ? 'a picture for every refresh' : `a picture for every ${game.pace.every} refreshes`}, ${game.pace.work} of 3 steps of less${next === game.level ? '' : `, next visit: ${next}`}`,
      `Ready after ${after(this.ui.intro.readyAt ?? 0)}${game.completeAt === 0 ? ', details still missing' : game.completeAt ? `, all details after ${after(game.completeAt)}` : ''}`,
      ...(game.steps ? [`Steps of the start: ${game.steps.map(([name, ms]) => `${name} ${after(ms)}`).join(', ')}`] : []),
      `${browser}, ${more?.model ? `${more.model}, ` : ''}${system}${more?.platformVersion ? ` (${more.platformVersion})` : ''}`,
      `Screen ${innerWidth} × ${innerHeight} at ${+devicePixelRatio.toFixed(2)}, ${nav.deviceMemory ? `${nav.deviceMemory} GB or more, ` : ''}${nav.hardwareConcurrency ?? '?'} cores`,
      `Graphics ${found?.name ?? 'unknown'}, speed ${found?.chip ?? '?'}${game.lite ? '' : `, now ${chipNow()}`}`,
      `Processor speed ${(await brainSpeed()).toFixed(2)}`,
      ...(game.spoilt?.length ? [`Left out, because this device draws it wrong: ${game.spoilt.join(', ')}`] : []),
      troubles.length ? `Errors:\n${troubles.join('\n')}` : 'No errors',
    ].join('\n');
  }

  // The old way first, with a selection: inside another page the new one may be forbidden.
  async copy(text, node) {
    const marked = getSelection(), plain = (e) => {
      e.clipboardData.setData('text/plain', text); // without colours
      e.preventDefault();
    };
    marked.selectAllChildren(this.text);
    document.addEventListener('copy', plain);
    let done = document.execCommand?.('copy');
    document.removeEventListener('copy', plain);
    done ||= await navigator.clipboard?.writeText?.(text).then(() => true, () => false);
    if (done) marked.removeAllRanges(); // otherwise it stays marked, and the device itself can copy it
    setText(node, done ? 'Copied' : 'Hold the text below to copy it');
    setTimeout(() => setText(node, 'Copy the result'), 4000);
  }
}
