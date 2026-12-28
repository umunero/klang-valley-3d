// Makes a page of its own from dev/road.html: every bus, van and taxi of public transport, to turn with a finger. It needs no map and nothing else of Klang Valley 3D.
// `npm run build:showroom` writes it to check-results/showroom/. Claude can publish this folder as a private page, index.html as the page.

import { renameSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

process.env.CHECK = '1'; // for vite.config.js: a build without the map files, so also without their copy for the time without internet
const at = (name) => fileURLToPath(new URL(`../${name}`, import.meta.url));
await build({ root: at('dev'), configFile: at('vite.config.js'), publicDir: false, logLevel: 'warn', build: { outDir: at('check-results/showroom'), emptyOutDir: true, rollupOptions: { input: at('dev/road.html') } } });
renameSync(at('check-results/showroom/road.html'), at('check-results/showroom/index.html'));
console.log('check-results/showroom');
