// A tap with a finger, the mouse or the keyboard. After a finger the browser sends a mousedown and a click of its own, to whatever lies there by
// then: that took the cursor out of the field that somebody had just tapped. On a page that is only made up. Run: node --test tests/tap.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import { Node } from './page.js';
import { el, tap } from '../src/ui/dom.js';
import { Start } from '../src/ui/start.js';

const SPOT = { clientX: 195, clientY: 466 };
let under = null; // what lies under the finger
Object.assign(document, { body: new Node(), hasFocus: () => true, elementFromPoint: () => under });

// Sends one event. Gives false when somebody has cancelled it.
function send(node, type, more) {
  let good = true;
  const e = { button: 0, detail: 0, cancelable: true, changedTouches: [SPOT], ...SPOT, ...more, preventDefault: () => (good = false) };
  for (const [what, run] of [...(node.listeners ?? [])]) if (what === type) run(e);
  return good;
}

// What the browser does by itself where somebody presses: a field gets the cursor, anything else takes it away.
function press(node) {
  if (send(node, 'mousedown')) document.activeElement = node.isField ? node : document.body;
  send(node, 'mouseup');
  send(node, 'click', { detail: 1 });
}

// A short tap in the order of Chrome 159. old: Safari 12 knows no pointers.
function finger(node, { old = false } = {}) {
  globalThis.PointerEvent = old ? undefined : class {};
  if (!old) send(node, 'pointerdown', { pointerId: 1 });
  send(node, 'touchstart');
  if (!old) send(node, 'pointerup', { pointerId: 1 });
  if (send(node, 'touchend')) press(under);
}

// A button that counts its taps.
function counted() {
  const node = tap(el('button'), () => node.taps++);
  node.taps = 0;
  return node;
}

test('a finger on From or To of the start page: the cursor stays in that field, whatever of the lesson lies there', () => {
  for (const which of ['from', 'to']) {
    for (const there of ['the other field', 'nothing', 'a suggestion']) {
      const fields = { from: el('input'), to: el('input') };
      fields.from.isField = fields.to.isField = true;
      const lesson = { 'the other field': fields[which === 'from' ? 'to' : 'from'], nothing: new Node(), 'a suggestion': counted() };
      const { node } = new Start({ game: {}, open: (name, { focus }) => ([under, document.activeElement] = [lesson[there], fields[focus]]) }).field(which, '', '');
      under = node;
      finger(node);
      assert.equal(document.activeElement, fields[which], `${which}, with ${there} under the finger`);
      assert.equal(lesson['a suggestion'].taps, 0);
    }
  }
});

// At 360 x 780 one tap on "Lead me there with the camera" also pressed "Open the camera" on the next screen.
test('a button or a link of the new screen that waits for a click is not pressed by the finger that opened the screen', () => {
  const next = new Node(), node = (under = tap(el('button'), () => (under = next)));
  let pressed = 0;
  next.addEventListener('click', () => pressed++);
  finger(node);
  assert.equal(pressed, 0);
});

test('a button that stays under the finger gets the press of the browser, so that it looks pressed', () => {
  const node = counted(), icon = new Node();
  node.append(icon);
  let pressed = 0;
  for (const part of [node, icon]) {
    part.addEventListener('mousedown', () => pressed++);
    under = part;
    finger(node);
  }
  assert.deepEqual([node.taps, pressed], [2, 2]);
});

test('inside another page a tap gives the keys to this page, by finger and by mouse', () => {
  let given = 0;
  globalThis.window = { focus: () => given++ };
  document.hasFocus = () => given > 0;
  const node = (under = tap(el('button'), () => (under = new Node())));
  finger(node);
  assert.equal(given, 1, 'a finger that opens another screen');
  given = 0;
  send(node, 'mousedown');
  assert.equal(given, 1, 'the mouse');
});

test('a second finger, the mouse, the keyboard and Safari 12 tap once each', () => {
  const node = (under = counted());
  globalThis.PointerEvent = class {};
  // The first finger is on the joystick, and for a second one the browser sends no click.
  send(node, 'pointerdown', { pointerId: 2 });
  send(node, 'pointerup', { pointerId: 1 });
  assert.equal(node.taps, 0, 'the first finger');
  send(node, 'pointerup', { pointerId: 2 });
  assert.equal(node.taps, 1, 'the second finger');
  send(node, 'pointerdown', { pointerId: 5 });
  assert.equal(send(node, 'mousedown'), false, 'the mouse leaves no focus on the button');
  send(node, 'pointerup', { pointerId: 5 });
  send(node, 'click', { detail: 1 });
  assert.equal(node.taps, 2, 'the mouse');
  node.click();
  assert.equal(node.taps, 3, 'the keyboard');
  finger(node, { old: true });
  assert.equal(node.taps, 4, 'Safari 12');
});

test('a finger that scrolls taps nothing, and nobody tries to stop it', () => {
  const node = counted();
  under = new Node();
  globalThis.PointerEvent = class {};
  send(node, 'pointerdown', { pointerId: 1 });
  send(node, 'pointercancel', { pointerId: 1 });
  assert.ok(send(node, 'touchend', { cancelable: false }), 'Chrome complains about that');
  assert.equal(node.taps, 0);
});
