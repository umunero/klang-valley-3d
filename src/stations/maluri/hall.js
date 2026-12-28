// The ticket hall of the MRT station Maluri (KG22) as it is in real life: a wide low hall under Jalan Cheras, with a pale floor, white walls, a dark
// ceiling with long white lamps across, and columns with a stripe of green, ochre or lime glass. In the north a short row of gates stands beside a
// white counter with a round corner; behind them are three ticket machines, the corridor to Pintu A and AEON, and the way to Pintu B. A fence of
// glass parts the hall over the platform from a free aisle along a wall of coloured tiles; it leads to Pintu D, which has a row of gates of its own.
// In the south-west the way to the LRT begins. Built from photos (27 December 2026), see docs/places/maluri.md.
// The shape is in plan.js, the signs and pictures in hallboards.js, what only this hall has in hallthings.js.

import { KIND } from '../../world/build.js';
import { column, doors, fireBox, gateRow, hanging, machines } from '../hall/fittings.js';
import { strips } from '../hall/strips.js';
import { darkPane, exitLamp, flag, gadget, leaf, totem } from '../hall/wallside.js';
import { onWall } from '../pasarseni/hall.js';
import { MOSAIC, SIGN, SIGNS } from './hallboards.js';
import { PANELS, bands, counter, glassFence, greyWall, lamps, lift, mall, plaque, screen, stand } from './hallthings.js';
import { AEON, COLUMN, COLUMNS, CORRIDOR, COUNTER, LIFT, MACHINES, MAPS, OFFICE, PLAN, STAND } from './plan.js';

export { boards } from './hallboards.js';

const N = 0, S = Math.PI, E = Math.PI / 2, W = -Math.PI / 2; // the way a thing looks: to the north-north-west, south-south-east, AEON, Pintu B

// From south to north. Of the pairs at u 3.1, 13.6 and 24.1 no photo shows the colour.
const LIME = 0xa3b32c, GREEN = 0x57a269, OCHRE = 0xb28527, JOINTS = [0.88, 1.58, 2.28]; // and so high the panels of the columns end, as those of the walls
const STRIPES = [LIME, GREEN, OCHRE, LIME, OCHRE, GREEN, GREEN, OCHRE];

const [WEST, SOUTH, NORTH] = [COLUMN.west, COLUMN.east.south, COLUMN.east.north], BESIDE = 0.85; // so far from the middle of a row of columns the lamps begin
const FIELDS = [
  // Over the platform: between the columns, with a gap over the escalators, west of them, and over the free aisle
  [-36, 28, WEST + BESIDE, -1.4], [-36, 28, 1.6, SOUTH - BESIDE], [-36, 28, -11.6, WEST - BESIDE], [-36, 28, SOUTH + BESIDE, 13],
  // Before the counter, and the north hall
  [28, 30.4, WEST + BESIDE, NORTH - BESIDE], [30.4, 56, -1.9, NORTH - BESIDE], [36.6, 56, -11.6, WEST - BESIDE], [28, 53.8, NORTH + BESIDE, 17],
  // The ways out and the arm: across them too, so along the hall where they lead away from it
  [32.8, 38.2, 17.5, 39.4, true], [38.6, 43.4, -26.8, -12.2, true], [-27.4, -23.1, 13.6, 21.2, true], [-34.9, -30.1, -32.8, -12.2, true], [-57, -36.2, -30, -25],
];
// The dark strips for the blind: from the arm to the lift and to the western escalator, from there to the gates, and from the gates to every way out.
const STRIPS = [
  [[-31, -31.5], [-31, -2.4], [-6.6, -2.4], [-6.6, -0.6]], [[-31, -2.4], [-31, 0], [-32.9, 0]], [[-27.57, -2.4], [-27.57, 16.6], [-28.7, 16.6]],
  [[6.6, -0.6], [6.6, -2.4], [23, -2.4], [23, -1.73], [38.6, -1.73], [38.6, -19.3], [44.6, -19.3]], [[32.2, -1.73], [32.2, 33.8], [39.2, 33.8]], [[32.2, 2.3], [54, 2.3]],
];

