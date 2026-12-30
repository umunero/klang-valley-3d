// Takes a car apart: which of its parts goes where, in what order, and what it is called. For the page that shows one car, see dev/yard.js. No three.js here, so that tests can read it.
//
//   const list = partsOf('saga', 'engine', shape);     'car': all of it, 'engine': the engine alone, only for a car whose engine has parts
//   takeApart(car.apart, list, 0.5, true);             half way. alone: nothing else is shown
//
// The body is lifted off, and what is inside stays where it is, so that one sees it from all sides.

import { ALL, BONE, LOOSE } from './carparts.js';
import { KNOWN } from './carshapes.js';

const { body, wheel, steering, driver, door, glass, bonnet, lid, wiper, blade, flap, prop, mirror } = BONE, L = LOOSE;

// parts: those on the right side or in the middle, left: those on the left, which go the other way. way: metres to the front, up and to the right. from, to: when it goes, of the whole way from 0 to 1.
const item = (name, parts, way, from = 0, to = 1, left = []) => ({ name, parts, left, way, from, to });

const UP = 1.42; // so far the body of the Saga goes up
const ENGINE = [
  item('Air filter lid', [L.lid], [-0.32, 0.6, 0], 0, 0.45),
  item('Air filter', [L.paper], [-0.32, 0.49, 0], 0.04, 0.5),
  item('Air filter case', [L.pan], [-0.32, 0.36, 0], 0.08, 0.55),
  item('Air pipe', [L.duct], [0.12, 0.3, -0.42], 0, 0.45),
  item('Valve cover', [L.cover], [0, 0.64, 0], 0.2, 0.75),
  item('Camshaft and rockers', [L.camshaft], [0, 0.54, 0], 0.27, 0.82),
  item('Cylinder head', [L.head], [0, 0.4, 0], 0.34, 0.9),
  item('Pistons', [L.pistons], [0, 0.28, 0], 0.45, 1),
  item('Engine block', [L.block], [0, 0, 0]),
  item('Carburettor and inlet', [L.intake], [-0.32, 0.12, 0], 0.25, 0.75),
  item('Exhaust', [L.exhaust], [0.3, -0.12, -0.06], 0.25, 0.75),
  item('Distributor and leads', [L.ignition], [0.1, 0.24, 0.24], 0.15, 0.65),
  item('Clutch', [L.clutch], [0, 0, 0.15], 0.45, 0.95),
  item('Gearbox and starter', [L.gearbox], [0, 0, 0.32], 0.35, 0.9),
  item('Toothed belt', [L.belt], [0, 0, -0.13], 0.4, 0.95),
  item('Belt cover', [L.timing], [0, 0, -0.27], 0.3, 0.85),
  item('Dynamo and its belt', [L.dynamo], [0.05, -0.04, -0.46], 0.25, 0.8),
  item('Engine mounting', [L.mount], [0, 0.2, -0.32], 0.15, 0.65),
  item('Fan', [L.fan], [0.42, -0.2, 0.1], 0.1, 0.6),
  item('Radiator', [L.radiator], [0.6, -0.22, 0.1], 0.06, 0.55),
  item('Hoses', [L.hoses], [-0.1, 0.64, 0.4], 0, 0.45),
  item('Battery', [L.battery], [0, 0.12, 0.52], 0.06, 0.55),
  item('Water tank', [L.tank], [0, 0.08, 0.72], 0.03, 0.5),
  item('Brake servo', [L.brake], [-0.36, 0.05, 0.24], 0.06, 0.55),
  item('Oil tank for the steering', [L.steering], [0.06, 0.1, -0.5], 0.03, 0.5),
];
const inEngine = ENGINE.flatMap(({ parts }) => parts);

const doors = (out, high, right = [], left = []) => [
  item('Doors', [door, door + 2, ...right], [0, 0, out], 0.1, 0.6, [door + 1, door + 3, ...left]),
  item('Door windows', [glass, glass + 2], [0, high, out], 0.1, 0.8, [glass + 1, glass + 3]),
  item('Door mirrors', [mirror], [0.16, 0.06, out + 0.12], 0.1, 0.7, [mirror + 1]),
];
const wheels = item('Wheels', [wheel, wheel + 2], [0, 0, 0.42], 0.2, 0.7, [wheel + 1, wheel + 3]);

const SAGA = [
  item('Body', [body, prop, L.strap], [0, UP, 0], 0.15, 1),
  item('Bonnet', [bonnet], [0.42, UP + 0.3, 0], 0, 0.95),
  item('Boot lid', [lid], [-0.42, UP + 0.3, 0], 0, 0.95),
  ...doors(0.9, 0.36, [L.crankRight], [L.crankLeft]),
  wheels,
  item('Windscreen', [L.windscreen], [0.26, UP + 0.4, 0], 0.05, 1),
  item('Rear window', [L.rearWindow], [-0.26, UP + 0.4, 0], 0.05, 1),
  item('Front lamps', [L.lamps], [0.3, UP, 0], 0.15, 1),
  item('Tail lamps', [L.tailLamps], [-0.3, UP, 0], 0.15, 1),
  item('Wipers', [wiper, wiper + 1, blade, blade + 1], [0.36, UP + 0.24, 0], 0.05, 1),
  item('Petrol flap', [flap], [0, UP, 0.24], 0.15, 1),
  item('Front seats', [L.seatRight], [0, 0, 0.06], 0.5, 1, [L.seatLeft]),
  item('Back seat', [L.bench], [-0.3, 0, 0], 0.5, 1),
  item('Lining of the boot', [L.boot], [-0.4, 0, 0], 0.5, 1),
  item('Dashboard', [L.dash], [0.1, 0.06, 0], 0.5, 1),
  item('Steering wheel', [steering], [-0.1, 0.24, 0], 0.5, 1),
  item('Gear lever and hand brake', [L.console], [0, 0, 0], 0.5, 1),
  item('Engine', inEngine, [0.5, 0, 0], 0.3, 0.9),
];

