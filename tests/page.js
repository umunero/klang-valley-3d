// A page that is only made up, for tests of what stands on it. It has to come before everything that needs a document.

import { createCanvas } from '@napi-rs/canvas';

// Just enough of a page for the parts that show text.
export class Node {
  constructor() {
    const names = new Set();
    Object.assign(this, { kids: [], style: {}, hidden: false, textContent: '' });
    this.classList = { add: (n) => names.add(n), remove: (n) => names.delete(n), contains: (n) => names.has(n), toggle: (n, on) => (on ? names.add(n) : names.delete(n)) };
  }
  get firstChild() { return this.kids[0]; }
  append(...kids) { this.kids.push(...kids); }
  replaceChildren(...kids) { this.kids = kids; }
  querySelector() { return new Node(); }
  setAttribute() {}
  addEventListener() {}
}
Object.assign(globalThis, { Node, document: { createElement: (name) => (name === 'canvas' ? createCanvas(8, 8) : new Node()), createElementNS: () => new Node() } });
