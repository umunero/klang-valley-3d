// Everything on the screen. This class puts the parts together and looks after whatever covers the
// view: the start screen, lists to choose from, and screens such as the map.

import '@fontsource-variable/signika/index.css';
import './ui.css';
import { save, settings } from '../core/settings.js';
import { Back } from './back.js';
import { CameraScreen } from './camera.js';
import { Coach } from './coach.js';
import { el, key, setClass, tap } from './dom.js';
import { Finder } from './finder.js';
import { Departures, Guidance, Hints, Place, Speed, Strip } from './hud.js';
import { icon, setIcon } from './icons.js';
import { LearnScreen } from './learn.js';
import { Check } from './check.js';
import { MapScreen } from './map.js';
import { Minimap } from './minimap.js';
import { Notices } from './notices.js';
import { helpScreen, settingsScreen } from './panels.js';
import { Push } from './push.js';
import { Start } from './start.js';
import { Trips } from './trips.js';
import { Touch } from './touch.js';

const PASS = ['KeyM', 'KeyH', 'KeyL', 'Escape'];

export class UI {
  constructor(game) {
    this.game = game;
    this.screens = new Map(); // name -> { node, open, close, update }
    this.current = null; // name of the screen that is open
    this.chooser = null; // the list that is open
    this.touch = null;
    this.finder = new Finder(game);
    this.notices = new Notices(this);
    this.trips = new Trips(this);
    this.push = new Push(this);
    this.back = new Back(this);
    this.intro = new Start(this);
    this.build();
    this.register('map', new MapScreen(this));
    this.register('learn', new LearnScreen(this));
    this.register('camera', new CameraScreen(this));
    this.register('settings', settingsScreen(this));
    this.register('help', helpScreen(this));
    this.register('warning', { node: this.trips.node });
    this.check = new Check(this);

    addEventListener('keydown', (e) => this.onKey(e), true);
    this.root.addEventListener('keydown', (e) => this.holdBack(e));
    // A laptop with a touch screen or a pen gets the phone controls at the first touch.
    addEventListener('pointerdown', (e) => (e.pointerType === 'touch' || e.pointerType === 'pen') && this.useTouch(), true);
    document.addEventListener('fullscreenchange', () => setIcon(this.fullIcon, document.fullscreenElement ? 'unfull' : 'full'));
    if (game.input.touch) this.useTouch();
    game.input.refused = () => this.toast('Hold the mouse button to look around', 'This page is not allowed to catch the mouse');
  }

  build() {
    this.place = new Place(this);
    this.hints = new Hints(this);
    this.guidance = new Guidance(this);
    this.departures = new Departures(this);
    this.strip = new Strip(this);
    this.speed = new Speed(this);
    this.minimap = new Minimap(this);
    this.coach = new Coach(this);
    this.leading = el('div.kv-leading', this.guidance.node, this.coach.node);
    this.toasts = el('div.kv-toasts', { role: 'status', 'aria-live': 'polite' });
    this.hud = el('div.kv-hud',
      el('div.kv-left', this.place.node, this.minimap.node),
      el('div.kv-right', this.tools(), this.departures.node, this.strip.node, this.speed.node),
      this.hints.node);
    this.top = el('div.kv-top', this.leading, this.toasts, this.place.big);
    this.screenLayer = el('div.kv-screens');
    this.root = el('div.kv', this.hud, this.top, this.screenLayer);
    document.body.append(this.root);
    // An iPhone zooms the whole page when two fingers are spread, whatever the page says. In the city
    // nobody would get out of that again. Should the page be zoomed all the same, the way back is open.
    if ('ontouchend' in document) {
      document.addEventListener('gesturestart', (e) => {
        if (!(globalThis.visualViewport?.scale > 1.01)) e.preventDefault();
      }, { passive: false });
    }
    // On an upright phone the small map and the trains make room below the guidance.
    new ResizeObserver(() => {
      const high = this.leading.offsetHeight;
      this.root.style.setProperty('--guide-space', high ? `${high + 8}px` : '0px');
    }).observe(this.leading);
  }

  // The small buttons at the top right.
  tools() {
    const make = (name, label, run, words) => {
      const picture = icon(name, 20);
      const node = tap(el(`button.kv-tool.kv-tool--${name}`, { type: 'button', title: label, 'aria-label': label }, picture, words && el('span.kv-tool-words', words)), run);
      return { node, picture };
    };
    const guide = make('learn', 'Back to the guide (G)', () => this.intro.comeBack(), 'Guide');
    const map = make('map', 'Map (M)', () => this.toggle('map'));
    const sound = make('sound', 'Sound', () => this.setSound(!settings.sound));
    const gear = make('settings', 'Settings', () => this.toggle('settings'));
    const full = make('full', 'Full screen', () => this.fullScreen());
    full.node.hidden = !document.fullscreenEnabled;
    this.soundButton = sound;
    this.fullIcon = full.picture;
    this.showSound();
    return el('div.kv-panel.kv-tools', { role: 'toolbar', 'aria-label': 'Guide, map, sound, settings' }, guide.node, map.node, sound.node, gear.node, full.node);
  }