// All others keep what is inside: their seats and their engine belong to the body.
const plain = (id) => {
  const { opens, bed, coupe } = KNOWN[id], hatch = !!opens.hatch;
  return [
    item('Body', [body, prop, steering, L.console], [0, 0, 0]),
    item(opens.small ? 'Front lid' : 'Bonnet', [bonnet], [0.3, 0.5, 0], 0, 0.7),
    item(hatch || bed ? 'Tailgate' : 'Boot lid', [lid], hatch || bed ? [-0.62, 0.12, 0] : [-0.3, 0.5, 0], 0, 0.7),
    ...(coupe ? [item('Doors', [door], [0, 0, 0.75], 0.1, 0.6, [door + 1]), item('Door windows', [glass], [0, 0.36, 0.75], 0.1, 0.8, [glass + 1]), item('Door mirrors', [mirror], [0.16, 0.06, 0.87], 0.1, 0.7, [mirror + 1])] : doors(0.75, 0.36)),
    { ...wheels, way: [0, 0, 0.5] },
    item('Windscreen', [L.windscreen], [0.26, 0.42, 0], 0.2, 0.9),
    item('Rear window', [L.rearWindow], hatch ? [-0.62, 0.12, 0] : [-0.26, 0.42, 0], 0.2, 0.9),
    item('Front lamps', [L.lamps], [0.34, 0, 0], 0.3, 0.9),
    item('Tail lamps', [L.tailLamps], [-0.34, 0, 0], 0.3, 0.9),
    item('Wipers', [wiper, wiper + 1], [0.4, 0.62, 0], 0, 0.8),
    item('Petrol flap', [flap], [0, 0, 0.24], 0.2, 0.7),
  ];
};

export const hasEngine = (id) => id === 'saga'; // whose engine comes apart too
// shape: from movingShape(). Not every car has everything: the rear window of some goes with the tailgate. And the petrol flap may be on the left, then it goes there.
export function partsOf(id, mode, { solid, glass: panes, joints }) {
  const there = new Set();
  for (const { more } of [solid, panes]) for (let i = 3; i < more.length; i += 4) there.add(Math.round(more[i]));
  return (mode === 'engine' ? ENGINE : id === 'saga' ? SAGA : plain(id)).filter(({ parts, left }) => [...parts, ...left].some((part) => there.has(part)))
    .map((q) => (q.parts[0] === flap && joints.flap.side < 0 ? { ...q, parts: [], left: [flap] } : q));
}

const LIFT = 0.3; // the engine alone also comes up from the ground a little
const eased = (t) => { const v = t < 0 ? 0 : t > 1 ? 1 : t; return v * v * (3 - 2 * v); };

// out: four numbers for each part, see uApart in movingcar.js. far: 0 whole to 1 apart. pick: the thing in the list that is shown in another colour. It makes nothing new, it runs at every picture.
export function takeApart(out, list, far, alone = false, pick = -1) {
  for (let i = 0; i < ALL; i++) { out[i * 4] = out[i * 4 + 1] = out[i * 4 + 2] = 0; out[i * 4 + 3] = alone ? 0 : 1; }
  const lift = alone ? LIFT * eased(far * 2) : 0;
  for (let n = 0; n < list.length; n++) {
    const { parts, left, way, from, to } = list[n], t = eased((far - from) / (to - from));
    for (let k = 0; k < parts.length + left.length; k++) {
      const o = (k < parts.length ? parts[k] : left[k - parts.length]) * 4;
      out[o] = way[0] * t;
      out[o + 1] = way[1] * t + lift;
      out[o + 2] = way[2] * t * (k < parts.length ? 1 : -1);
      out[o + 3] = n === pick ? 2 : 1;
    }
  }
  if (list.length && far > 0) out[driver * 4 + 3] = 0; // nobody sits in it
  return out;
}

// Where the number of each thing in a list stands while the car is whole: the corner that is nearest to its middle, so that it is on the thing and not beside a bent hose. Of a pair the right one, of the body the roof.
export function middles({ solid, glass: panes }, list) {
  const low = new Float64Array(ALL * 3).fill(Infinity), high = new Float64Array(ALL * 3).fill(-Infinity), best = new Float64Array(ALL).fill(Infinity), places = new Float64Array(ALL * 3);
  const each = (run) => { for (const { pos, more } of [solid, panes]) for (let k = 0, n = pos.length / 3; k < n; k++) run(pos, k * 3, Math.round(more[k * 4 + 3])); };
  each((pos, k, part) => {
    for (let i = 0; i < 3; i++) { const v = pos[k + i], o = part * 3 + i; if (v < low[o]) low[o] = v; if (v > high[o]) high[o] = v; }
  });
  each((pos, k, part) => {
    let far = 0;
    for (let i = 0; i < 3; i++) { const o = part * 3 + i, d = pos[k + i] - (part === body && i === 1 ? high[o] : (low[o] + high[o]) / 2); far += d * d; }
    if (far < best[part]) { best[part] = far; for (let i = 0; i < 3; i++) places[part * 3 + i] = pos[k + i]; }
  });
  return list.map(({ parts, left }) => {
    const o = (parts.length ? parts : left)[0] * 3;
    return [places[o], places[o + 1], places[o + 2]];
  });
}
