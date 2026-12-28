// Takes pictures of the screens where the two names of the tower stand, on the smallest phone: the search in From and To, the list of
// places, the map and the banner when one arrives. For looking at them before and after a change.
//
//   node scripts/look-names.mjs --out=check-results/names.jpg --level=lowest

import fs from 'node:fs';
import path from 'node:path';
import { openGame } from './lib/hidden.mjs';

const options = Object.fromEntries(process.argv.slice(2).filter((w) => w.startsWith('--')).map((w) => w.slice(2).split('=')));
const [w, h] = (options.size ?? '320x568').split('x').map(Number), out = options.out ?? 'check-results/names.jpg';

// Each runs in the page and leaves the screen as it should be photographed.
const STEPS = [
  ['search MMM', async () => {
    const { ui } = window.game;
    window.game.ui.intro.begin();
    ui.open('map');
    const map = ui.screens.get('map');
    for (let i = 0; i < 300 && !map.places; i++) await new Promise((r) => setTimeout(r, 100));
    map.setSheet?.('full');
    map.toBox.input.focus();
    map.toBox.input.value = 'MMM';
    map.toBox.input.dispatchEvent(new Event('input', { bubbles: true }));
  }],
  ['search by the new name', async () => {
    const map = window.game.ui.screens.get('map');
    map.toBox.input.value = 'Menara Merdeka Maybank';
    map.toBox.input.dispatchEvent(new Event('input', { bubbles: true }));
  }],
  ['places', async () => {
    const map = window.game.ui.screens.get('map');
    document.activeElement?.blur?.();
    map.setTab('places');
    map.setSheet?.('full');
    await new Promise((r) => setTimeout(r, 400));
    [...map.node.querySelectorAll('.kv-mark-name')].find((b) => b.textContent === 'Merdeka 118').scrollIntoView({ block: 'center' });
  }],
  ['picked place', async () => {
    const map = window.game.ui.screens.get('map');
    map.body.scrollTop = 0;
    map.pickPlace(map.finder.search.find('MMM', null)[0]);
    map.setSheet?.('half');
  }],
  ['map', async () => {
    const map = window.game.ui.screens.get('map');
    map.setTab('route');
    map.setSheet?.('peek');
    map.view.setMarks({ end: null });
    await new Promise((r) => setTimeout(r, 400));
    map.view.show(-1211, 1796, 0.25, false);
    map.view.dirty = true;
  }],
  ['banner', async () => {
    const { ui } = window.game;
    ui.close();
    ui.place.inside.delete('merdeka118');
    ui.place.landmark(-1211, 1796);
  }],
];

const page = await openGame({ level: options.level, w, h });
try {
  const pictures = [];
  for (const [name, step] of STEPS) {
    await page.run(step);
    await new Promise((r) => setTimeout(r, 2500));
    const { data } = await page.send('Page.captureScreenshot', { format: 'png' });
    pictures.push({ name, picture: `data:image/png;base64,${data}` });
  }
  const sheet = await page.run(async ({ pictures, w, h }) => {
    const canvas = Object.assign(document.createElement('canvas'), { width: pictures.length * (w + 6), height: h }), brush = canvas.getContext('2d');
    for (const [i, { picture }] of pictures.entries()) {
      const image = Object.assign(new Image(), { src: picture });
      await image.decode();
      brush.drawImage(image, i * (w + 6), 0, w, h);
    }
    return canvas.toDataURL('image/jpeg', 0.9);
  }, { pictures, w, h });
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, Buffer.from(sheet.split(',')[1], 'base64'));
  console.log(`${pictures.length} pictures in ${out}. ${page.problems.size ? `PROBLEMS:\n${[...page.problems].join('\n')}` : 'No errors.'}`);
} finally {
  await page.close();
}
process.exit(0);
