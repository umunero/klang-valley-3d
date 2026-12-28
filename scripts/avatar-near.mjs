// Pictures of the avatar from near, on sheets, to look at before and after a change (issue 42). Start a server first:
//   npm run dev:still
//   node scripts/avatar-near.mjs after                strong and weak level, into check-results/avatar/
//   node scripts/avatar-near.mjs after --url=http://localhost:5173
// For "before": run it on the other branch with the same words (this file alone is enough there).

import { createRequire } from 'node:module';
import fs from 'node:fs';

const words = process.argv.slice(2), tag = words.find((w) => !w.startsWith('--')) ?? 'now';
const url = words.find((w) => w.startsWith('--url='))?.slice(6) ?? 'http://localhost:5180';
const require = createRequire(import.meta.url);
const { chromium } = (() => { try { return require('playwright'); } catch { return require('/opt/node-tools/node_modules/playwright'); } })();

const cell = (view, pose = 'stand', h = 11, name = view) => ({ view, pose, h, label: `${name} ${pose === 'stand' ? '' : pose} ${h}h` });
// Close to the mouth, from the front, three quarters and the side (he is 1.69 m in the viewer, the mouth is 1.5 m up)
const lips = { dx: 0.62, dy: 1.52, dz: 0.03, aim: 1.497, fov: 11 }, lips3 = { dx: 0.52, dy: 1.53, dz: 0.34, aim: 1.497, fov: 16 }, hairf = { dx: 0.85, dy: 1.68, dz: 0.2, aim: 1.6, fov: 18 };
const SHEETS = {
  mouth: [cell(lips, 'stand', 11, 'lips'), cell(lips3, 'stand', 11, 'lips three'), cell(hairf, 'stand', 11, 'hair front'), cell(lips, 'stand', 21, 'lips')],
  near: [cell('face'), cell('faceside'), cell('mouth'), cell('face', 'stand', 21), cell('chest'), cell('chest3'), cell('neckf'), cell('necks'),
    cell('front'), cell('side'), cell('back'), cell('back', 'stand', 21)],
  moving: ['walk@1.0', 'walk@2.6', 'run', 'sit', 'up@0.8', 'up@2.4', 'down@1.2', 'train'].flatMap((pose) => [cell('three', pose), cell('side', pose)])
    .concat([cell('upper', 'walk', 21), cell('upper', 'sit', 21), cell('chest3', 'train', 21), cell('back', 'walk@1.9')]),
};

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
fs.mkdirSync('check-results/avatar', { recursive: true });
for (const [level, query] of [['strong', ''], ['weak', '?plain']]) {
  const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
  page.on('pageerror', (e) => console.log(e.message));
  page.on('console', (m) => m.type() === 'error' && console.log(m.text()));
  await page.goto(`${url}/dev/avatar.html${query}`);
  await page.waitForFunction(() => window.ready, null, { timeout: 120000 });
  for (const [name, cells] of Object.entries(SHEETS)) {
    const data = await page.evaluate((cells) => window.avatarView.grid({ cells, cols: 4, w: 420, hgt: 520 }), cells);
    const file = `check-results/avatar/${tag}-${level}-${name}.jpg`;
    fs.writeFileSync(file, Buffer.from(data.split(',')[1], 'base64'));
    console.log(file);
  }
  await page.close();
}
await browser.close();
