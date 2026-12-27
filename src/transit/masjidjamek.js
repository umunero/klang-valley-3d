// Masjid Jamek: the way on foot between the Kelana Jaya Line below the ground and the raised platforms of the
// Ampang and Sri Petaling Lines, all behind the gates. As in reality the two raised platforms have a hall of
// their own each: platform 2 is reached over the plaza on the north side of Jalan Tun Perak, platform 1
// through the passage below the street. Where that is known from: docs/how-to-travel.md.
//
// Every place is [station, u, v, y]: station 0 is the Kelana Jaya Line and 1 the other, u and v are station
// coordinates (see shared/station.js), y is the height in the world.

import { FLOOR, LANE, RUN, STEPS, exitShape } from '../../shared/station.js';

export const SPOT = {
  esc: { foot: 17.5, head: 8.4, half: 1.1, gap: 15.2 }, // the escalators up from the platform, on both sides of the middle
  hall: { u0: -30, u1: 19, v0: -20, v1: 6, high: 3.2 }, // the level above the platform
  out: { foot: 6, head: 15.1, v: -12, half: 1.15 }, // from there to the street
  up: { v: -10.2, half: 2.6, gap: -39.5 }, // long escalators to the plaza
  tunnel: { v: -17, half: 2.2, end: -92.9, high: 3 },
  plaza: { y: 37.3, u0: -12, u1: 0.95, v0: -44.6, high: 5.4 },
  steps: { u: -1.4, half: 2 }, // from the plaza to the hall of platform 2
  lobby: { u0: -14.4, u1: -5.6, v0: 10.9, v1: 15.6, high: 3 }, // at the end of the passage
  land: { y: 35.3, u0: -34.6, v0: 8.25, high: 3.4 }, // half way up to platform 1
  turn: 10.85, // between the two stairs there
  door: { u0: -18.4, u1: -14.9 }, // into the hall of platform 1
  shell: -24.5, // so far the house over the first stairs reaches: a footpath passes beside it
};

// Heights and lengths that follow from the two stations.
export function measure([k, a], [, L]) {
  const { esc, hall, up, plaza, lobby, land, steps, turn } = SPOT;
  const low = k.y + FLOOR, b1 = low + (esc.foot - esc.head) / RUN, top = a.y + L.hall.y, high = a.y + FLOOR;
  return {
    low, b1, top, high,
    upHead: hall.u0 - (plaza.y - b1) * RUN,
    stepsFoot: L.v0 - (top - plaza.y) * RUN,
    s1Head: lobby.u0 - (land.y - b1) * RUN,
    s2Head: lobby.u0 - (land.y - b1) * RUN + (top - land.y) * RUN,
    s1: { v: (turn + lobby.v1) / 2, half: (lobby.v1 - turn) / 2 },
    s2: { v: (land.v0 + turn) / 2, half: (turn - land.v0) / 2 },
    steps, L,
  };
}

