// The game as the screens know it: controls, clock, and what the player can do. The 3D city adds
// itself to this object later (see city.js), or never, on devices that cannot draw it.

import { Input } from './core/input.js';

export const MINUTE = 2.5; // real seconds per minute on the game clock

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export class Game {
  constructor(holder) {
    this.holder = holder;
    this.input = new Input(holder);
    this.time = 8 * 60 + 40; // minutes since midnight: in the morning the sun shines on the front of the towers
    this.clock = 0; // seconds played
    this.paused = false;
    this.running = false; // the 3D city is on the screen
    this.lite = false; // there is no 3D city, only the lesson and the map
    this.systems = []; // everything with an update(dt)
    this.mode = null; // null on foot, otherwise the thing the player is in: { update(dt) }
    this.hints = []; // things the player can do right now: { key, text, run }
    this.busy = false; // a menu is open or the picture is dark
    this.dark = document.querySelector('#dark');
  }

  get hours() {
    return (this.time / 60) % 24;
  }

  // Offers something to do. The first offer for a key wins.
  hint(key, text, run) {
    if (!this.hints.some((h) => h.key === key)) this.hints.push({ key, text, run });
  }

  // Darkens the picture, changes something, and shows it again.
  async fade(change, text = '') {
    this.busy = true;
    this.arrive?.();
    this.dark.textContent = text;
    this.dark.classList.add('on');
    await wait(this.quick ? 0 : 420);
    try {
      change();
      await wait(this.quick ? 0 : text ? 650 : 260);
      await this.drawn?.();
    } finally {
      // Whatever happens, nobody is left in the dark.
      this.dark.classList.remove('on');
      this.busy = false;
    }
  }

  // Lets the player pick from a list. Gives the number, or -1 for none.
  choose(title, options) {
    return this.ui?.choose ? this.ui.choose(title, options) : Promise.resolve(this.pick ?? 0);
  }
}