  useTouch() {
    if (this.touch) return;
    this.touch = new Touch(this);
    this.root.classList.add('kv--touch');
    this.hud.prepend(this.touch.node);
    this.touch.extra.append(this.hints.node);
  }

  setSound(on) {
    save({ sound: on });
    this.game.sound?.unlock?.();
    this.game.sound?.set?.({ on });
    this.showSound();
  }

  showSound() {
    const on = settings.sound;
    this.soundShown = on;
    setIcon(this.soundButton.picture, on ? 'sound' : 'mute');
    const label = on ? 'Switch sound off' : 'Switch sound on';
    this.soundButton.node.title = label;
    this.soundButton.node.setAttribute('aria-label', label);
    this.intro.sounds(on);
  }

  fullScreen() {
    const done = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
    done?.catch?.(() => this.toast('Full screen is not available here'));
  }

  // ---------- called by the game ----------

  update(dt) {
    const { game } = this;
    const { input } = game;
    if (settings.sound !== this.soundShown) this.showSound();
    if (this.intro.open && !this.current) return void this.intro.update();
    if (!this.chooser) {
      if (input.hit('map')) this.toggle('map');
      if (input.hit('learn')) this.toggle('learn');
      if (input.hit('help')) this.toggle('help');
      if (input.hit('guide')) this.intro.comeBack();
      if (this.current && input.hit('back')) this.close();
    }
    if (this.current) return void this.screens.get(this.current).update?.(dt);
    if (this.intro.open) return;
    setClass(this.root, 'kv--riding', !!game.travel?.ride);
    this.place.update(dt);
    this.hints.update();
    this.guidance.update(dt);
    this.coach.update(dt);
    this.departures.update(dt);
    this.strip.update(dt);
    this.speed.update();
    setClass(this.root, 'kv--trains', !this.departures.node.hidden || !this.strip.node.hidden);
    setClass(this.root, 'kv--lesson', !this.coach.node.hidden);
    setClass(this.root, 'kv--guided', !this.guidance.node.hidden || !this.coach.node.hidden);
    this.minimap.update(dt);
    this.touch?.update();
  }

  // Shows the start screen. Give it the promise of the loading; resolves on the button.
  start(ready) {
    return this.intro.show(ready);
  }

  // Real loading progress, 0 to 1, for the start screen: game.load(ui.loading)
  loading = (share) => this.intro.progress(share);

  toast(text, note) {
    const words = `${text}\n${note ?? ''}`;
    for (const old of [...this.toasts.children]) if (old.kvWords === words) old.remove();
    const node = el('div.kv-panel.kv-toast', el('div.kv-toast-text', text), note && el('div.kv-toast-note', note));
    node.kvWords = words;
    this.toasts.append(node);
    while (this.toasts.childElementCount > 3) this.toasts.firstChild.remove();
    setTimeout(() => node.classList.add('kv-out'), 3800);
    setTimeout(() => node.remove(), 4000);
  }

  // ---------- a list to choose from ----------

