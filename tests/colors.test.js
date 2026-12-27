// `colors` in a file for several stations: the walls behind the platform and the benches of one station, without a file of its own.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { built, painted } from './built.js';

const WALL = 0x123456, SEAT = 0x654321;

test('a station has its own colour of walls and seats', () => {
  const none = built('PY20');
  assert.equal(painted(none, WALL).length + painted(none, SEAT).length, 0);
  const own = (colors) => built('PY20', () => {}, { codes: [], room: { wall: 0xffffff }, seat: 0x111111, colors });
  const tinted = own({ PY20: { wall: WALL, seat: SEAT } });
  assert.ok(painted(tinted, WALL).length > 0, 'walls');
  assert.ok(painted(tinted, SEAT).length > 0, 'seats');
  const other = own({ PY21: { wall: WALL, seat: SEAT } });
  assert.equal(painted(other, WALL).length + painted(other, SEAT).length, 0, 'only the station that is named');
});
