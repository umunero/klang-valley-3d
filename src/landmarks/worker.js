// Builds the famous buildings in the background, because some need a tenth of a second.

import '../core/old.js';
import { Models } from './models.js';

let models;

self.onmessage = ({ data: job }) => {
  if (job.grid) {
    models = new Models(job.grid, job.heights);
    return;
  }
  const out = models.make(job), parts = [];
  const collect = (v) => {
    if (ArrayBuffer.isView(v)) parts.push(v.buffer);
    else if (v && typeof v === 'object') Object.values(v).forEach(collect);
  };
  collect(out);
  self.postMessage({ id: job.id, detail: job.detail, ...out }, parts);
};
