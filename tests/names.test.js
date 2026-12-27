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
