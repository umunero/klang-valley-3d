// Keyboard, mouse and touch. The rest of the game only asks what the player wants to do.

const KEYS = {
  KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
  ShiftLeft: 'run', ShiftRight: 'run', Space: 'jump', KeyE: 'use', KeyF: 'car', KeyM: 'map', Tab: 'map', KeyV: 'view', KeyT: 'try', KeyL: 'learn', KeyG: 'guide', KeyN: 'skip', KeyH: 'help',
  Escape: 'back', KeyQ: 'horn', Enter: 'use', Digit1: 'one', Digit2: 'two', Digit3: 'three', Digit4: 'four', Digit5: 'five',
};

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.held = new Set();
    this.pressed = new Set(); // since the last frame
    this.look = { x: 0, y: 0 };
    this.zoom = 0;
    this.stick = { x: 0, y: 0 }; // on-screen joystick
    this.touch = matchMedia('(pointer: coarse)').matches && !matchMedia('(pointer: fine)').matches;
    this.free = true; // false while a menu is open
    this.wantsLock = true;
    this.refused = null; // called when the browser never lets the page hold the mouse
    this.active = performance.now(); // when somebody last did something
    for (const e of ['keydown', 'pointerdown', 'pointermove', 'wheel']) addEventListener(e, () => (this.active = performance.now()), { capture: true, passive: true });

    addEventListener('keydown', (e) => {
      if (e.target.closest?.('input, textarea, select')) return;
      const k = KEYS[e.code];
      if (!k || e.ctrlKey || e.metaKey || e.altKey) return;
      // Buttons in menus keep working with Enter and Space.
      if ((e.code === 'Enter' || e.code === 'Space') && !this.free) return;
      e.preventDefault();
      if (!e.repeat) this.pressed.add(k);
      this.held.add(k);
    });
    addEventListener('keyup', (e) => this.held.delete(KEYS[e.code]));
    addEventListener('blur', () => this.held.clear());

    // A page inside another page may not be allowed to hold the mouse. Asking again too soon also fails, so
    // only a page that never got it counts as refused. Looking around by dragging always works.
    let had = false;
    document.addEventListener('pointerlockchange', () => (had = true));
    document.addEventListener('pointerlockerror', () => {
      if (had || !this.wantsLock) return;
      this.wantsLock = false;
      this.refused?.();
    });

    canvas.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') {
        if (!this.free) return;
        if (document.pointerLockElement !== canvas) this.lock();
        else if (e.button === 0) this.pressed.add('click');
        this.drag = e.pointerId;
      }
    });
    addEventListener('pointerup', (e) => {
      if (e.pointerId === this.drag) this.drag = null;
    });
    addEventListener('mousemove', (e) => {
      if (!this.free) return;
      if (document.pointerLockElement === canvas || (this.drag != null && e.buttons)) {
        // Some browsers now and then report a huge jump; those are ignored.
        if (Math.abs(e.movementX) > 400 || Math.abs(e.movementY) > 400) return;
        this.look.x += e.movementX;
        this.look.y += e.movementY;
      }
    });
    canvas.addEventListener('wheel', (e) => {
      this.zoom += Math.sign(e.deltaY);
      e.preventDefault();
    }, { passive: false });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  lock() {
    if (this.touch || !this.wantsLock) return;
    try {
      this.canvas.requestPointerLock()?.catch?.(() => {});
    } catch {
      // dragging still works
    }
  }

  unlock() {
    if (document.pointerLockElement) document.exitPointerLock();
  }

  get locked() {
    return document.pointerLockElement === this.canvas;
  }

  // Has nobody touched anything for so many seconds?
  idle(seconds) {
    return !this.held.size && !this.stick.x && !this.stick.y && performance.now() - this.active > seconds * 1000;
  }

  // Direction asked for: x to the right, y forward, both -1 to 1.
  move() {
    if (!this.free) return { x: 0, y: 0 };
    const k = (n) => (this.held.has(n) ? 1 : 0);
    let x = k('right') - k('left') + this.stick.x, y = k('up') - k('down') + this.stick.y;
    const l = Math.hypot(x, y);
    if (l > 1) {
      x /= l;
      y /= l;
    }
    return { x, y };
  }

  holds(k) {
    return this.free && this.held.has(k);
  }

  // True once for every press.
  hit(k) {
    return this.pressed.delete(k);
  }

  endFrame() {
    this.pressed.clear();
    this.look.x = this.look.y = 0;
    this.zoom = 0;
  }
}
