// Names as the owner decided them on 27 December 2026. The LRT station of KL Sentral names its sponsor, in a second line on its own name
// signs only. The tower has two names, and people also say MMM. Run: node --test tests/names.test.js

import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import zlib from 'node:zlib';
import { createCanvas } from '@napi-rs/canvas';
import { LANDMARKS } from '../shared/landmarks.js';
import { Network } from '../src/transit/network.js';
import { stationSigns } from '../src/transit/signs.js';
import { Search } from '../src/ui/finder.js';
import tower118 from '../src/landmarks/merdeka118.js';
import { Build } from '../src/world/build.js';
import { terrain } from './built.js';

// Everything that is written on the pictures of one station's signs, with its size.
function written(st, lines) {
  const out = [];
  globalThis.document = {
    createElement() {
      const c = createCanvas(1, 1), get = c.getContext.bind(c);
      c.getContext = (kind) => {
        const g = get(kind), fill = g.fillText.bind(g);
        g.fillText = (text, x, y) => { out.push([text, Number(/([\d.]+)px/.exec(g.font)[1])]); fill(text, x, y); };
        return g;
      };
      return c;
    },
  };
  stationSigns(st, lines);
  return out;
}

const network = new Network(JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL('../public/data/transit.bin', import.meta.url)))));

test('the name signs of the LRT at KL Sentral have a smaller second line with the sponsor, no other signs do', () => {
  const lrt = network.stations.find((s) => s.codes.KJ === 'KJ15');
  const all = written(lrt, network.lines), names = all.filter(([t]) => t === 'KL Sentral'), sponsor = all.filter(([t]) => t === 'sponsored by redONE');
  assert.equal(names.length, 2, 'the name board and the one above the street');
  assert.equal(sponsor.length, 2);
  for (const [i, [, size]] of sponsor.entries()) assert.ok(size <= names[i][1] * 0.6, 'clearly smaller');
  assert.equal(lrt.name, 'KL Sentral', 'the place keeps its name');
  for (const st of network.stations.filter((s) => s !== lrt)) {
    assert.ok(!written(st, network.lines).some(([t]) => /redONE/i.test(t)), `${st.name} has no sponsor`);
  }
});

test('the tower is found by both its names and by MMM', () => {
  const tower = LANDMARKS.find((m) => m.id === 'merdeka118');
  assert.equal(tower.name, 'Merdeka 118');
  assert.equal(tower.second, 'Menara Merdeka Maybank');
  const search = new Search([]);
  for (const typed of ['Merdeka 118', 'Menara Merdeka Maybank', 'menara merdeka', 'Maybank', 'MMM', 'mmm']) {
    const found = search.find(typed, null)[0];
    assert.equal(found?.name, 'Merdeka 118', typed);
    assert.equal(found.second, 'Menara Merdeka Maybank');
  }
});

test('no letter of the stone sign at the tower sinks into the ground, which rises along it', () => {
  const { x, z } = LANDMARKS.find((m) => m.id === 'merdeka118'), base = terrain.at(x, z), ground = (u, v) => terrain.at(x + u, z + v) - base;
  const solid = new Build();
  tower118.near(solid, { ground, glass: new Build() });
  const { pos, paint } = solid, LETTER = [0xd9, 0xd4, 0xc6], [a, c] = [[-57, 57.5], [-44, 63.5]], long = Math.hypot(c[0] - a[0], c[1] - a[1]);
  let letters = 0;
  for (let i = 0; i < pos.length / 3; i++) {
    const [u, y, v] = pos.slice(i * 3, i * 3 + 3), off = Math.abs((u - a[0]) * (c[1] - a[1]) - (v - a[1]) * (c[0] - a[0])) / long;
    if (off > 0.1 || Math.hypot(u - a[0], v - a[1]) > long || LETTER.some((n, k) => paint[i * 4 + k] !== n)) continue;
    letters++;
    assert.ok(y > ground(u, v) + 0.2, `a letter at ${u.toFixed(1)}, ${v.toFixed(1)} is ${(y - ground(u, v)).toFixed(2)} m above the ground, the paving lies 0.12 m above it`);
  }
  assert.ok(letters > 1000, `${letters} corners of letters`);
});
