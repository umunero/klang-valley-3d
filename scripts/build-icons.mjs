// Draws the icon of the page: the twin towers above a yellow platform edge, as on a station sign.
// node scripts/build-icons.mjs

import { writeFileSync } from 'node:fs';
import { createCanvas } from '@napi-rs/canvas';

const NIGHT = '#0f1c26', PAPER = '#f5f2ea', GO = '#ffc62b';

// All in a square of 64. inset: free space around it, for phones that cut icons into circles.
function draw(g, size, inset, round) {
  g.fillStyle = NIGHT;
  g.beginPath();
  g.roundRect(0, 0, size, size, round * size);
  g.fill();
  const k = (size * (1 - 2 * inset)) / 64;
  g.translate(size * inset, size * inset);
  g.scale(k, k);
  g.fillStyle = PAPER;
  for (const x of [19.5, 44.5]) {
    g.beginPath(); // steps towards the top, then the mast
    for (const [w, y] of [[6.5, 50], [6.5, 26], [5.2, 26], [5.2, 19], [3.6, 19], [3.6, 14], [1.8, 14], [0.7, 5]]) g.lineTo(x - w, y);
    for (const [w, y] of [[0.7, 5], [1.8, 14], [3.6, 14], [3.6, 19], [5.2, 19], [5.2, 26], [6.5, 26], [6.5, 50]]) g.lineTo(x + w, y);
    g.fill();
  }
  g.fillRect(25, 32, 14, 2.6); // the bridge
  g.lineWidth = 1.5;
  g.strokeStyle = PAPER;
  g.beginPath();
  g.moveTo(26, 43);
  g.lineTo(32, 34);
  g.lineTo(38, 43);
  g.stroke();
  g.fillStyle = GO;
  g.fillRect(6, 53, 52, 5);
}

for (const [name, size, inset, round] of [['icon-192.png', 192, 0.04, 0.2], ['icon-512.png', 512, 0.04, 0.2], ['icon-mask.png', 512, 0.15, 0], ['icon-apple.png', 180, 0.08, 0], ['icon-32.png', 32, 0, 0.16]]) {
  const c = createCanvas(size, size);
  draw(c.getContext('2d'), size, inset, round);
  writeFileSync(new URL(`../public/${name}`, import.meta.url), c.toBuffer('image/png'));
}
