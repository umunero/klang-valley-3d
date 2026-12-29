// Makes the buses that stand at a platform in the background: one from near takes a weak phone more than a second.

import '../../core/old.js';
import { partsOf } from '../../core/parts.js';
import { standingShape } from './shapes.js';

self.onmessage = ({ data: { number, job } }) => {
  const made = standingShape(job);
  self.postMessage({ number, made }, partsOf(made));
};
