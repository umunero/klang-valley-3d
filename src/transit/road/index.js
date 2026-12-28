// The vehicles of public transport on the road, for Fleet (src/life/fleet.js). They are made in code after photos, see docs/handover/road-vehicles.md.
// Only the page with all vehicles loads this file (dev/road.html): the owner wants no traffic, so it costs the players nothing. The buses that stand at a
// station come from shapes.js. Every vehicle has a file of its own.

import { Pen } from '../../life/carshapes.js';
import { b8l } from './b8l.js';
import { brt } from './brt.js';
import { dragon } from './dragon.js';
import { dragonlong } from './dragonlong.js';
import { enviro500 } from './enviro500.js';
import { feeder } from './feeder.js';
import { foton } from './foton.js';
import { gokl } from './gokl.js';
import { higer } from './higer.js';
import { innova } from './innova.js';
import { k310 } from './k310.js';
import { lrtfeeder } from './lrtfeeder.js';
import { madani } from './madani.js';
import { persona } from './persona.js';
import { scania, scanianew } from './scania.js';
import { selangor } from './selangor.js';
import { sks } from './sks.js';
import { teks1m } from './teks1m.js';
import { van } from './van.js';

export const MODELS = { higer, foton, dragon, dragonlong, sks, k310, b8l, enviro500, scania, scanianew, feeder, lrtfeeder, brt, gokl, selangor, van, persona, teks1m, innova, madani };
export const MODEL_IDS = Object.keys(MODELS);

// The same as in carshapes.js, for these vehicles.
export function colorFor(id, r) {
  const { colors } = MODELS[id];
  let left = r * colors.reduce((s, c) => s + c[1], 0);
  for (const [color, n] of colors) if ((left -= n) <= 0) return color;
  return colors[0][0];
}
export function carShape({ id, lod }) {
  const pen = new Pen();
  MODELS[id].make(pen, lod);
  return { solid: pen.b.data(), glass: pen.g.idx.length ? pen.g.data() : null };
}
