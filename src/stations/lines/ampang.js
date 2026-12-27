// The old stations of the Ampang and Sri Petaling Lines, opened in 1996 and 1998: Sentul Timur to Ampang, Cheras to Sri Petaling. What the
// pictures show and what is not known: docs/handover/lines-ampang-sri-petaling.md. The newer ones (Awan Besar to Putra Heights) are in
// sripetaling.js, and the stations with a file of their own (Masjid Jamek, Plaza Rakyat, Hang Tuah) keep it.
//
// The look in short: round blue columns with the name on a plate and blue boards, steel gates with red wings, grey ticket machines with a
// red frame, pale tiles with dark diamonds, a yellow path for blind people, white beams and big fans under the ceiling; on the platform grey tiles, a wide yellow strip with yellow-black diamonds, arched green
// steel trusses over the raised ones and a dark corrugated roof over the ones on the ground.

import { FLOOR } from '../../../shared/station.js';
import { KIND } from '../../world/build.js';
import { beams, columns, ends, fan, gates, guide, stands, tickets, together } from './parts.js';

const WHITE = 0xece9e2, PANEL = 0xe3e1da, BLUE = 0x1d4e9f, STEEL = 0xc2c8cb, DARK = 0x2a2e33, GLASS = 0x9fc4cc, LAMP = 0xfff4dc;
const TILE = 0xc3c9cb, INLAY = 0x7d8791;
const HALL = { night: 0.8 }, PLATFORM = { night: 0.6 };
const GREEN = 0x2f8f5b;
const BESIDE = 0.35; // from the opening of a stair to the middle of a column of the roof beside it, which is 0.3 thick

// A few big ceiling fans in a row along the hall, where the ceiling is not open for the stairs: four, or two on weak devices.
function* fans(t, { z0, z1, high, clear }) {
  const z = z0 + 0.3 * (z1 - z0), most = t.plain ? 2 : 4;
  let n = 0;
  for (const [p, q] of clear(z - 1.4, z + 1.4)) {
    for (let x = p + 3; x < q - 1.5 && n < most; x += t.plain ? 24 : 12, n++) fan(t, x, z, { high });
  }
  yield;
}

// The shared beams, 2 cm lower and ending inside the walls (11 cm from the street plane): on the ground the deck has a ceiling of its own at the same height, and what lies
// in one plane flickers when somebody walks. look: sheet, beam, as in `beams` of parts.js.
export const beamsOf = (look) => {
  const o = { bay: 3.2, every: 3.6, deep: 0.4, ...look }; // the sizes are named here, so that the rods below meet the lamps of `beams`
  const piece = beams(o);
  return function* ceiling(t, facts) {
    const { x0, x1, z0, z1, clear } = facts;
    const inner = { ...facts, z0: z0 + 0.115, z1: z1 - 0.115, high: facts.high - 0.02, clear: (a, c) => clear(a, c).map(([p, q]) => [p <= x0 ? p + 0.01 : p, q >= x1 ? q - 0.01 : q]) };
    yield* piece(t, inner);
    // The strip lamps of `beams` hang between the beams: two thin rods from the sheet to each, so that none hangs in the air.
    const { b, plain } = t, { high } = inner, bays = Math.max(1, Math.round((inner.z1 - inner.z0) / o.bay)), wide = (inner.z1 - inner.z0) / bays;
    const rows = Array.from({ length: bays + 1 }, (_, i) => inner.z0 + i * wide);
    b.use(o.beam, KIND.paint, { night: 0.62, lit: 0.3 });
    for (let i = 1; i < bays; i += 2) {
      const z = (rows[i] + rows[i + 1]) / 2;
      for (const [p, q] of inner.clear(z - 0.1, z + 0.1)) {
        for (let x = p + 1.2; x < q - 2.4; x += plain ? 2 * o.every : o.every) {
          for (const k of [0.2, 1.0]) b.box(x + k - 0.01, x + k + 0.01, high - o.deep + 0.04, high, z - 0.01, z + 0.01, 'xXzZ');
        }
      }
    }
  };
};