function build(stations, layouts) {
  const [, a] = stations, L = layouts[1], m = measure(stations, layouts);
  const { esc, hall, out, up, tunnel, plaza, steps, lobby, land, turn, door } = SPOT;
  const { low, b1, top, high } = m;
  const s2 = L.stairs.find((q) => q.platform === 0 && q.u0 > 0), s1 = L.stairs.find((q) => q.platform === 1 && q.u0 > 0);
  const foot = s2.u0 - 1.3, head = s2.u1 + 0.9, on2 = s2.v + STEPS, on1 = s1.v + STEPS;
  // On wide stairs, between their two escalators, one walks beside the handrail in the middle.
  const beside = (half) => (half - 1.28) / 2;
  const upV = up.v + beside(up.half), s1V = m.s1.v - beside(m.s1.half), stepsU = steps.u - beside(steps.half);
  // On narrow ones the steps lie beside the only escalator.
  const s2V = m.s2.v - 0.59, outV = out.v - 0.59;

  // Along both sides of the lower platform, past benches and columns
  const row = (v) => [-42, -33, -24, 24, 33, 42].map((u) => [`p${u} ${v}`, [0, u, v, low]]), rows = [...row(-3), ...row(3)];

  // The ways from the two halls to the street, as in Stations.way().
  const streets = {};
  a.exits.forEach((e, i) => {
    const wall = e.side > 0 ? L.v1 : L.v0, gate = e.u + 0.75, { start, corner, top: edge, step } = exitShape(L, e, 7);
    const pts = [[edge[0] - step[1] * STEPS, edge[1] + step[0] * STEPS], [...corner], [...start], [gate, wall - e.side * 1.2, 0.35], [gate, wall - e.side * 3.7, 0.35], [gate, wall - e.side * 4]];
    pts.forEach(([u, v, near], n) => (streets[`x${i}${n}`] = [1, u, v, top, near]));
  });

  const points = {
    w0: [0, -esc.foot - 1.7, 0, low], w1: [0, -esc.head + 1.2, 0, b1], // before the west escalators, on the platform and in the hall
    e0: [0, esc.foot + 1.7, 0, low], e1: [0, esc.head - 1.2, 0, b1],
    // One goes up, the other one down. From the rooms one gets there only past the points before them.
    ...Object.fromEntries([['w', -1], ['e', 1]].flatMap(([id, s]) => [['up', LANE], ['down', -LANE]].flatMap(([way, v]) => [
      [`${id}0${way}`, [0, s * (esc.foot + 0.4), v, low]], [`${id}1${way}`, [0, s * (esc.head - 0.4), v, b1]],
    ]))),
    wm: [0, -7, -5, b1], em: [0, 7, -5, b1],
    of: [0, out.foot - 1.6, outV, b1], oh: [0, out.foot + 4.5, outV, b1 + 4.5 / RUN],
    uf: [0, hall.u0 + 1.4, upV, b1], uh: [0, m.upHead - 1.5, upV, plaza.y],
    tf: [0, hall.u0 + 1.4, tunnel.v, b1], te: [1, -8.7, s1V, b1], // the end of the passage is in the lobby, where they turn
    pf: [1, stepsU, m.stepsFoot - 1.4, plaza.y], ph: [1, stepsU, on2, top],
    nw: [1, -foot, on2, top], ne: [1, foot, on2, top], n: [1, foot + 0.4, -4.3, top],
    aw: [1, -head, on2, high], ae: [1, head, on2, high],
    lf: [1, lobby.u0 + 1.2, s1V, b1], lh: [1, m.s1Head - 1.5, s1V, land.y],
    gf: [1, m.s1Head - 1.5, s2V, land.y], gh: [1, m.s2Head + 1.6, s2V, top], gx: [1, (door.u0 + door.u1) / 2, m.s2.v, top],
    gd: [1, (door.u0 + door.u1) / 2, L.v1 - 1.2, top], g: [1, (door.u0 + door.u1) / 2, 3.4, top],
    sm: [1, -foot, 3.4, top], se: [1, foot, 3.4, top],
    // Beside the stairs and railings, for people who come from there
    wn: [0, -esc.foot - 2, -3, low], ws: [0, -esc.foot - 2, 3, low], en: [0, esc.foot + 2, -3, low], es: [0, esc.foot + 2, 3, low],
    k0: [0, -7, -3, low], k1: [0, -7, 3, low], k2: [0, 7, -3, low], k3: [0, 7, 3, low],
    hw: [0, -6.6, 3.5, b1], he: [0, 6.6, 3.5, b1], hs: [0, 4, -16.5, b1], hn: [0, 17, -8.5, b1],
    pb: [1, -7.7, -40, plaza.y], pc: [1, -7.6, -30.6, plaza.y], xn: [1, 19.6, -4.2, top], xs: [1, 19.6, 3.8, top],
    nl: [1, -foot, -4.3, top], a0: [1, -head - 1, s2.v + 2.2, high], a1: [1, head + 1, s2.v + 2.2, high], b0: [1, -head - 1, s1.v - 2.2, high], b1: [1, head + 1, s1.v - 2.2, high],
    sw1: [1, -foot, on1, top], se1: [1, foot, on1, top],
    bw: [1, -head, on1, high], be: [1, head, on1, high],
    h0: [1, -16, -4.3, top], h1: [1, 15.3, -4.3, top], h2: [1, 16.75, -4.3, top], h3: [1, 15.3, 3.6, top], h4: [1, 16.75, 3.6, top],
    am: [1, 0, s2.v + 2.2, high], bm: [1, 0, s1.v - 2.2, high],
    ...Object.fromEntries(rows),
    ...streets,
  };

  const chain = (i) => [0, 1, 2, 3, 4, 5].map((n) => `x${i}${n}`);
  const north = a.exits.findIndex((e) => e.side < 0), south = a.exits.findIndex((e) => e.side > 0);
  const links = [
    ['w1', 'wm', 'em', 'e1', 'wm'], ['wm', 'uf', 'uh', 'pf', 'ph'], ['wm', 'tf', 'te', 'lf', 'lh', 'gf', 'gh', 'gx', 'gd', 'g', 'sm', 'se'], ['uf', 'tf'],
    ['em', 'of', 'oh'], ['wm', 'of'], ['ph', 'nw', 'aw'], ['ph', 'ne', 'ae'], ['ph', 'n', 'ne'], ['sm', 'sw1', 'bw'], ['se', 'se1', 'be'],
    ['k0', 'wn', 'w0', 'ws', 'k1'], ['k2', 'en', 'e0', 'es', 'k3'], ['hw', 'wm'], ['he', 'em'], ['hs', 'of'], ['hs', 'tf'], ['hn', 'em'], ['nl', 'nw'], ['pb', 'pc', 'uh'], ['pc', 'pf'], ['xn', 'n'], ['xs', 'se'], ['am', 'a0', 'aw'], ['am', 'a1', 'ae'], ['bm', 'b0', 'bw'], ['bm', 'b1', 'be'],
    ['h0', 'nl'], ['h2', 'h1', 'n'], ['h4', 'h3', 'se'], ...[['-24', 'wn', 'ws'], ['24', 'en', 'es']].flatMap(([u, a, c]) => [[`p${u} -3`, a], [`p${u} 3`, c]]),
    ...[-3, 3].flatMap((v) => [[`p-42 ${v}`, `p-33 ${v}`, `p-24 ${v}`], [`p42 ${v}`, `p33 ${v}`, `p24 ${v}`]]),
    [...chain(north), 'n'], [...chain(south), 'se'],
  ];
  const oneWay = ['w', 'e'].flatMap((id) => [[`${id}0`, `${id}0up`, `${id}1up`, `${id}1`], [`${id}1`, `${id}1down`, `${id}0down`, `${id}0`]]);

  // The parts: f is the station whose coordinates count, at the points somebody there can walk to. shaft: stairs without
  // a ceiling of their own, open up to that of the room above. cap: here their ceiling ends and that of the room above
  // begins. rail: stairs with a handrail in the middle, or two escalators side by side. split: with a handrail.
  const W = 0.4;
  const flight = (id, f, u0, u1, v0, v1, y, y2, footAt, headAt, high, at, more) => ({ id, f, u0, u1, v0, v1, y, y2, foot: footAt, head: headAt, high, at, ...more });
  const moving = (id) => [`${id}0`, `${id}1`, `${id}0up`, `${id}1up`, `${id}0down`, `${id}1down`];
  const parts = [
    // Stairs come before the rooms at their ends, where they begin.
    flight('escalator', 0, -esc.foot, -esc.head, -esc.half, esc.half, low, b1, -esc.foot, -esc.head, 3.2, moving('w'), { deep: true, shaft: true, rail: true }),
    flight('escalator', 0, esc.head, esc.foot, -esc.half, esc.half, low, b1, esc.foot, esc.head, 3.2, moving('e'), { deep: true, shaft: true, rail: true }),
    { id: 'platformK', f: 0, u0: -44, u1: 44, v0: -6.5, v1: 6.5, y: low, high: 3.9, deep: true, at: ['w0', 'e0', 'wn', 'ws', 'en', 'es', 'k0', 'k1', 'k2', 'k3', ...rows.map((r) => r[0])], platform: 0 },
    flight('out', 0, out.foot, out.head, out.v - out.half, out.v + out.half, b1, b1 + (out.head - out.foot) / RUN, out.foot, out.head, 2.8, ['of', 'oh'], { deep: true }),
    { id: 'hall', f: 0, ...hall, y: b1, deep: true, at: ['w1', 'e1', 'wm', 'em', 'uf', 'tf', 'of', 'hw', 'he', 'hs', 'hn'], sees: [[hall.u0, up.v, 11]] },
    flight('up', 0, m.upHead, hall.u0, up.v - up.half, up.v + up.half, b1, plaza.y, hall.u0, m.upHead, 3.1, ['uf', 'uh'], { deep: true, rail: true, split: true, top: plaza.y - 2.6, cap: plaza.y }),
    { id: 'tunnel', f: 0, u0: tunnel.end - W, u1: hall.u0, v0: tunnel.v - tunnel.half, v1: tunnel.v + tunnel.half, y: b1, high: tunnel.high, deep: true, at: ['tf', 'te'] },
    { id: 'lobby', f: 1, ...lobby, y: b1, deep: true, at: ['te', 'lf'], sees: [[lobby.u0, m.s1.v, 5]] },
    flight('up1', 1, m.s1Head, lobby.u0, turn, lobby.v1, b1, land.y, lobby.u0, m.s1Head, 3.1, ['lf', 'lh'], { deep: true, rail: true, split: true, top: land.y - 1.2 }),
    { id: 'landing', f: 1, u0: land.u0, u1: m.s1Head, v0: land.v0, v1: lobby.v1, y: land.y, high: land.high, hole: true, at: ['lh', 'gf'], max: 2.8 },
    flight('up2', 1, m.s1Head, m.s2Head, land.v0, turn, land.y, top, m.s1Head, m.s2Head, 3.1, ['gf', 'gh'], { hole: true, max: 2.8 }), // from its first steps one sees down the other stairs
    { id: 'gallery', f: 1, u0: m.s2Head, u1: door.u1 + 0.6, v0: L.v1, v1: turn, y: top, high: 3.1, at: ['gh', 'gx', 'gd'], max: 2.8 },
    { id: 'plaza', f: 1, ...plaza, v1: m.stepsFoot, hole: true, at: ['uh', 'pf', 'pb', 'pc'], max: 5 },
    flight('steps', 1, steps.u - steps.half, steps.u + steps.half, m.stepsFoot, L.v0, plaza.y, top, m.stepsFoot, L.v0, 3.1, ['pf', 'ph'], { along: 'v', hole: true, rail: true, split: true }),
    ...[-1, 1].flatMap((s) => [
      flight('stairs2', 1, Math.min(s * s2.u0, s * s2.u1), Math.max(s * s2.u0, s * s2.u1), s2.v - 1.3, s2.v + 1.3, top, high, s * s2.u0, s * s2.u1, 3.3, s < 0 ? ['nw', 'aw'] : ['ne', 'ae'], { shaft: true }),
      flight('stairs1', 1, Math.min(s * s1.u0, s * s1.u1), Math.max(s * s1.u0, s * s1.u1), s1.v - 1.3, s1.v + 1.3, top, high, s * s1.u0, s * s1.u1, 3.3, s < 0 ? ['sw1', 'bw'] : ['se1', 'be'], { shaft: true }),
    ]),
    { id: 'hall2', f: 1, u0: -L.hall.u, u1: L.hall.u, v0: L.v0, v1: 0, y: top, high: 3.35, at: ['ph', 'n', 'nl', 'xn', 'h0', 'h1', 'h2', 'nw', 'ne', `x${north}3`, `x${north}4`, `x${north}5`], max: 3.2, side: 0 },
    { id: 'hall1', f: 1, u0: -L.hall.u, u1: L.hall.u, v0: 0, v1: L.v1, y: top, high: 3.35, at: ['gd', 'g', 'sm', 'se', 'xs', 'h3', 'h4', 'sw1', 'se1', `x${south}3`, `x${south}4`, `x${south}5`], max: 3.2, side: 1 },
    { id: 'platform2', f: 1, u0: -L.long - 5, u1: L.long + 5, v0: L.v0 - 1, v1: L.platforms[0].b(0) + 1.5, y: high, high: 3.35, at: ['aw', 'ae', 'a0', 'a1', 'am'], platform: 0, max: 3.8 },
    { id: 'platform1', f: 1, u0: -L.long - 5, u1: L.long + 5, v0: L.platforms[1].a(0) - 1.5, v1: L.v1 + 1, y: high, high: 3.35, at: ['bw', 'be', 'b0', 'b1', 'bm'], platform: 1, max: 3.8 },
  ];
  for (const p of parts) p.y2 !== undefined && (p.along ??= 'u');

  // The signs. face: which way people walk who read the front. front and back: the goals on the two sides, on the
  // platforms also trains, with the side of their track. A sign on a wall has only a front, and from is the point
  // where people turn who read it. over: how high its upper edge is, where another board hangs below it. strip: it is on the frame
  // over a door, and so high is the ceiling before it.
  const signs = [];
  const NARROW = ['tunnel', 'gallery', 'hall2', 'hall1', 'platform1', 'platform2', 'landing'];
  const put = (part, f, u, v, floor, face, show, more) => signs.push({ part, f, u, v, floor, face, show, lines: show.length, wide: NARROW.includes(part) ? 2.3 : 2.9, ...more });
  const hang = (part, f, u, v, floor, [a, c], front, back, [from, turn] = [], more) => {
    const lines = Math.max(front.length, back.length);
    put(part, f, u, v, floor, [a, c], front, { lines, from, ...more });
    put(part, f, u, v, floor, [-a, -c], back, { lines, from: turn, back: true, ...more });
  };
  const wall = (part, f, u, v, floor, face, from, ...show) => put(part, f, u, v, floor, face, show, { from, flat: true });
  const W1 = [-1, 0], E1 = [1, 0], N1 = [0, -1], S1 = [0, 1];
  // For people who walk along u (s): is a track with higher or lower v (k) to their right or left?
  const hand = (s, k) => (s * k > 0 ? 'right' : 'left');
  for (const s of [-1, 1]) {
    for (const k of [-1, 1]) {
      hang('platformK', 0, s * 6.4, k * 3.3, low, [s, 0], ['both'], [[k < 0 ? 'gombak' : 'putra', hand(-s, k)]]);
      hang('platformK', 0, s * 17, k * 3.3, low, [s, 0], ['both'], ['both'], [], { over: 3.36 });
    }
    hang('platformK', 0, s * (esc.foot + 0.5), 0, low, [-s, 0], ['both', 'out'], [['gombak', hand(s, -1)], ['putra', hand(s, 1)]]);
    hang('hall', 0, s * 8, 0, b1, [s, 0], ['kelana'], ['both']);
    wall('hall', 0, s * 7.2, hall.v1 - 0.1, b1, S1, s < 0 ? 'w1' : 'e1', 'kelana');
  }
  hang('hall', 0, 0, -1, b1, E1, ['ampang', 'sentul'], ['ampang', 'sentul'], ['w1', 'e1']);
  for (const [u, v] of [[-7.2, -3.4], [-13.5, -5.5]]) hang('hall', 0, u, v, b1, W1, ['ampang', 'sentul'], ['kelana', 'out']);
  // Over each of the two ways that part there one of its own, turned to face those who walk on it.
  for (const [goal, id] of [['ampang', 'uf'], ['sentul', 'tf']]) {
    const [, u0, v0] = points.wm, [, u1, v1] = points[id], long = Math.hypot(u1 - u0, v1 - v0);
    hang('hall', 0, u0 + (u1 - u0) * 0.63, v0 + (v1 - v0) * 0.63, b1, [(u1 - u0) / long, (v1 - v0) / long], [goal], ['kelana', 'out']);
  }
  hang('hall', 0, hall.u0 + 0.5, up.v, b1, W1, ['ampang'], ['kelana', 'sentul']);
  hang('hall', 0, 4.8, out.v, b1, E1, ['out'], ['kelana', 'both']);
  for (const u of [-50, -70, tunnel.end + 2.4]) hang('tunnel', 0, u, tunnel.v, b1, W1, ['sentul'], ['kelana']);
  hang('tunnel', 0, hall.u0 - 0.9, tunnel.v, b1, W1, ['sentul'], ['kelana', 'ampang']); // in the hall the frame of the door would hide half of it
  hang('lobby', 1, lobby.u0 + 0.5, m.s1.v, b1, W1, ['sentul'], ['kelana']);
  wall('lobby', 1, lobby.u1 - 0.1, m.s1.v, b1, E1, 'te', 'kelana');
  wall('lobby', 1, -8.9, lobby.v1 - 0.1, b1, S1, 'te', 'sentul');
  hang('landing', 1, m.s1Head - 0.32, m.s1.v, land.y, W1, ['sentul'], ['kelana']);
  hang('landing', 1, m.s1Head - 0.32, m.s2.v, land.y, W1, ['kelana'], ['sentul']);
  wall('landing', 1, (land.u0 + m.s1Head) / 2, land.v0 + 0.1, land.y, N1, 'gf', 'sentul');
  wall('landing', 1, (land.u0 + m.s1Head) / 2, lobby.v1 - 0.1, land.y, S1, 'lh', 'kelana');
  hang('gallery', 1, m.s2Head + 0.3, m.s2.v, top, W1, ['kelana'], ['sentul']);
  wall('gallery', 1, door.u1 + 0.5, m.s2.v, top, E1, 'gx', 'sentul');
  const gate = (door.u0 + door.u1) / 2;
  wall('gallery', 1, gate, turn - 0.1, top, S1, 'gx', 'kelana');
  wall('hall1', 1, gate, L.v1 - 0.25, top, S1, 'gd', 'kelana');
  wall('hall1', 1, gate, 0.1, top, N1, 'g', 'sentul');
  hang('hall1', 1, -14.6, 2.6, top, W1, ['kelana'], ['sentul']);
  hang('hall1', 1, -7.5, 2.5, top, W1, ['kelana'], ['sentul']);
  wall('hall1', 1, -foot, 0.1, top, N1, 'sm', 'kelana');
  wall('hall1', 1, -2, L.v1 - 0.16, top, S1, 'sw1', 'sentul');
  hang('plaza', 0, m.upHead + 0.8, up.v, plaza.y, W1, ['ampang'], ['kelana']);
  hang('plaza', 1, -2.6, -27.6, plaza.y, S1, ['ampang'], ['kelana']);
  hang('plaza', 1, steps.u, m.stepsFoot - 0.7, plaza.y, S1, ['ampang'], ['kelana']);
  // Over the door on both sides: one board that hangs in the hall would be hidden behind the frame for those who come up
  put('hall2', 1, steps.u, L.v0 - 0.02, top, S1, ['ampang'], { flat: true, strip: 3.1 });
  put('hall2', 1, steps.u, L.v0 + 0.14, top, N1, ['kelana'], { flat: true, strip: 3.35 });
  wall('hall2', 1, steps.u, -0.1, top, S1, 'ph', 'ampang');
  // From the street: on the wall opposite the gates, and before the stairs
  wall('hall2', 1, 16.3, -0.1, top, S1, `x${north}5`, 'ampang', 'kelana');
  wall('hall1', 1, 16.3, 0.1, top, N1, `x${south}5`, 'sentul', 'kelana');
  hang('hall2', 1, 5.2, -3, top, W1, ['ampang', 'kelana'], [`x${north}`]);
  hang('hall1', 1, 5.2, 2.6, top, W1, ['sentul', 'kelana'], [`x${south}`]);
  for (const s of [-1, 1]) {
    hang('hall2', 1, s * (s2.u0 - 0.6), s2.v, top, [s, 0], ['ampang'], ['kelana', `x${north}`]);
    hang('hall1', 1, s * (s1.u0 - 0.6), s1.v, top, [s, 0], ['sentul'], ['kelana', `x${south}`]);
    // On the raised platforms: down to the other line and the street on one side, the trains on the other.
    for (const [part, goal, exit, v, k] of [['platform2', 'ampang', `x${north}`, s2.v, 1], ['platform1', 'sentul', `x${south}`, s1.v, -1]]) {
      const train = [goal, hand(s, k)], edge = L.platforms[k > 0 ? 0 : 1][k > 0 ? 'b' : 'a'];
      hang(part, 1, s * (s2.u1 + 0.3), v, high, [-s, 0], ['kelana', exit], [train]);
      hang(part, 1, s * 30, v + k * 1.3, high, [-s, 0], ['kelana'], [train]);
      hang(part, 1, s * 13, edge(s * 13) - k * 1.35, high, [s, 0], ['kelana'], [[goal, hand(-s, k)]]); // just before the head of the stairs
    }
  }
  return { parts, points, links, oneWay, signs };
}

