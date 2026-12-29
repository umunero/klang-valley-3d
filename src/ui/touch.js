// Controls for phones: a joystick where the left thumb lands, dragging on the right half turns the
// camera, and round buttons at the lower right.

import { DRIVING } from '../core/settings.js';
import { el, setClass, setText, show, tap } from './dom.js';
import { icon, setIcon } from './icons.js';

const REACH = 52; // pixels the knob moves from the middle
const DEAD = 0.12;
const TURN = 2.4; // a finger moves less than a mouse, so it turns more

export class Touch {
  constructor(ui) {
    this.ui = ui;
    this.game = ui.game;
    this.on = true;
    this.zones();
    this.buttons();
    this.node = el('div.kv-touch', this.lookZone, this.stickZone, this.stickBase, this.pad);
    addEventListener('blur', () => this.release());
    document.addEventListener('visibilitychange', () => this.release());
  }

  zones() {
    this.knob = el('div.kv-stick-knob');
    this.stickBase = el('div.kv-stick', this.knob);
    this.stickZone = el('div.kv-zone.kv-zone--move');
    this.lookZone = el('div.kv-zone.kv-zone--look');
    this.drag(this.stickZone, {
      down: (e) => {
        // Keep the whole ring on the screen.
        const x = Math.max(REACH + 16, e.clientX), y = Math.min(innerHeight - REACH - 16, e.clientY);
        this.stickBase.style.transform = `translate(${x}px, ${y}px)`;
        this.from = [x, y];
        this.stickBase.classList.add('kv-on');
        this.steer(e);
      },
      move: (e) => this.steer(e),
      up: () => this.centre(),
    });
    this.drag(this.lookZone, {
      down: (e) => (this.at = [e.clientX, e.clientY]),
      move: (e) => {
        const { look } = this.game.input;
        look.x += (e.clientX - this.at[0]) * TURN;
        look.y += (e.clientY - this.at[1]) * TURN;
        this.at = [e.clientX, e.clientY];
      },
      up: () => {},
    });
  }

  // Follows one finger; others are free for the other controls.
  drag(zone, { down, move, up }) {
    zone.addEventListener('pointerdown', (e) => {
      if (zone.finger != null) return;
      zone.finger = e.pointerId;
      try {
        zone.setPointerCapture(e.pointerId);
      } catch {
        // the finger is already gone
      }
      down(e);
      e.preventDefault();
    });
    zone.addEventListener('pointermove', (e) => {
      if (e.pointerId === zone.finger) move(e);
    });
    const end = (e) => {
      if (e.pointerId !== zone.finger) return;
      zone.finger = null;
      up();
    };
    zone.addEventListener('pointerup', end);
    zone.addEventListener('pointercancel', end);
    zone.addEventListener('lostpointercapture', end);
  }

  steer(e) {
    let dx = e.clientX - this.from[0], dy = e.clientY - this.from[1];
    const far = Math.hypot(dx, dy);
    if (far > REACH) {
      dx *= REACH / far;
      dy *= REACH / far;
    }
    this.knob.style.transform = `translate(${dx}px, ${dy}px)`;
    const share = Math.min(1, far / REACH);
    const k = share < DEAD ? 0 : (share - DEAD) / (1 - DEAD) / (far || 1);
    const { stick } = this.game.input;
    stick.x = (e.clientX - this.from[0]) * k;
    stick.y = -(e.clientY - this.from[1]) * k;
  }

  centre() {
    const { stick } = this.game.input;
    stick.x = stick.y = 0;
    this.knob.style.transform = '';
    this.stickBase.classList.remove('kv-on');
  }

  // Lets go of everything, when a screen opens or the page is left.
  release() {
    this.centre();
    this.stickZone.finger = this.lookZone.finger = null;
    this.game.input.held.delete('jump');
    this.game.input.held.delete('run');
  }

  button(name, label, run) {
    const picture = icon(name, 22);
    const words = el('span', label);
    const node = el(`button.kv-round.kv-round--${name}`, { type: 'button', 'aria-label': label }, picture, words);
    // At once, on the press itself; a click without a pointer comes from a keyboard.
    node.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      node.classList.add('kv-down');
      run();
    });
    for (const type of ['pointerup', 'pointercancel', 'pointerleave']) node.addEventListener(type, () => node.classList.remove('kv-down'));
    node.addEventListener('click', (e) => {
      if (e.detail === 0) run();
    });
    return { node, picture, words };
  }

  buttons() {
    const { input } = this.game;
    const press = (name) => input.pressed.add(name);
    this.runButton = this.button('run', 'Run', () => {
      if (input.held.has('run')) input.held.delete('run');
      else input.held.add('run');
    });
    this.jump = this.button('jump', 'Jump', () => {
      press('jump');
      input.held.add('jump'); // in a car this is the hand brake, held down
    });
    for (const type of ['pointerup', 'pointercancel', 'pointerleave']) this.jump.node.addEventListener(type, () => input.held.delete('jump'));
    this.view = this.button('view', 'View', () => press('view'));
    this.map = this.button('map', 'Map', () => this.ui.open('map'));
    // Not on the press but when the finger is gone: then it does not touch the page that opens there.
    this.guide = tap(el('button.kv-round.kv-round--guide', { type: 'button' }, icon('learn', 22), el('span', 'Guide')), () => this.ui.intro.comeBack());
    this.car = DRIVING ? this.button('car', 'Car', () => press('car')) : null;
    this.useText = el('span.kv-use-text', 'Use');
    this.use = el('button.kv-use', { type: 'button' }, icon('use', 24), this.useText);
    tap(this.use, () => {
      const hint = this.game.hints?.[0];
      if (hint && !this.game.busy) input.pressed.add(hint.key);
    });
    this.extra = el('div.kv-pad-extra'); // the other hints sit here
    this.pad = el(DRIVING ? 'div.kv-pad' : 'div.kv-pad.kv-pad--walk', this.extra,
      el('div.kv-pad-row', this.guide, this.map.node, this.car?.node),
      el('div.kv-pad-row', this.view.node, this.runButton.node, this.jump.node),
      this.use);
  }

  update() {
    const { game } = this;
    const hints = game.hints ?? [];
    const first = game.busy ? null : hints[0];
    setText(this.useText, first?.text ?? 'Use');
    setClass(this.use, 'kv-idle', !first);
    const driving = !!game.mode?.isCar;
    const riding = !!game.travel?.ride;
    // A car is steered and braked, not run or jumped.
    show(this.runButton.node, !driving);
    show(this.jump.node, !riding);
    setClass(this.pad, 'kv-pad--ride', riding);
    setText(this.jump.words, driving ? 'Brake' : 'Jump');
    setIcon(this.jump.picture, driving ? 'brake' : 'jump');
    this.jump.node.setAttribute('aria-label', driving ? 'Brake' : 'Jump');
    const run = game.input.held.has('run');
    setClass(this.runButton.node, 'kv-held', run);
    if (run !== this.running) this.runButton.node.setAttribute('aria-pressed', String((this.running = run)));
    if (!this.car) return;
    let car = false;
    for (let i = 0; i < hints.length; i++) car ||= hints[i].key === 'car';
    setClass(this.car.node, 'kv-idle', !car && !driving);
  }
}
