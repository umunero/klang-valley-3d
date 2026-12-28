// The files that the 3D city needs for its start. They set out as soon as it is clear that it will be shown, side by side with its
// code: whoever waited for the code first would lose half a second on a phone. The code is more urgent, so they let it pass.

import { TILE } from '../shared/geo.js';
import { dataUrl, loadData, loadGround } from './load.js';
import { exactBitmapOf } from './world/canvas.js';
import { Pieces } from './world/pieces.js';

const LATER = { priority: 'low' }; // old browsers do not know this wish and go on as usual

// A picture of all the land, for what is far away.
const loadLand = () => fetch(dataUrl('far.webp'), LATER).then((res) => (res.ok ? res.blob() : Promise.reject(new Error(`HTTP ${res.status}`)))).then(exactBitmapOf).catch((err) => {
  console.warn('far ground', err.message);
  return null;
});

// x, z: where somebody starts.
export function cityFiles({ x, z }) {
  const pieces = new Pieces(LATER), tx = Math.round(x / TILE), tz = Math.round(z / TILE);
  const files = { ground: Promise.all([loadGround(), loadData('ground.bin', true, LATER)]), towers: loadData('skyline.bin', false, LATER), land: loadLand() };
  const around = [[tx, tz], [tx - 1, tz], [tx, tz - 1], [tx - 1, tz - 1]].map(([a, b]) => pieces.get(a, b)); // it keeps them
  for (const file of [...Object.values(files), ...around]) file.catch(() => {}); // seen when it is needed
  return { ...files, pieces };
}
