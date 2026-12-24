// Makes shapes in the background, one after the other.

import '../core/old.js';
import { partsOf } from '../core/parts.js';
import { carShape } from '../life/carshapes.js';
import { CRAFTS } from './crafts.js';

const ALL = { ...CRAFTS, car: carShape };

self.onmessage = ({ data: { id, kind, about } }) => {
  const made = ALL[kind](about);
  self.postMessage({ id, made }, partsOf(made));
};
