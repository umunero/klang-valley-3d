// Pictures of single map tiles for the map screen, as long as there is no 3D city to ask for them.

import { Chores } from '../core/chores.js';
import { paintsBehind } from './canvas.js';
import { Here } from './here.js';
import { Pieces } from './pieces.js';
import Builder from './worker.js?worker';

export class Pictures {
  constructor() {
    this.helper = null;
    this.pieces = new Pieces();
    this.done = null; // called with the picture that is being made
    this.count = 0;
  }

  // One at a time. Gives null while another one is being made, or when there is no such tile.
  // paper: in the light colours of the map screen.
  mapImage(tx, tz, size, paper = false) {
    if (this.done) return Promise.resolve(null);
    return new Promise((done) => {
      this.done = done;
      this.pieces.get(tx, tz).then((packed) => {
        if (!this.done) return; // closed meanwhile
        this.helper ??= this.employ(); // not before: without internet there is no helper to load either
        this.helper.postMessage({ id: ++this.count, map: true, tx, tz, size, paper, packed });
      }).catch(() => this.answer(null));
    });
  }

  employ() {
    let w;
    try {
      if (paintsBehind()) w = new Builder();
    } catch {
      // then the page does it
    }
    if (!w) {
      const chores = new Chores();
      w = new Here(chores, null);
      setInterval(() => chores.run(6), 30);
    }
    w.onmessage = ({ data }) => this.answer(data.image ?? null);
    w.onerror = () => this.answer(null);
    return w;
  }

  answer(image) {
    const { done } = this;
    this.done = null;
    done?.(image);
  }

  // The city is there and makes the pictures itself from now on.
  close() {
    this.helper?.terminate?.();
    this.answer(null);
    this.helper = null;
  }
}
