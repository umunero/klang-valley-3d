// Sri Petaling (SP18): the floor of the hall is pale pink with dark brown squares, and the columns are blue, as in the photos on Wikimedia Commons (only looked
// at, nothing taken from them). The rest is as at the other old stations. The hall in the photos is open to the air under a roof of steel trusses
// and brown sheet; the game's hall has a flat ceiling (see docs/handover/lines-ampang-sri-petaling.md).

import AG, { floorOf } from './ampang.js';

const { lines: _line, ...OLD } = AG;

export default {
  ...OLD,
  codes: ['SP18'],
  inside: { ...AG.inside, floor: floorOf(0xcdb4a8, 0x94695c, true) },
};
