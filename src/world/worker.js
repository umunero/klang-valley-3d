// Builds map tiles in the background, so the game keeps running smoothly while the city loads.

import '../core/old.js';
import { Terrain } from '../../shared/terrain.js';
import { partsOf } from '../core/parts.js';
import { makeTile, readTile } from './make.js';

let terrain;

self.onmessage = async ({ data: job }) => {
  if (job.start) {
    terrain = new Terrain(job.grid, job.heights);
    return;
  }
  try {
    const steps = makeTile(await readTile(job, terrain), job, terrain);
    let at;
    do at = steps.next();
    while (!at.done);
    self.postMessage({ id: job.id, ...at.value }, partsOf(at.value));
  } catch (err) {
    self.postMessage({ id: job.id, error: String(err?.message ?? err) });
  }
};
