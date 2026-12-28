// `signs.words`: a file writes its own words on the boards that say where the trains go.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { built } from './built.js';

const picture = (s) => Buffer.from(s.inner.map.image.getContext('2d').getImageData(140, 128, 880, 256).data).toString('base64'); // the two rows of the platforms

test('a file can word the boards of the platforms', () => {
  const plain = built('KG20'), lines = plain.all.network.lines;
  const end = lines[plain.st.stops[0].l].ends[plain.st.stops[0].d];
  const own = (words) => built('KG20', () => {}, { codes: [], signs: { words } });
  assert.equal(picture(own({ Nowhere: { small: 'x' } })), picture(own({})));
  assert.notEqual(picture(own({ [end]: { small: 'via Kampung Batu' } })), picture(own({})));
});
