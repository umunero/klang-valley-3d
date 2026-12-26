// node bukitbintang/boards.mjs out.png [name,name] [size]: every board of the ticket hall in one picture
import { writeFileSync } from 'node:fs';
import { createCanvas } from '@napi-rs/canvas';
import { boards } from '../../../src/stations/bukitbintang/concourse.js';
const names = process.argv[3] ? process.argv[3].split(',') : Object.keys(boards).filter((n) => boards[n].paint), k = Number(process.argv[4] ?? 1.6), W = 1500;
let x = 8, y = 26, row = 0, places = [];
for (const n of names) { const { w, h } = boards[n]; if (x + w * k > W) { x = 8; y += row + 26; row = 0; } places.push([n, x, y, w, h]); x += w * k + 14; row = Math.max(row, h * k); }
const c = createCanvas(W, y + row + 10), g = c.getContext('2d');
g.fillStyle = '#5a5048'; g.fillRect(0, 0, W, c.height);
for (const [n, px, py, w, h] of places) { g.save(); g.fillStyle = '#ffe37a'; g.font = '14px sans-serif'; g.fillText(n, px, py - 6); g.translate(px, py); g.scale(k, k); g.beginPath(); g.rect(0, 0, w, h); g.clip(); boards[n].paint(g, w, h); g.restore(); }
writeFileSync(process.argv[2], c.toBuffer('image/png'));
console.log(W, c.height);
