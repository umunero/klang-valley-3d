// A workshop for the cars alone. Their shapes are a lot of code, so only somebody who sees cars loads it: import this
// file with import(), and the shapes nowhere in crafts.js or worker.js.

import CarHelper from './carworker.js?worker';
import { Workshop } from './index.js';

export const carShop = () => new Workshop(CarHelper);
