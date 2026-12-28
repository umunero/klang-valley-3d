// A place that only the tests have: from one ticket hall below the ground two ways on foot lead to two raised stations. It stands at
// Titiwangsa, because the map has three stations like that there: the Putrajaya Line below, the LRT and the monorail above. The stations are
// those of the map. The hall, the two ways and the numbers of the platforms are made up, nobody has looked at the real ones: do not
// take them into the game. Import this before place.js.

import { toWorld, UPPER, WELL } from '../shared/station.js';
import { know } from '../src/stations/index.js';
import { walk } from '../src/transit/walks/plan.js';
import { extra } from './extra.js';

const west = [-1, 0], east = [1, 0], north = [0, 1], south = [0, -1], long = WELL.foot - WELL.head;

const PLAN = {
  y: UPPER, high: 4.2,
  names: ['hall', 'way out'],
  rooms: [[-28, 22, -13, 12], [22, 60, -6, 6]],
  wells: [{ level: 0, at: [WELL.head, 0], dir: east, long, half: WELL.half, open: true }, { level: 0, at: [-WELL.head, 0], dir: west, long, half: WELL.half, open: true }],
  exits: [
    { name: 'A', at: [32, -6], dir: south, board: 'pintu' }, { name: 'B', at: [60, 0], dir: east, board: 'pintu' },
    { name: 'C', at: [46, 6], dir: north, board: 'pintu' }, { name: 'D', at: [46, -6], dir: south, board: 'pintu' },
  ],
  // One for each way, in the order of the stations
  links: [{ name: 'LRT', at: [-12, -13], dir: south, long: 1, half: 2.4, open: true }, { name: 'monorail', at: [-12, 12], dir: north, long: 1, half: 2.4, open: true }],
  corners: [[-12, -10], [-12, -4], [-12, 9], [-12, 4], [0, 4], [0, 0], [19.5, 0], [26, 0], [32, 0], [46, 0], [56, 0]],
  gates: [{ u: 22, v0: -6, v1: 6, shut: 0.8 }],
  shops: [], posts: [],
};

const PLACE = walk({
  codes: ['PY17', 'AG3', 'MR11'],
  numbers: [[2, 1], [2, 1], [1, 1]],
  names: ['Putrajaya Line', 'Ampang & Sri Petaling Line', 'KL Monorail'],
  lines: [[12], [3, 4], [8]],
  ends: [['Putrajaya Sentral', 'Kwasa Damansara'], ['Ampang  ·  Putra Heights', 'Sentul Timur'], ['Titiwangsa', 'KL Sentral']],
  hall: PLAN,
  half: 2.4,
  way(line, { stations: [k, a], layouts: [, L], top }) {
    const foot = L.hall.u + (top - line.y) * 1.6, at = (m) => toWorld(a, -m, -1.5), along = { deep: true, words: ['Go along the passage to the LRT', 'Go along the passage to the MRT'] };
    line.walk('to the LRT', toWorld(k, -12, -25), along);
    line.walk('on to the LRT', at(foot + 39), along);
    line.walk('landing of the LRT', at(foot), along);
    line.climb('up to the LRT', at(L.hall.u), top, { deep: true, top: 37.6, words: ['Go up the escalator to the LRT', 'Go down the escalator to the MRT'] });
  },
  more: [{
    half: 2.4,
    way(line, { stations: [k, , m], layouts: [, , L], top }) {
      const foot = L.hall.u + (top - line.y) * 1.6, at = (d) => toWorld(m, -d, 0.5), along = { deep: true, words: ['Go along the passage to the monorail', 'Go along the passage to the MRT'] };
      line.walk('to the monorail', toWorld(k, -12, 24), along);
      line.walk('on to the monorail', at(foot + 30), along);
      line.walk('landing of the monorail', at(foot), along);
      line.climb('up to the monorail', at(L.hall.u), top, { deep: true, top: 37.6, words: ['Go up the escalator to the monorail', 'Go down the escalator to the MRT'] });
    },
  }],
  signs: [
    ['hall', 8, 0, [1, 0], ['low'], ['high', 'high@2'], [undefined, 'e1']],
    ['hall', -8, 0, [-1, 0], ['low'], ['high', 'high@2'], [undefined, 'w1']],
    // In front of the escalator one turns to one of the two
    ['hall', -7, 7, [0, 1], ['high@2', 'high'], ['low']],
    ['hall', -7, -7, [0, -1], ['high', 'high@2'], ['low']],
    ['hall', -6.4, 0, [0, 1], ['low'], ['low']],
    // Where each of the two ways begins
    ['hall', -12, 9, [0, 1], ['high@2'], ['low']],
    ['hall', -12, -10, [0, -1], ['high'], ['low']],
    // Above: here one turns to the stairs
    ['upper', -5, -1.5, [1, 0], ['high0', 'high1'], ['low']],
    ['upper@2', -5, 0.5, [1, 0], ['high0@2'], ['low']],
  ],
});
// Its signs are made up for halls without the doors to the footbridges of the map: those two real halls have some (shared/links.js).
export const TWO_WAYS = { ...PLACE, build(stations, ...more) {
  for (const st of stations) st.doors = st.footways = [];
  return PLACE.build(stations, ...more);
} };

extra.push(TWO_WAYS);
know({ id: 'twoways', x: -1684, z: -1850, r: 200, boards: { pintu: { text: 'Pintu', back: '#22262b', w: 600, h: 105 } }, hall: { ...PLAN, look: {}, boards: [], marks: [] }, *far() {}, *near() {} }, { id: 'twoways', codes: ['PY17'] });