  // options: [{ text, note, color }]. Resolves with the number, or -1 for none. must: there is no way
  // around it.
  choose(title, options, must = false) {
    this.chooser?.done(-1);
    const { input } = this.game;
    return new Promise((resolve) => {
      const done = (i) => {
        if (this.chooser?.done !== done) return;
        this.chooser = null;
        this.back.changed();
        node.remove();
        this.root.classList.remove('kv--choosing');
        if (!this.current && !this.intro.open) {
          input.free = true;
          input.pressed.clear();
          input.lock?.();
        }
        resolve(i);
      };
      const rows = options.map((option, i) => this.choice(option, i, () => done(i)));
      const cancel = tap(el('button.kv-btn.kv-btn--quiet.kv-cancel', { type: 'button' }, 'Cancel', key('Esc')), () => done(-1));
      const node = el('div.kv-choose',
        el('div.kv-panel.kv-sheet', { role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
          el('h2.kv-sheet-title', title),
          el('div.kv-choices', ...rows),
          must ? null : el('div.kv-sheet-foot', cancel)));
      this.chooser = { done, rows, node };
      this.back.changed();
      this.root.append(node);
      this.root.classList.add('kv--choosing');
      input.free = false;
      input.unlock?.();
      this.touch?.release();
      rows[0]?.focus();
    });
  }

  choice(option, i, run) {
    return tap(el('button.kv-row.kv-choice', { type: 'button' },
      el('span.kv-choice-color', { style: option.color ? `background:${option.color}` : '' }),
      el('span.kv-choice-words', el('span.kv-choice-text', option.text), option.note && el('span.kv-choice-note', option.note)),
      i < 9 && key(String(i + 1))), run);
  }

  // With the start screen or another screen open, keys do not act in the game behind it, and Tab
  // moves between the buttons. M, H and Esc still close and switch.
  holdBack(e) {
    if ((this.current || this.intro.open) && !PASS.includes(e.code)) e.stopPropagation();
  }

  // Runs before the key arrives anywhere. A list takes all keys for itself.
  onKey(e) {
    if (!this.chooser) {
      // Nothing has the focus, so the key would not pass through the screen.
      if (e.target === document.body) this.holdBack(e);
      return undefined;
    }
    const { rows, node, done } = this.chooser;
    const number = /^(?:Digit|Numpad)([1-9])$/.exec(e.code)?.[1];
    const step = ['ArrowDown', 'ArrowRight', 'KeyS'].includes(e.code) ? 1 : ['ArrowUp', 'ArrowLeft', 'KeyW'].includes(e.code) ? -1 : 0;
    if (e.ctrlKey || e.metaKey || e.altKey) return undefined;
    e.stopPropagation();
    if (number && !e.repeat) {
      if (number <= rows.length) done(number - 1);
    } else if (e.code === 'Escape') done(-1);
    else if (step) rows[(rows.indexOf(document.activeElement) + step + rows.length) % rows.length]?.focus();
    else if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') {
      if (!e.repeat) (node.contains(document.activeElement) ? document.activeElement : rows[0])?.click();
    } else if (!number) return undefined;
    e.preventDefault();
    return undefined;
  }

  // ---------- screens: map, settings, help ----------

  // screen: { node, open(arg), close(), update(dt) }. All but the node may be left out.
  register(name, screen) {
    if (this.current === name) this.close();
    this.screens.set(name, screen);
  }

  open(name, arg) {
    const screen = this.screens.get(name);
    if (!screen || this.chooser) return;
    if (this.current) this.screens.get(this.current).close?.();
    // Focus goes back where it was when the last screen closes.
    else this.before = document.activeElement === document.body ? null : document.activeElement;
    this.current = name;
    this.back.changed();
    const { input } = this.game;
    input.free = false;
    input.unlock?.();
    this.touch?.release();
    this.screenLayer.replaceChildren(screen.node);
    this.root.classList.add('kv--screen');
    screen.open?.(arg);
    // A field gets no focus on phones, or the keyboard would cover the screen.
    if (!screen.node.contains(document.activeElement)) screen.node.querySelector(this.touch ? 'button' : '[autofocus], input, button')?.focus({ preventScroll: true });
    if (!this.game.running) this.idle();
  }

  // Before the 3D city runs, or without it, an open screen still has to be drawn.
  idle() {
    if (this.idling) return;
    this.idling = true;
    let last = performance.now();
    const step = (now) => {
      if (!this.current || this.game.running) return void (this.idling = false);
      requestAnimationFrame(step);
      const dt = (now - last) / 1000;
      last = now;
      if (this.game.network) this.game.network.clock += Math.min(dt, 1); // the trains run on the map
      this.screens.get(this.current).update?.(Math.min(0.05, dt));
    };
    requestAnimationFrame(step);
  }

  close() {
    if (this.chooser) return this.chooser.done(-1);
    if (!this.current) return undefined;
    this.screens.get(this.current).close?.();
    this.current = null;
    this.back.changed();
    this.screenLayer.replaceChildren();
    this.root.classList.remove('kv--screen');
    if (!this.intro.open) {
      const { input } = this.game;
      input.free = true;
      input.lock?.();
    }
    if (this.before?.isConnected) this.before.focus({ preventScroll: true });
    if (this.intro.open) this.trips.look(); // news that came while the screen was open
    return undefined;
  }

  // An open screen that hides the city completely.
  get covers() {
    return !!this.screens.get(this.current)?.full;
  }

  toggle(name) {
    if (this.current === name) this.close();
    else this.open(name);
  }

  // A plain panel in the middle with a title and a close button.
  sheet(title, ...content) {
    const close = tap(el('button.kv-btn.kv-btn--icon.kv-btn--quiet', { type: 'button', 'aria-label': 'Close' }, icon('close', 20)), () => this.close());
    return el('div.kv-screen',
      el('div.kv-panel.kv-sheet', { role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
        el('div.kv-sheet-head', el('h2.kv-sheet-title', title), close),
        el('div.kv-sheet-body', ...content)));
  }
}
