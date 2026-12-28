// Makes the shapes for road.js in the background, so that the page can be turned meanwhile.

import '../src/core/old.js';
import { partsOf } from '../src/core/parts.js';
import { carShape } from '../src/transit/road/index.js';

self.onmessage = ({ data }) => {
  const made = carShape(data);
  self.postMessage({ ...data, made }, partsOf(made));
};