export const hall = {
  ...PLAN,
  // The entrance of the mall has colours of its own. In the ways that lead across the hall the lamps lie the other way, and the floor mirrors them.
  rooms: PLAN.rooms.map((room) => {
    if (room === AEON) return [...room, { floor: 0x9d9c98, wall: 0xdcc8a8, ceiling: 0xf1efe9, ceilingKind: KIND.paint, across: false }];
    return room[3] - room[2] > room[1] - room[0] ? [...room, { across: false }] : room;
  }),
  look: { floor: 0xc6c0b6, wall: 0xf0f0ec, ceiling: 0x74716d, ceilingKind: KIND.panel, across: true, panels: PANELS },
  own: ['lamps', 'gates', 'fences'],
  boards: [], marks: [], // signs like the real ones in place of both
  *more(t, { F, R, plain }) {
    yield* lamps(t, R, FIELDS);
    bands(t, R, [[-36, COUNTER.from, WEST], [-36, 28, SOUTH], [COUNTER.to, 56, WEST], [28, 56, NORTH]]);
    for (const row of PLAN.gates) yield* gateRow(t, F, row);
    // Between the hall inside the gates and what lies outside: a pane from the machine at the end of the row to the counter, and the fence along the free
    // aisle. The counter closes the rest.
    const [pane, , ...fences] = PLAN.fences;
    glassFence(t, F, { ...pane, u0: pane.u0 + 0.74, u1: COUNTER.from + 0.55 });
    t.wall(pane.u0, pane.v, pane.u1, pane.v, F - 0.3, F + 1.2);
    for (const line of fences) glassFence(t, F, line);
    yield;
    yield* counter(t, F, R, COUNTER);
    for (const [i, [u, v, pair]] of COLUMNS.entries()) {
      column(t, F, R, { u, v, long: COLUMN.long * 2, wide: COLUMN.wide * 2, color: STRIPES[pair], joints: JOINTS });
      if (i % 4 === 3) yield;
    }
    // The north end: three white panels and three machines in one row of bays, a pair of doors, and the office in the corner.
    yield* machines(t, F, R, { ...MACHINES, turn: S, kinds: ['panel', 'panel', 'panel', 'ticket', 'ticket', 'ticket'] });
    doors(t, F, { u: 56, v: 6.9, turn: S, color: 0xeeeeeb });
    greyWall(t, F, R, [56, 8.3], [56, OFFICE.v0], [-1, 0]);
    t.b.use(0x9fa2a2, KIND.paint, { lit: 0.84 }).box(OFFICE.u, 56, F, R, OFFICE.v0, OFFICE.v1, 'xz');
    greyWall(t, F, R, [OFFICE.u, OFFICE.v0], [OFFICE.u, OFFICE.v1], [-1, 0]);
    greyWall(t, F, R, [OFFICE.u, OFFICE.v0], [56, OFFICE.v0], [0, -1]);
    for (const v of [13.45, 15.95]) darkPane(t, F, { u: OFFICE.u - 0.03, v, turn: S, w: 2.1, h: 1.05, y: 1.18 });
    t.wall(OFFICE.u, OFFICE.v0, OFFICE.u, OFFICE.v1, F - 0.5, R);
    t.wall(OFFICE.u, OFFICE.v0, 56, OFFICE.v0, F - 0.5, R);
    yield;
    // The coloured wall beside the free aisle, and grey walls at the south end and around the way to Pintu D
    for (let u = 28; u > -20; u -= MOSAIC.w) onWall(t, 'hallMosaic', u - MOSAIC.w, u, F + 0.2, R - F - 0.2, 13.4, -1);
    greyWall(t, F, R, [-36, -12], [-36, 13.4], [1, 0], [[12 - LIFT.half, 12 + LIFT.half]]);
    greyWall(t, F, R, [-36, 13.4], [-29.5, 13.4], [0, -1]);
    greyWall(t, F, R, [-29.5, 13.4], [-29.5, 21.4], [1, 0], [[17.4 - 13.4 - 1.45, 17.4 - 13.4 + 1.45]]);
    greyWall(t, F, R, [-29.5, 21.4], [-21, 21.4], [0, -1]);
    greyWall(t, F, R, [-21, 21.4], [-21, 13.4], [-1, 0]);
    yield;
    // The lifts: to the platforms at the south end, and to the street at Pintu A and Pintu B
    lift(t, F, R, { u: LIFT.u1, v: 0, turn: N, w: LIFT.half * 2, deep: LIFT.u1 - LIFT.u0 });
    lift(t, F, R, { u: CORRIDOR[1], v: 29.6, turn: S });
    lift(t, F, R, { u: 45.5, v: -16.4, turn: S });
    // On the columns: the screens. Behind the fence: two boards with maps.
    for (const u of [-28.4, 34.6]) screen(t, F, { u, v: (u < 0 ? WEST : NORTH) - COLUMN.wide, turn: W, name: 'hallTrains' });
    MAPS.us.forEach((u, i) => totem(t, F, { u, v: MAPS.v, turn: W, name: i ? 'hallLines' : 'hallAround', w: 1.2, high: 2.35 }));
    stand(t, F, { ...STAND, turn: S, name: 'hallStand' });
    // The toilets: the sign at the corner of the white wall, and a door round that corner
    flag(t, F, { u: -28.6, v: -12, turn: E, names: ['hallToilets', 'hallToilets'], y: 2.42, long: 0.62, h: 0.32 });
    leaf(t, F, { u: -29, v: -15.2, turn: S, w: 0.95, plates: [] });
    plaque(t, F, { u: -29, v: -15.2, turn: S, y: 2.2, w: 1.1, h: 0.24, name: 'hallToilet' });
    yield;
    // Small things on the walls: for the fire service, a bell, the door at the end of the way to B
    fireBox(t, F, { u: -35.97, v: 4.6, turn: N }); // on the grey panels, which stand 3 cm before the wall
    fireBox(t, F, { u: 40, v: 24.4, turn: S });
    gadget(t, F, { u: COUNTER.from - 0.3, v: COUNTER.wall - 0.28, turn: S, y: 1.27, w: 0.1, h: 0.18, color: 0x2b2023, mark: 0xd0231a });
    leaf(t, F, { u: 38, v: -27, turn: E, w: 0.95, plates: [[0, 0.4, 1.5, 1.56], [0, 0.4, 1.4, 1.46]] });
    strips(t, F, STRIPS);
    yield* mall(t, F, R, AEON, ['hallPoster0', 'hallPoster1', 'hallPoster2']);
    // The signs, and the green lamps over the ways out
    for (const { at: [u, v], walks: turn, front, back } of SIGNS) hanging(t, F, R, { u, v, turn, ...SIGN, front, back, rod: 0.055 });
    yield;
    for (const [u, v, turn] of [[51, -1, N], [48, 8.6, N], [35.5, 30.5, E], [41, -21.5, W], [-32.5, -24, W], [-14, 9.8, N], [14, 1, N]]) exitLamp(t, F, R, { u, v, turn });
  },
};
