// Colours of the ground (as seen in the game) and of the map on screen, by ground type.

import { AREA, ROAD } from './kinds.js';

const byKind = (colors) => Object.fromEntries(Object.entries(colors).map(([k, c]) => [AREA[k], c]));

export const GROUND = byKind({
  airfield: '#848c5c', homes: '#94918a', shops: '#949189', factory: '#8f8e8a', civic: '#99978b', square: '#a8a196', farm: '#8b9155', palms: '#617241',
  bare: '#9b7d60', grass: '#7f8b56', scrub: '#6c7a4a', park: '#74864d', forest: '#465839', golf: '#79924d', cemetery: '#838d63', wetland: '#6a7556',
  sand: '#d3c394', rock: '#9c968a', gravel: '#aaa294', paved: '#96948e', water: '#5a7671', plaza: '#bcb2a3', parking: '#7f8081', track: '#7d544b',
  pitch: '#658647', court: '#4f8090', play: '#c08c5c', pool: '#4db4cb', apron: '#b2b1ab', runway: '#6d6e71',
});

export const EARTH = { city: '#918f89', open: '#818a5d', river: '#7d7a5e', road: '#4a4b4d', path: '#b3aa9b', verge: '#7f8a58', kerb: '#c4bdb0', brick: '#a4654d' };

// The map is dark so the train lines stand out.
export const MAP = {
  land: '#252b30',
  building: '#363e45',
  river: '#2f5570',
  tall: '#46515a',
  areas: byKind({
    airfield: '#2a322f', homes: '#282e33', shops: '#2f333a', factory: '#2c3034', civic: '#2d3437', square: '#343b41', farm: '#2a352d', palms: '#273529',
    bare: '#2f2f2e', grass: '#2b3a31', scrub: '#29372e', park: '#2d4535', forest: '#263d2e', golf: '#2f4837', cemetery: '#2b3832', wetland: '#28393a',
    sand: '#3a3a33', rock: '#33363a', gravel: '#303438', paved: '#2e343a', water: '#2f5570', plaza: '#343b41', parking: '#2f353b', track: '#4a3a38',
    pitch: '#30493a', court: '#2f4450', play: '#39403b', pool: '#3a7d97', apron: '#373e44', runway: '#4a5259',
  }),
};
MAP.roads = {
  [ROAD.motorway]: '#a98e54', [ROAD.trunk]: '#9a8557', [ROAD.primary]: '#7d868e', [ROAD.secondary]: '#6d767e', [ROAD.tertiary]: '#5f6870',
  [ROAD.street]: '#4b545c', [ROAD.service]: '#3f484f', [ROAD.plaza]: '#3b434a', [ROAD.path]: '#3d464d', [ROAD.steps]: '#3d464d', [ROAD.track]: '#363e44',
};
