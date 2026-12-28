// Things that take long to work out are made here while the city is loading, see crafts.js. Helpers in the
// background do it, so the page can go on. Where a browser has none, the page does it, with breaks.

import { rest } from '../core/chores.js';
import { paintsBehind } from '../world/canvas.js';
import { CRAFTS } from './crafts.js';
import Helper from './worker.js?worker';

const HELPERS = navigator.hardwareConcurrency > 4 ? 2 : 1;

export class Workshop {
  // Kind: which helper, see worker.js and carworker.js.
  constructor(Kind = Helper) {
    this.given = new Map(); // what is not finished yet: number -> job
    this.count = 0;
    this.last = Promise.resolve(); // the end of the work on the page
    this.helpers = [];
    try {
      for (let i = 0; i < HELPERS; i++) {
        const helper = new Kind();
        helper.onmessage = ({ data }) => this.take(data);
        helper.onerror = (e) => {
          console.error('workshop', e.message);
          this.close();
          for (const job of this.given.values()) this.here(job);
          this.given.clear();
        };
        this.helpers.push(helper);
      }
    } catch (err) {
      console.warn('workshop', err);
    }
  }

  // kind: one that the helper knows, see crafts.js. about: what it needs to know. craft: how the page makes it, if there are no helpers.
  make(kind, about = {}, craft = CRAFTS[kind]) {
    return new Promise((done, fail) => {
      const { helpers } = this, job = { craft, about, done, fail };
      if (!helpers.length || (kind === 'leaves' && !paintsBehind())) return this.here(job);
      const id = this.count++;
      this.given.set(id, job);
      helpers[id % helpers.length].postMessage({ id, kind, about }); // they take turns
    });
  }

  take({ id, made }) {
    this.given.get(id)?.done(made);
    this.given.delete(id);
  }

  // On the page, one after the other.
  here({ craft, about, done, fail }) {
    this.last = this.last.then(rest).then(() => done(craft(about))).catch(fail);
  }

  // The helpers go home.
  close() {
    for (const helper of this.helpers) helper.terminate();
    this.helpers = [];
  }
}