// The floor of a hall: tiles with a small darker mark (about one tile big) in every other 2.4 m square, as in the photos: not a big black plate.
// The mark is a diamond, or a square (`square`) as in the hall of Sri Petaling.
export const floorOf = (tile = TILE, inlay = INLAY, square = false) => function* floor({ b, plain }, { x0, x1, z0, z1 }) {
  b.use(tile, KIND.tile, { night: 0.85 }).box(x0, x1, -0.02, 0, z0, z1, 'Y');
  b.use(inlay, KIND.tile, { night: 0.85 });
  const s = plain ? 4.8 : 2.4, r = plain ? 0.4 : 0.27, h = r * 0.75;
  for (let x = x0 + s / 2; x < x1; x += s) {
    for (let z = z0 + s / 2; z < z1; z += s) {
      b.face(square ? [[x - h, 0.01, z - h], [x - h, 0.01, z + h], [x + h, 0.01, z + h], [x + h, 0.01, z - h]] : [[x - r, 0.01, z], [x, 0.01, z + r], [x + r, 0.01, z], [x, 0.01, z - r]]);
    }
    yield;
  }
};

// The hall of an old station: round columns with the name of the station on a plate, the yellow guide path from the gates to the stairs,
// and the fans. look: what to change in the columns (the colour, mostly).
export const moreOf = (look = {}) => together(columns({ kind: 'round', color: BLUE, wide: 0.5, every: 9, plate: 'front', ...look }), guide(), fans);

