// Writes the list in shared/footways.js anew, after a change of the footbridges or of the doors to them (shared/links.js):
//   npm run data:footways

import { readFileSync, writeFileSync } from 'node:fs';
import { footways } from './lib/footways.mjs';

const file = new URL('../shared/footways.js', import.meta.url), text = readFileSync(file, 'utf8'), list = footways();
const rows = list.map(({ code, u, side, metres, street, way }) => `  // ${street} m by the stairs\n  { code: '${code}', u: ${u}, side: ${side}, metres: ${metres}, way: ${JSON.stringify(way).replaceAll(',', ', ')} },\n`);
writeFileSync(file, text.replace(/(const FOOTWAYS = \[\n)[^]*?(\];\n)/, (_, a, b) => a + rows.join('') + b));
console.log(`${list.length} ways`);
