// All looks of stations and lines, as in the game. The tests know them only when they say so, and before the stations are built:
// `await import('./looks.js')` first, and then `await import('./place.js')` and what needs it.

import { readdirSync } from 'node:fs';
import { know, knowLine } from '../src/stations/index.js';

const HELPERS = ['index.js', 'parts.js', 'boards.js', 'hall.js'];
const every = (folder) => Promise.all(readdirSync(new URL(folder, import.meta.url)).filter((f) => f.endsWith('.js') && !HELPERS.includes(f)).map((f) => import(new URL(folder + f, import.meta.url)).then((m) => m.default)));

for (const file of await every('../src/stations/')) know(file);
for (const file of await every('../src/stations/lines/')) knowLine(file);