const AMPANG = {
  platformK: 'Go up the escalator. Follow number 3 or 4', escalator: 'Go up the escalator. Follow number 3 or 4',
  hall: 'Stay inside the gates. Follow the sign to platform 2', up: 'Go up to the plaza', plaza: 'Go up the stairs to platform 2', steps: 'Go up the stairs to platform 2',
  tunnel: 'Go back through the passage, then follow the sign to platform 2', lobby: 'Go back through the passage, then follow the sign to platform 2',
  up1: 'Go down and back through the passage, to platform 2', landing: 'Go down and back through the passage, to platform 2', up2: 'Go down and back through the passage, to platform 2', gallery: 'Go down and back through the passage, to platform 2',
  hall1: 'Platform 2 is across the street. Go down and through the passage', stairs1: 'Platform 2 is across the street. Go down and through the passage', platform1: 'Platform 2 is across the street. Go down and through the passage',
  hall2: 'Go up to platform 2: {train}', stairs2: 'Go up to platform 2: {train}', platform2: 'Go up to platform 2: {train}', out: 'Stay inside the gates. Follow the sign to platform 2',
};
const SENTUL = {
  platformK: AMPANG.platformK, escalator: AMPANG.escalator,
  hall: 'Stay inside the gates. Follow the sign to platform 1', tunnel: 'Go through the passage under the street', lobby: 'Go up the stairs to platform 1',
  up1: 'Go up the stairs to platform 1', landing: 'Go up the stairs to platform 1', up2: 'Go up the stairs to platform 1', gallery: 'Go up to platform 1: {train}',
  hall1: 'Go up to platform 1: {train}', stairs1: 'Go up to platform 1: {train}', platform1: 'Go up to platform 1: {train}',
  up: 'Go down. Platform 1 is on the other side of the street', plaza: 'Go down. Platform 1 is on the other side of the street', steps: 'Go down. Platform 1 is on the other side of the street',
  hall2: 'Go down. Platform 1 is on the other side of the street', stairs2: 'Go down. Platform 1 is on the other side of the street', platform2: 'Go down. Platform 1 is on the other side of the street', out: 'Stay inside the gates. Follow the sign to platform 1',
};
const KELANA = {
  platform2: 'Go down the stairs. Follow number 5', stairs2: 'Go down the stairs. Follow number 5', hall2: 'Stay inside the gates. Go down to the plaza, follow number 5', steps: 'Stay inside the gates. Go down to the plaza, follow number 5',
  plaza: 'Go down the long escalator, follow number 5', up: 'Go down the long escalator, follow number 5',
  platform1: 'Go down the stairs. Follow number 5', stairs1: 'Go down the stairs. Follow number 5', hall1: 'Stay inside the gates. Go down to the passage, follow number 5',
  gallery: 'Stay inside the gates. Go down to the passage, follow number 5', up2: 'Stay inside the gates. Go down to the passage, follow number 5', landing: 'Stay inside the gates. Go down to the passage, follow number 5', up1: 'Stay inside the gates. Go down to the passage, follow number 5',
  lobby: 'Go through the passage under the street', tunnel: 'Go through the passage under the street',
  hall: 'Go down to the platform: {train}', escalator: 'Go down to the platform: {train}', platformK: 'Go down to the platform: {train}', out: 'Go down to the platform: {train}',
};

