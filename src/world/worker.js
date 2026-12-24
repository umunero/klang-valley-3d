// Builds map tiles in the background, so the game keeps running smoothly while the city loads.

import '../core/old.js';
import { Terrain } from '../../shared/terrain.js';
import { makeTile, readTile } from './make.js';

let terrain;

self.onmessage = async ({ data: job }) => {
  if (job.start) {
    terrain = new Terrain(job.grid, job.heights);
    return;
  }
  try {
    const steps = makeTile(await readTile(job), job, terrain);
    let at;
    do at = steps.next();
    while (!at.done);
    const parts = [];
    collect(at.value, parts);
    self.postMessage({ id: job.id, ...at.value }, parts);
  } catch (err) {
    self.postMessage({ id: job.id, error: String(err?.message ?? err) });
  }
};

// Finds everything that can be handed over without copying.
function collect(v, parts) {
  if (!v || typeof v !== 'object') return;
  if (typeof ImageBitmap !== 'undefined' && v instanceof ImageBitmap) parts.push(v);
  else if (ArrayBuffer.isView(v)) {
    if (!parts.includes(v.buffer)) parts.push(v.buffer);
  } else for (const k in v) collect(v[k], parts);
}
