// Where stairs lead from the street into a hall below the ground in one piece both are there at the same time, and that is a lot to draw. But whoever looks from one into
// the other looks through two openings: the one in the ground, and the mouth of the stairs in the wall of the hall. What lies behind an opening that is not in the
// picture nobody can see, so it need not be drawn: on the way down not the street, on the way up not the hall, and before most doors not the hall either.

import * as THREE from 'three';

const MORE = 0.3; // metres: the opening in the ground counts as so much bigger than it is,
const EDGE = 0.1; // the mouth so much,
const BESIDE = 0.4; // and who is so close beside a way may be on it as well as in the hall: the camera can be in a wall
const OVER = 0.5; // metres over the ceiling of the hall: whoever is higher, and not on a way, is in the street
const NEAR = 0.05; // metres before the camera: what is closer or behind it has no place in the picture that one could work out

const view = new THREE.Matrix4(), up = new Float64Array(4), low = new Float64Array(4);

// What part of the picture a box with the corners `at` covers at most, into `to`: left, right, bottom, top, each from -1 to 1. false: it is not in the picture at all.
function covers(m, at, to) {
  let out = 31, close = false, x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (let i = 0; i < at.length; i += 3) {
    const x = at[i], y = at[i + 1], z = at[i + 2], w = m[3] * x + m[7] * y + m[11] * z + m[15], a = m[0] * x + m[4] * y + m[8] * z + m[12], b = m[1] * x + m[5] * y + m[9] * z + m[13];
    out &= (a < -w ? 1 : 0) | (a > w ? 2 : 0) | (b < -w ? 4 : 0) | (b > w ? 8 : 0) | (w < NEAR ? 16 : 0);
    if (w < NEAR) close = true;
    else {
      x0 = Math.min(x0, a / w);
      x1 = Math.max(x1, a / w);
      y0 = Math.min(y0, b / w);
      y1 = Math.max(y1, b / w);
    }
  }
  if (out) return false; // all of it is on the wrong side of one edge of the picture, or behind the camera
  to[0] = close ? -1 : x0;
  to[1] = close ? 1 : x1;
  to[2] = close ? -1 : y0;
  to[3] = close ? 1 : y1;
  return true;
}

export class InView {
  // st: the station below the ground. ways: all its ways up, see climb() in ../stations/hall/climb.js.
  constructor({ x, z, tx, tz, ys: [base] }, ways) {
    this.street = this.hall = this.rails = true; // does one see them? See look()
    this.over = base + ways[0].ceiling(0) + OVER;
    this.ways = ways.map((way) => {
      const { at: [u, v], dir: [du, dv], open, flights, landing, half, floor, street, tail } = way, dx = tx * du - tz * dv, dz = tz * du + tx * dv, x0 = x + tx * u - tz * v, z0 = z + tz * u + tx * v;
      const box = ([s0, s1], [q0, q1], [y0, y1]) => Float64Array.from([s0, s1].flatMap((s) => [q0, q1].flatMap((q) => [y0, y1].flatMap((y) => [x0 + dx * s - dz * q, base + y, z0 + dz * s + dx * q]))));
      const least = (list, k) => Math.min(...list.map(k)), most = (list, k) => Math.max(...list.map(k)), head = most(open, (o) => o.s1), edge = way.ceiling(tail);
      return {
        x: x0, z: z0, dx, dz, head, q0: least(flights, (f) => f.q - f.wide / 2), q1: most(flights, (f) => f.q + f.wide / 2), edge: base + edge,
        ground: box([tail - MORE, head + MORE], [least(open, (o) => o.q0) - MORE, most(open, (o) => o.q1) + MORE], [edge - EDGE, street + MORE]),
        // Beside stairs with a landing the wall can be of glass, and one looks into the hall through that.
        mouth: box([-EDGE, landing ? landing.s1 : EDGE], [-half - EDGE, half + EDGE], [floor - EDGE, way.ceiling(0) + EDGE]),
      };
    });
  }

  // Finds out what one sees through a camera: `street`, `hall`, and `rails`, the platforms' tracks below the hall. What is not certain counts as seen.
  look({ projectionMatrix, matrixWorldInverse, position: { x, y, z } }) {
    const { elements: m } = view.multiplyMatrices(projectionMatrix, matrixWorldInverse), { ways } = this;
    let street = false, hall = false, deep = false, within = false;
    for (let i = 0; i < ways.length; i++) {
      const way = ways[i], dx = x - way.x, dz = z - way.z, s = dx * way.dx + dz * way.dz, q = dz * way.dx - dx * way.dz, above = covers(m, way.ground, up), below = covers(m, way.mouth, low);
      if (y < way.edge && s > -BESIDE && s < way.head + BESIDE && q > way.q0 - BESIDE && q < way.q1 + BESIDE) {
        within = true;
        deep ||= s < 0 || q < way.q0 || q > way.q1;
        street ||= above;
        hall ||= below;
      } else if (above && below && up[0] < low[1] && low[0] < up[1] && up[2] < low[3] && low[2] < up[3]) street = hall = true; // from the hall into the street, or the other way round
    }
    if (!within) deep = y < this.over;
    this.street = street || (!within && !deep);
    this.hall = hall || deep;
    this.rails = deep;
  }
}
