// Small stand-ins for functions that older browsers lack (iPhones before iOS 16, Firefox before 112).
// The 3D city needs WebGL 2 (iOS 15, Chrome 56, Firefox 51); the lesson and the map run on older ones too.
// Import it first, on the page and in every background helper.

const add = (to, name, value) => {
  if (to && !(name in to)) Object.defineProperty(to, name, { value, writable: true, configurable: true });
};

const TypedArray = Object.getPrototypeOf(Int8Array);
for (const list of [Array.prototype, String.prototype, TypedArray.prototype]) {
  add(list, 'at', function (i) {
    i = Math.trunc(i) || 0;
    return this[i < 0 ? this.length + i : i];
  });
}

add(Array.prototype, 'findLastIndex', function (fn, self) {
  for (let i = this.length - 1; i >= 0; i--) if (fn.call(self, this[i], i, this)) return i;
  return -1;
});
add(Array.prototype, 'findLast', function (fn, self) {
  return this[this.findLastIndex(fn, self)];
});

// Only with one radius for all corners.
function roundRect(x, y, w, h, radius = 0) {
  const r = Math.max(0, Math.min(Number(radius), Math.abs(w) / 2, Math.abs(h) / 2));
  this.moveTo(x + r, y);
  this.arcTo(x + w, y, x + w, y + h, r);
  this.arcTo(x + w, y + h, x, y + h, r);
  this.arcTo(x, y + h, x, y, r);
  this.arcTo(x, y, x + w, y, r);
  this.closePath();
}
for (const name of ['CanvasRenderingContext2D', 'OffscreenCanvasRenderingContext2D', 'Path2D']) add(globalThis[name]?.prototype, 'roundRect', roundRect);

for (const name of ['Element', 'Document', 'DocumentFragment']) {
  add(globalThis[name]?.prototype, 'replaceChildren', function (...parts) {
    while (this.lastChild) this.removeChild(this.lastChild);
    this.append(...parts);
  });
}

// Tells the size only once and after the window has changed.
if (globalThis.document) {
  globalThis.ResizeObserver ??= class {
    constructor(run) {
      this.run = () => run([], this);
    }

    observe() {
      requestAnimationFrame(this.run);
      addEventListener('resize', this.run);
    }

    disconnect() {
      removeEventListener('resize', this.run);
    }
  };
}