// Over the raised platforms: an arch of corrugated roof on blue columns, with green steel arches and a strip of glass at the top.
// Over those on the ground: a flat roof that leans a little, on the same columns.
// What a station with another roof changes: the colours of the sheet (raised, on the ground), of the underside and of the band at the eaves, the
// columns, the steel arches (a colour or null, over every n-th column), whether there is a strip of glass at the top, and the kind of surface of the sheet (`skin`: corrugated, or cloth).
export const roofOf = (o = {}) => {
  const { top = [0x8e969b, 0x6b757b], under = 0xa3abaf, band = BLUE, columns = BLUE, arches = GREEN, every = 2, strip = true, thick = 0.12, skin = KIND.ribs } = o;
  return function* roof(tools) {
    const { b, g, L, posts, plain, wall } = tools;
    const raised = L.raised, first = -L.long + 1.5, last = L.long - 1.5;
    const away = raised ? 0 : Math.max(...L.stairs.map((q) => Math.abs(q.u1))) - 1;
    const spans = raised ? [[first, last]] : [[first, -away], [away, last]];
    for (const [pi, p] of L.platforms.entries()) {
      const island = p.edges[0] >= 0 && p.edges[1] >= 0, side = p.edges[1] >= 0 ? 1 : -1; // side: from the outer edge towards the train
      const nearStair = (u) => L.stairs.some((q) => q.platform === pi && u >= Math.min(q.u0, q.u1) - 4 && u <= Math.max(q.u0, q.u1) + 4);
      // A column that would stand over the opening of a stair, on nothing, moves along the platform to the floor beside it.
      const onFloor = (u) => {
        const q = raised && L.stairs.find((q) => q.platform === pi && u > Math.min(q.u0, q.u1) - BESIDE && u < Math.max(q.u0, q.u1) + BESIDE);
        if (!q) return u;
        const [from, to] = [Math.min(q.u0, q.u1) - BESIDE, Math.max(q.u0, q.u1) + BESIDE];
        return u - from < to - u ? from : to;
      };
      const N = raised ? (plain ? 4 : 8) : island ? 2 : 1; // on the ground an island has a V, so it needs a ring in the middle
      for (const [from, to] of spans) {
        yield;
        const n = Math.max(1, Math.round((to - from) / (plain ? 12 : 6))), us = Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n);
        const at = (u, t) => {
          const a = p.a(u), c = p.b(u);
          if (island) return [u, FLOOR + (raised ? 3.1 + 1.45 * Math.sin(Math.PI * t) : 3.2 + 0.9 * Math.abs(2 * t - 1)), a - 0.3 + (c - a + 0.6) * t];
          const out = side > 0 ? a : c, over = side > 0 ? c + 1.0 : a - 1.0, z = out - side * 0.5 + (over - out + side * 0.5) * t;
          return [u, FLOOR + (raised ? 3.0 + 1.5 * Math.sin(Math.PI * (0.06 + 0.8 * t)) : 3.0 + 0.55 * t), z];
        };
        // The rings run from the north to the south, whichever side the platform is on: then the sheet shows its top to the sky and its underside to the
        // platform on both sides (on the south side of a ground station the roof was black from below).
        const rings = us.map((u) => Array.from({ length: N + 1 }, (_, k) => at(u, side > 0 ? k / N : 1 - k / N)));
        const lift = rings.map((r) => r.map(([x, y, z]) => [x, y + 0.14, z]));
        const uv = (r, k) => [[k * 1.2, us[r - 1]], [k * 1.2 + 1.2, us[r - 1]], [k * 1.2 + 1.2, us[r]], [k * 1.2, us[r]]].map(([v, u]) => [u, v]);
        b.use(raised ? top[0] : top[1], skin, { night: 0.06 }).skin(lift, { closed: false, uvs: uv });
        b.use(under, skin, { night: 0.45, lit: 0.3 }).skin([...rings].reverse(), { closed: false });
        b.use(0x6f777c, KIND.paint, { night: 0.3 });
        for (let r = 1; r < us.length; r++) for (const [k, flip] of [[0, true], [N, false]]) {
          const q = [rings[r - 1][k], rings[r][k], lift[r][k], lift[r - 1][k]];
          b.face(flip ? q.reverse() : q);
        }
        for (const [r, flip] of [[0, false], [us.length - 1, true]]) for (let k = 0; k < N; k++) {
          const q = [rings[r][k], rings[r][k + 1], lift[r][k + 1], lift[r][k]];
          b.face(flip ? q.reverse() : q);
        }
        // A band along both eaves (blue), so that the roof shows from the street.
        b.use(band, KIND.paint, { night: 0.5 });
        for (const k of [0, 1]) {
          const [a, c] = [at(from + 0.01, k), at(to - 0.01, k)]; // 1 cm short of both ends, so that no face lies in the plane of the end of the sheet
          b.beam([a[0], a[1] + 0.06, a[2]], [c[0], c[1] + 0.06, c[2]], 0.12, 0.4);
        }
        // A strip of glass along the top.
        if (raised && strip && !plain) {
          g.use(0xb9d6dc, KIND.glass, { glow: 0.1 });
          for (let r = 1; r < us.length; r++) {
            const [a0, a1, c0, c1] = [at(us[r - 1], 0.4), at(us[r - 1], 0.56), at(us[r], 0.4), at(us[r], 0.56)].map(([x, y, z]) => [x, y + 0.17, z]);
            g.face([a0, a1, c1, c0]).face([a0, c0, c1, a1]);
          }
        }
        // Columns, arches and lamps.
        const mine = posts.filter((u) => u >= from - 0.5 && u <= to + 0.5);
        for (const [i, place] of mine.entries()) {
          yield;
          const u = onFloor(place);
          const m = (p.a(u) + p.b(u)) / 2, v = island ? m : (side > 0 ? p.a(u) : p.b(u)) + side * 0.16;
          const crown = island ? at(u, 0.5)[1] : at(u, 0)[1];
          b.use(columns, KIND.paint, { night: 0.5 }).tube([u, FLOOR, v], [u, crown - 0.06, v], 0.15, 0.15, plain ? 5 : 8, false);
          // Solid up to 1.2 m (the camera stops at higher walls), but not within 4 m of the head or the foot of a stair: there people walk.
          if (!nearStair(u)) {
            wall(u - 0.15, v, u + 0.15, v, FLOOR, FLOOR + 1.2);
            wall(u, v - 0.15, u, v + 0.15, FLOOR, FLOOR + 1.2);
          }
          if (!arches || !raised || plain || i % every) continue;
          b.use(arches, KIND.steel, { night: 0.4 });
          for (let k = 0; k < 6; k++) {
            const [q, r] = [at(u, k / 6), at(u, (k + 1) / 6)];
            b.beam([q[0], q[1] - 0.12, q[2]], [r[0], r[1] - 0.12, r[2]], thick, thick + 0.02);
          }
          if (u !== place) continue; // beside a stair the struts would hang before the sign of the exit
          const [q, r] = [at(u, 1 / 6), at(u, 4 / 6)];
          b.beam([q[0], q[1] - 0.12, q[2]], [u, FLOOR + 2.6, v], thick * 0.75, thick * 0.85);
          b.beam([r[0], r[1] - 0.12, r[2]], [u, FLOOR + 2.6, v], thick * 0.75, thick * 0.85);
        }
        b.use(LAMP, 0, { glow: 0.9 });
        for (let u = from + 1.5; u < to - 2; u += 4.5) {
          const [x, y, z] = at(u, island ? 0.5 : 0.42);
          b.box(u, u + 1.2, y - 0.1, y - 0.02, z - 0.07, z + 0.07, 'yxXzZ');
        }
      }
    }
  };
};

