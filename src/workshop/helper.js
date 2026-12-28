// What every helper in the background does: it makes shapes, one after the other. crafts: what this one can make.

import { partsOf } from '../core/parts.js';

export function help(crafts) {
  self.onmessage = ({ data: { id, kind, about } }) => {
    const made = crafts[kind](about);
    self.postMessage({ id, made }, partsOf(made));
  };
}
