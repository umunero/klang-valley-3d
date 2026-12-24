// Makes shapes in the background, one after the other.

import '../core/old.js';
import { partsOf } from '../core/parts.js';
import { CRAFTS } from './crafts.js';

self.onmessage = ({ data: { id, kind, about } }) => {
  const made = CRAFTS[kind](about);
  self.postMessage({ id, made }, partsOf(made));
};