export const MASJID_JAMEK = {
  split: true, // each of the two raised platforms has a hall of its own
  codes: ['KJ13', 'AG7'],
  build,
  // Openings in the walls of the raised hall: [side, from, to].
  doors: [[-1, SPOT.steps.u - SPOT.steps.half, SPOT.steps.u + SPOT.steps.half], [1, SPOT.door.u0, SPOT.door.u1]],
  // Where the ways end. both: either raised platform. x0, x1: the exits of the raised station.
  goals: { kelana: ['w0', 'e0'], ampang: ['aw', 'ae'], sentul: ['bw', 'be'], both: ['wm'], out: ['oh'], x0: ['x00'], x1: ['x10'] },
  // Where the way to a goal goes on for people who come from the street, or skip the walk.
  starts: { both: 'of', ampang: 'ph', sentul: 'g' },
  platforms: [['kelana'], ['ampang', 'sentul']],
  numbers: [[1, 2], [2, 1]], // of the platforms, for each station and direction of travel
  words: { ampang: AMPANG, sentul: SENTUL, kelana: KELANA },
  // What the signs say.
  boards: {
    both: { lines: [3, 4], title: 'Ampang & Sri Petaling Line', text: 'Laluan Ampang & Sri Petaling' },
    ampang: { lines: [3, 4], title: 'Platform 2', text: 'Ampang  ·  Putra Heights' },
    sentul: { lines: [3, 4], title: 'Platform 1', text: 'Sentul Timur' },
    kelana: { lines: [5], title: 'Kelana Jaya Line', text: 'Gombak  ·  Putra Heights' },
    gombak: { lines: [5], title: 'Platform 1', text: 'Gombak' },
    putra: { lines: [5], title: 'Platform 2', text: 'Putra Heights' },
    out: { lines: [], title: 'Keluar', text: 'Exit' },
    x0: { exit: 'C', lines: [], title: 'Keluar', text: 'Exit' },
    x1: { exit: 'B', lines: [], title: 'Keluar', text: 'Exit' },
  },
};
