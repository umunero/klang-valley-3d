// Ara Damansara (KJ26) and Wawasan (KJ33) have a curved white steel canopy: long arched ribs, a pale roof that lets the light through, and
// white columns that lean and branch. The rest is as at the other newer stations of the line (kelanajaya-new.js).
//
// What was looked at: photos of both platforms and roofs on Wikimedia Commons (only looked at, nothing taken from them). In the real stations the
// vault goes on over the tracks and has a strip of light along the top; here it covers the platforms only, the crown stands over the edge to
// the track (Wawasan) or in the middle of the island (Ara Damansara), and the posts stand on the platform.

import NEW from './kelanajaya-new.js';
import { roof } from './parts.js';

const WHITE = 0xf2f4f4, STEEL = 0xc3c9cc;

export default {
  ...NEW,
  codes: ['KJ26', 'KJ33'],
  shell: { roof: roof('shed', { post: WHITE, truss: WHITE, rod: STEEL, sheet: 0xeef2f3, under: 0xf6f8f8, edge: WHITE, round: true, tree: true, glass: 0.5, bars: 0xe3e7e9, lit: 0.45, arch: true }) },
};
