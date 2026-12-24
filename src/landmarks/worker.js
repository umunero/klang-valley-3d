// Builds the famous buildings in the background, because some need a tenth of a second.

import '../core/old.js';
import { partsOf } from '../core/parts.js';
import { Models } from './models.js';

let models;

self.onmessage = ({ data: job }) => {
  if (job.grid) {
    models = new Models(job.grid, job.heights);
    return;
  }
  const out = models.make(job);
  self.postMessage({ id: job.id, detail: job.detail, ...out }, partsOf(out));
};
