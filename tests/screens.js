// The real screens (src/ui/ui.js) on a page that is only made up, in a browser with a button "back" that is made up as well.
// It has to come before everything from src/ui.

import fs from 'node:fs';
import { registerHooks } from 'node:module';
import zlib from 'node:zlib';
import { Path2D, createCanvas } from '@napi-rs/canvas';
import { Node } from './page.js';
import { Network } from '../src/transit/network.js';
import { Planner } from '../src/transit/planner.js';

// Styles, and helpers in the background, are not needed here. (Node 22.15 or newer. The older register() is going away.)
registerHooks({ load: (url, context, next) => (/\.css$|[?]worker/.test(url) ? { format: 'module', source: 'export default class {}', shortCircuit: true } : next(url, context)) });

let heard = {}; // what the page listens to
const tell = (type, e = {}) => heard[type]?.forEach((run) => run(e));

// One tab of a browser: first another site, then this page. The buttons "back" and "forward" go by what Chrome 159 was seen to do on
// 28 December 2026: where a page adds an entry although nobody has tapped on it since the last press of such a button, "back" passes over
// all entries of that page, until the next tap. What the page does itself with go() passes over nothing.
export class Tab {
  constructor() {
    this.entries = [null]; // those of this page, and after them maybe 'another page'
    this.at = 0;
    this.left = false; // they are back on the other site
    this.tapped = this.passed = false;
    this.made = 0; // entries added by the page
    this.loading = null; // the page is loaded anew ('') or with another address
    this.takes = 5; // milliseconds until it is where the page has sent it
    this.refuses = this.deaf = false; // a browser that allows no new entries, and one that goes nowhere
  }

  get state() { return this.entries[this.at]; }

  pushState(state, title, url) {
    this.write(url);
    this.entries.splice(++this.at, Infinity, structuredClone(state));
    this.made++;
    if (!this.tapped) this.passed = true;
  }

  replaceState(state, title, url) {
    this.write(url);
    this.entries[this.at] = structuredClone(state);
  }

  write(url) {
    if (this.refuses) throw new Error('SecurityError');
    if (url !== undefined) throw new Error('the address has to stay as it is');
  }

  go(n) { if (!this.deaf) setTimeout(() => this.move(this.at + n), this.takes); }

  move(to) {
    if (!(to in this.entries)) return;
    this.at = to;
    this.loading = null; // whoever goes back stops the loading, also when it is the page itself
    tell('popstate');
  }

  tap() {
    this.tapped = true;
    this.passed = false;
    tell('pointerup');
  }

  back() {
    this.tapped = false;
    if (this.passed || !this.at) this.left = true;
    else this.move(this.at - 1);
  }

  forward() {
    this.tapped = false;
    this.move(this.at + 1);
  }

  // They come back from the page after this one, and the browser has kept this one just as it was.
  kept() {
    this.tapped = false;
    this.loading = null;
    tell('pageshow', { persisted: true });
  }
}

Object.assign(Node.prototype, {
  offsetHeight: 0, prepend(...kids) { this.kids.unshift(...kids); }, focus() { document.activeElement = this; }, remove() {}, removeAttribute() {}, scrollIntoView() {}, select() {}, blur() {},
  getBoundingClientRect: () => ({ left: 0, top: 0, width: 390, height: 844 }),
});
Object.defineProperty(Node.prototype, 'children', { get() { return this.kids.filter((k) => k instanceof Node); } });
const make = (name) => Object.assign(new Node(), { style: { setProperty() {} } }, name === 'canvas' && { getContext: () => createCanvas(8, 8).getContext('2d') });
Object.assign(document, { createElement: make, body: make(), documentElement: make(), baseURI: 'http://localhost/', hasFocus: () => true, addEventListener() {}, removeEventListener() {} });
Object.assign(globalThis, {
  __TEXT__: false, __STAMP__: '', __PUSH__: '', __OFFLINE__: false, Path2D, window: globalThis, self: { location: { href: 'http://localhost/' } }, innerWidth: 390, innerHeight: 844,
  matchMedia: () => ({ matches: true }), ResizeObserver: class { observe() {} }, requestAnimationFrame: () => 0, fetch: () => new Promise(() => {}),
  addEventListener: (type, run) => (heard[type] ??= []).push(run), removeEventListener: (type, run) => (heard[type] = heard[type]?.filter((r) => r !== run)),
});
// It says yes for five seconds after a tap, also when "back" was pressed in between: nothing to go by.
Object.defineProperty(navigator, 'userActivation', { value: { isActive: true }, configurable: true });
for (const name of ['localStorage', 'sessionStorage']) Object.defineProperty(globalThis, name, { value: { getItem: () => null, setItem() {}, removeItem() {} }, configurable: true });

const { leaving } = await import('../src/core/device.js');
const { UI } = await import('../src/ui/ui.js');
const network = new Network(JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL('../public/data/transit.bin', import.meta.url))))), planner = new Planner(network);

// Loads the page in this tab, with a city that is ready. Once more in the same tab: they have loaded it anew.
export function load(tab = new Tab(), { ready = true, lite = false } = {}) {
  heard = {};
  leaving.now = false;
  tab.loading = null;
  document.activeElement = document.body;
  globalThis.location = { search: '?3d', reload: () => (tab.loading = ''), assign: (address) => (tab.loading = address) };
  Object.defineProperty(globalThis, 'history', { value: tab, configurable: true });
  globalThis.navigation = { entries: () => tab.entries.map((state) => ({ sameDocument: state !== 'another page' })), get currentEntry() { return { index: tab.at }; } };
  const input = { touch: true, free: true, pressed: new Set(), held: new Set(), stick: {}, hit: (k) => input.pressed.delete(k), lock() {}, unlock() {} };
  const went = [], guide = { start: (route) => (guide.route = route), from: () => ({ x: 5, z: 6 }) };
  const game = { input, network, planner, guide, went, time: 600, hints: [], running: !lite, ready: !lite, lite, player: { x: 5, z: 6, turn: 0 }, whereabouts: () => ({ x: 5, z: 6 }), go: async (place) => void went.push(place) };
  const ui = (game.ui = new UI(game));
  ui.start(new Promise(() => {}));
  clearInterval(ui.intro.timer);
  if (lite) ui.intro.flat({ why: 'too weak' });
  else if (ready) ui.intro.loaded();
  return { game, tab, ui };
}
