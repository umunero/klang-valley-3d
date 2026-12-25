// Merdeka and Plaza Rakyat: the way on foot between the MRT below Jalan Hang Jebat and the raised LRT station, all of it behind the gates.
// From the ticket hall an escalator leads up to the passage, which runs north under the street, bends twice and ends below the viaduct
// of the LRT. There one long escalator leads up into its hall, from the end. Where that is known from: docs/places/merdeka.md.
// The passage follows OpenStreetMap up to its last bend. Simplified: the real one ends below the viaduct from the side, here it turns
// once more, because the hall of the LRT in the game has its free wall at the end.

import { toWorld } from '../../../shared/station.js';
import { PLAN } from '../../stations/merdeka/plan.js';
import { walk } from './plan.js';

const FLOOR = 45.5; // of the passage: its ceiling stays below the street, which is 49.6 m high at its lowest place there
const V = -1.4; // where the long escalator comes into the hall of the LRT, between the stairs to its two platforms
const along = ['Go along the passage to the LRT', 'Go along the passage to the MRT'];

export const PLAZA_RAKYAT = walk({
  codes: ['KG17', 'AG8'],
  numbers: [[2, 1], [2, 1]],
  names: ['Kajang Line', 'Ampang & Sri Petaling Line'],
  lines: [[9], [3, 4]],
  ends: [['Kwasa Damansara', 'Kajang'], ['Ampang  ·  Putra Heights', 'Sentul Timur']],
  hall: PLAN,
  half: 2.4,
  way(line, { stations: [k, a], layouts: [, L], top }) {
    const [link] = PLAN.links, ahead = (m) => toWorld(k, link.at[0], link.at[1] + m), foot = L.hall.u + (top - FLOOR) * 1.6, deep = { deep: true };
    line.climb('up', ahead(30), FLOOR, { ...deep, words: ['Go up the escalator', 'Go down the escalator'] });
    line.walk('landing', ahead((FLOOR - line.legs[0].y) * 1.6 + 4), { ...deep, words: along });
    line.walk('passage', [-1042, 1609.8], { ...deep, words: along });
    line.walk('bend', [-1079.9, 1544.5], { ...deep, words: along });
    line.walk('under the viaduct', toWorld(a, foot + 5.5, V), { ...deep, words: along });
    line.walk('end', toWorld(a, foot, V), { ...deep, words: along });
    line.climb('long escalator', toWorld(a, 0, V), top, { ...deep, top: 47.5, high: 2.9, words: ['Go up the long escalator to the LRT', 'Go down the long escalator'] });
  },
  signs: [
    ['hall', 8, 0, [1, 0], ['low'], ['high']],
    ['hall', -8, 0, [-1, 0], ['low'], ['high']],
    // Beside the openings: the escalators begin on their other side.
    ['hall', 9.8, -3.4, [-1, 0], ['low'], ['high']],
    ['hall', -9.8, 3.4, [1, 0], ['low'], ['high']],
    // Who comes from the LRT walks across the hall, and turns where the escalator begins.
    ['hall', 6.4, -0.2, [0, -1], ['low'], ['high']],
    ['hall', 10.4, 7.4, [1, 0], ['high'], ['low']],
    ['hall', 11, 11.2, [0, 1], ['high'], ['low']],
    // Above: here one turns to the stairs of the two platforms.
    ['upper', 5, V, [-1, 0], ['high0', 'high1'], ['low']],
  ],
});
