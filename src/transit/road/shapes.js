// The buses that stand at a platform, as lists of numbers for the graphics chip. Made by the helper, see worker.js, or by the page, see maker.js.

import { K, PART, Pen } from '../../life/carshapes.js';
import { b8l } from './b8l.js';
import { dragonlong } from './dragonlong.js';
import { higer } from './higer.js';
import { scania } from './scania.js';

export const MODELS = { b8l, dragonlong, higer, scania };

// Nobody sits at the wheel, and nothing on it turns: the lists without the driver, without the points that he alone has, and without what the parts turn around.
function parked({ more, idx, ...lists }) {
  const n = more.length / 4, name = new Int32Array(n).fill(-1), left = [];
  let points = 0;
  for (let i = 0; i < idx.length; i += 3) {
    if (more[idx[i] * 4 + 3] === PART.driver) continue;
    for (let c = i; c < i + 3; c++) {
      if (name[idx[c]] < 0) name[idx[c]] = points++;
      left.push(name[idx[c]]);
    }
  }
  const out = { idx: corners(points, left) };
  for (const [key, size] of [['pos', 3], ['dir', 4], ['paint', 4], ['info', 4], ['uv', 2]]) {
    const from = lists[key], to = (out[key] = new from.constructor(points * size));
    for (let i = 0; i < n; i++) if (name[i] >= 0) for (let c = 0; c < size; c++) to[name[i] * size + c] = from[i * size + c];
  }
  return out;
}

const corners = (points, list) => (points > 65535 ? Uint32Array : Uint16Array).from(list);

// Two shapes in one, the second after the first.
function joined({ idx: first, ...a }, { idx: then, ...b }) {
  const n = a.pos.length / 3, out = { idx: corners(n + b.pos.length / 3, [...first, ...Array.from(then, (i) => i + n)]) };
  for (const key in a) {
    out[key] = new a[key].constructor(a[key].length + b[key].length);
    out[key].set(a[key]);
    out[key].set(b[key], a[key].length);
  }
  return out;
}

// Glass twice, the second number of `info` says which: see `glass` in paint.js. Else the windscreen can lie as a dark patch over the rear window through which one sees it.
function glazed(panes) {
  const { info } = panes, out = joined(panes, panes);
  for (let i = 1; i < out.info.length; i += 4) out.info[i] = i < info.length ? 0 : 255;
  return out;
}

// What throws the shadow of a bus from near: the bus as it is from far away, on every side a hand smaller, so that no shadow lies on the bus itself.
function smaller({ pos, ...lists }, { length, width, height }) {
  const by = [length, height, width].map((size) => 1 - 0.1 / size);
  return { pos: pos.map((v, i) => v * by[i % 3]), ...lists };
}

// From further away the windows are only painted, as a part of the black fields. Those in front (100) and on the sides (255) get a mark, the last number of `info`:
// after dark they shine, see paint.js. Behind there is hardly a window.
function shine({ info, dir }) {
  for (let i = 0; i < info.length; i += 4) if (info[i] === K.dark && dir[i] > -64) info[i + 3] = dir[i] > 64 ? 100 : 255;
}

// Under a bus the road is dark, and that runs out into the colour of the road at its sides. Without it a bus seems to hang in the air at night, and by day on
// devices that show no shadows. A flat piece: the inner corners are dark, the outer ones like the road, see street() in world/materials.js.
function ground({ length, width }) {
  const ring = (a, b, cut) => [[a, b - cut], [a, cut - b], [a - cut, -b], [cut - a, -b], [-a, cut - b], [-a, b - cut], [cut - a, b], [a - cut, b]];
  const at = [...ring(length / 2 - 0.8, width / 2 - 0.3, 0.3), ...ring(length / 2 + 0.2, width / 2 + 0.2, 0.7)], idx = [];
  for (let i = 0; i < 8; i++) {
    const next = (i + 1) % 8;
    if (i > 1) idx.push(0, i - 1, i);
    idx.push(i, i + 8, next + 8, i, next + 8, next);
  }
  return {
    pos: Float32Array.from(at.flatMap(([x, z]) => [x, 0.035, z])), dir: Int8Array.from(at.flatMap(() => [0, 127, 0, 0])), uv: Float32Array.from(at.flat()),
    paint: Uint8Array.from(at.flatMap((_, i) => (i < 8 ? [23, 24, 26, 0] : [82, 82, 84, 0]))), info: Uint8Array.from(at.flatMap(() => [K.inside, 0, 0, 0])), idx: Uint16Array.from(idx),
  };
}

function drawn(id, how, lod) {
  const pen = new Pen();
  MODELS[id].make(pen, lod, how);
  return pen;
}

// id: the model. how: what its displays say and so on, see the file of the model. lod: 0 near, 1 middle, 2 far. Gives the lists of its solid parts and of its
// glass. shade: from this corner on, the solid ones are not to be seen, they only throw the shadow.
export function standingShape({ id, how, lod }) {
  const { b, g } = drawn(id, how, lod), solid = joined(parked(b.data()), ground(MODELS[id])), glass = g.idx.length ? glazed(parked(g.data())) : null;
  if (!lod) return { solid: joined(solid, smaller(parked(drawn(id, how, 2).b.data()), MODELS[id])), glass, shade: solid.idx.length };
  shine(solid);
  return { solid, glass, shade: 0 };
}
