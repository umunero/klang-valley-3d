// Puts stations that the map has at a wrong place where they really are, and tunnels apart that run into each other, see lib/settle.mjs. Changes only public/data/transit.bin.
//   npm run data:stations

import { readFileSync, writeFileSync } from 'node:fs';
import { read, settle, write } from './lib/settle.mjs';

const file = new URL('../public/data/transit.bin', import.meta.url), data = read(readFileSync(file)), before = JSON.stringify(data);
const same = JSON.stringify(settle(data)) === before;
if (!same) writeFileSync(file, write(data));
console.log(same ? 'All stations are at their place already.' : 'transit.bin is written anew.');