export default {
  lines: ['AG', 'SP'],
  // Blue hanging boards with white letters, as in the old halls.
  signs: { back: '#1d4e9f', ink: '#fff', soft: '#cdd9ee' },
  boards: {
    tickets: { text: 'Tiket  ·  Ticket', back: '#1d4e9f', w: 512, h: 64 },
    office: { text: 'Pejabat Tiket  ·  Ticket Office', back: '#1d4e9f', w: 512, h: 64 },
  },

  inside: {
    floor: floorOf(),

    ceiling: beamsOf({ sheet: 0xb9bcbd, beam: WHITE }),
    more: moreOf(),

    // White panel up to the sill, blue steel frames with glass above: from the street and from the hall.
    *walls({ b, g }, { wide, high, door, end }) {
      const x = wide / 2;
      if (door) {
        b.use(PANEL, KIND.panel, HALL).box(-x, x, door, high, 0, 0.115, 'zZ');
        b.use(BLUE, KIND.paint, HALL).box(-x, x, door, door + 0.14, -0.02, 0.15, 'yYzZ');
        for (const k of [-1, 1]) b.box(k * x - 0.08, k * x + 0.08, 0, door + 0.14, -0.02, 0.15, 'xXzZ');
        return;
      }
      if (end) {
        b.use(PANEL, KIND.panel, HALL).box(-x, x, 0, high, 0, 0.115, 'xXzZ');
        b.use(BLUE, KIND.paint, HALL).box(-x, x, 0, 0.12, -0.01, 0.13, 'zZ');
        return;
      }
      b.use(PANEL, KIND.panel, HALL).box(-x, x, 0, 0.95, 0, 0.115, 'YzZ');
      b.use(PANEL, KIND.panel, HALL).box(-x, x, high - 0.3, high, 0, 0.115, 'yzZ');
      g.use(GLASS, KIND.glass, { glow: 0.04 }).face([[-x, 0.95, 0.06], [x, 0.95, 0.06], [x, high - 0.3, 0.06], [-x, high - 0.3, 0.06]]);
      b.use(BLUE, KIND.paint, HALL);
      const n = Math.max(1, Math.round(wide / 2.4));
      for (let i = 0; i <= n; i++) b.box(-x + (wide * i) / n - 0.045, -x + (wide * i) / n + 0.045, 0.95, high - 0.3, 0.01, 0.11, 'xXzZ');
      b.box(-x, x, 0.92, 0.97, -0.01, 0.13, 'YzZ').box(-x, x, high - 0.33, high - 0.28, -0.01, 0.13, 'yzZ');
    },

    // The big walls round the stairs: a pale grey with a little blue, like the white walls with the blue frames.
    stairs: 0xc9d3df,
    // Slim steel gates with red wings, and steel rails at the sides.
    gates: gates('flap', { body: 0xc4cacd, top: 0x3a3f45, wing: 0xb3203a, fence: 'bars', rail: 0xc2c8cb }),

    // Before the gates: grey ticket machines with a red frame, under a blue band.
    tickets: tickets({ kind: 'cabinet', sign: 'tickets', body: 0xaeb4b8, trim: 0xc8242f, header: 0xc8242f, back: 0xe6e4dd, band: BLUE }),

    // At the end walls: a ticket office behind a window, a map, adverts.
    ends: ends({
      counter: { kind: 'desk', sign: 'office', base: 0xe6e4dd, fascia: BLUE, frame: STEEL, top: 0x4a4f55 },
      map: { kind: 'wall' },
      adverts: true,
    }),
  },

  // Grey tiles, a yellow strip along the track, and steel benches between the blue columns.
  platform: {
    floor: 0xa09e97, edge: 0xc4c1b8, line: 0xf2c40e,

    // The wall behind the platform: white, with a blue stripe and a steel rail on blue posts.
    *back({ b }, { wide }) {
      const x = wide / 2;
      b.use(WHITE, KIND.panel, PLATFORM).box(-x, x, 0, 1.05, 0, 0.1, 'YzZ');
      b.use(BLUE, KIND.paint, PLATFORM).box(-x, x, 0.8, 0.9, -0.01, 0.11, 'zZ');
      b.use(STEEL, KIND.steel, PLATFORM).box(-x, x, 1.08, 1.13, 0.02, 0.07);
      yield;
      b.use(BLUE, KIND.paint, PLATFORM);
      for (let u = -x + 1.2; u < x; u += 4.8) b.box(u - 0.025, u + 0.025, 1.05, 1.08, 0.03, 0.06, 'xXzZ').box(u - 0.025, u + 0.025, 0, 1.05, 0.1, 0.12, 'xXZ');
    },

    stands: stands({ bench: { kind: 'plank', seat: 0x56616b, frame: 0x8d959a }, board: { frame: DARK, pole: STEEL }, bin: true }),

    // Yellow and black diamonds along the track, as at the stairs of the old stations.
    *more({ b }, { p, end }) {
      for (const [e, f, k] of [[0, p.a, 1], [1, p.b, -1]]) {
        if (p.edges[e] < 0) continue;
        for (let u = -end + 9; u < end - 6; u += 18) {
          const z = f(u) + k * 1.5, w = 1.1;
          b.use(0xf2c40e, KIND.paint, PLATFORM).face([[u - 1.1, 0.012, z - w], [u - 1.1, 0.012, z + w], [u + 1.1, 0.012, z + w], [u + 1.1, 0.012, z - w]]);
          b.use(DARK, KIND.paint, PLATFORM);
          for (const d of [-0.66, 0, 0.66]) b.face([[u + d - 0.3, 0.016, z], [u + d, 0.016, z + 0.3], [u + d + 0.3, 0.016, z], [u + d, 0.016, z - 0.3]]);
        }
        yield;
      }
    },
  },

  shell: {
    roof: roofOf(),

    // On the ground the hall is a bridge: pale walls and a curved metal roof with wide eaves and a blue band.
    *deck(t) {
      const { b, L, color } = t;
      if (L.raised) {
        yield* t.usual();
        return;
      }
      const { u: U, y } = L.hall, top = y + 3.28, N = t.plain ? 4 : 8;
      b.use(0xb9b6ae, KIND.concrete, { night: 0.2 }).box(-U, U, y - 0.45, y - 0.02, L.v0, L.v1, 'xXyzZ');
      b.use(color, KIND.paint, { night: 0.35 }).box(-U - 0.03, U + 0.03, y - 0.34, y - 0.12, L.v0 - 0.03, L.v1 + 0.03, 'xXzZ');
      b.use(WHITE, KIND.panel, { night: 0.45, lit: 0.3 }).box(-U - 0.8, U + 0.8, top, top + 0.05, L.v0 - 0.8, L.v1 + 0.8, 'y');
      const arch = (v) => Array.from({ length: N + 1 }, (_, k) => [-U - 0.8 + ((2 * U + 1.6) * k) / N, top + 0.05 + 1.25 * Math.sin((Math.PI * k) / N) ** 0.85, v]);
      const [r0, r1] = [arch(L.v0 - 0.8), arch(L.v1 + 0.8)];
      b.use(0xc9cdd0, KIND.ribs, { night: 0.06 }).skin([r1, r0], { closed: false });
      b.use(WHITE, KIND.panel, { night: 0.4, lit: 0.2 });
      for (const [r, flip] of [[r0, false], [r1, true]]) {
        const ring = [...r, ...r.slice().reverse().map(([x, , z]) => [x, top + 0.05, z])].slice(0, 0);
        void ring;
        for (let k = 0; k < N; k++) {
          const q = [[r[k][0], top + 0.05, r[k][2]], [r[k + 1][0], top + 0.05, r[k + 1][2]], r[k + 1], r[k]];
          b.face(flip ? q : q.slice().reverse());
        }
      }
      b.use(BLUE, KIND.paint, { night: 0.5 });
      for (const v of [L.v0 - 0.8, L.v1 + 0.8]) b.box(-U - 0.8, U + 0.8, top - 0.2, top + 0.06, v - 0.04, v + 0.04, 'xXyYzZ');
    },
  },
};

