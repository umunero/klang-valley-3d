// The newer stations of the Sri Petaling Line, opened in 2015 and 2016: Awan Besar to Putra Heights. They are all raised. What the pictures
// show and what is not known: docs/handover/lines-ampang-sri-petaling.md. The old ones, from Sentul Timur and Cheras on, are in ampang.js.
// A file with `codes` goes before a file with `lines`, so this one wins at these stations.
//
// The look in short: dark glossy floors, light grey metal and glass walls, a dark ceiling with rows of lights, stainless gates with
// red wings, a red office with a big window, maroon boards; on the platform black tiles, a red edge, glass screens, steel seats, and
// over it all one long vault of dark panels, with a strip of glass along the top.

import { FLOOR } from '../../../shared/station.js';
import { KIND } from '../../world/build.js';
import { columns, ends, gates, guide, stands, tickets, together } from './parts.js';

const MAROON = 0x8e2434, STEEL = 0xc2c8cb, PANEL = 0xdcdfe0, DARK = 0x2a2d31, GLASS = 0x9fc4cc, LAMP = 0xfff4dc, YELLOW = 0xf2c40e;
const HALL = { night: 0.8 }, PLATFORM = { night: 0.6 };
const RED_LED = 0xff3a2a;
const FLAPS = gates('flap', { body: 0xc9cfd2, top: 0x2a2d31, wing: 0xb3203a, fence: 'glass', rail: STEEL });
const along = (a, b, step) => Array.from({ length: Math.ceil((b - a) / step) + 1 }, (_, i) => Math.min(b, a + i * step));

// The gates, and over them a dark box right under the ceiling (so it does not hide the exit board behind it), with a red lit slot and red letters,
// readable from both sides.
function* gatesAndSign(t, facts) {
  yield* FLAPS(t, facts);
  const { b, plain, L } = t, { wide, from, to } = facts;
  const top = L.raised ? -2.05 - L.hall.y : 3.28, z = (from + to) / 2, x = wide / 2 - 0.3, y = top - 0.36;
  b.use(DARK, KIND.paint, HALL).box(-x, x, y, y + 0.34, z - 0.09, z + 0.09);
  b.use(RED_LED, KIND.screen, { glow: 0.95 });
  b.box(-x + 0.06, x - 0.06, y + 0.03, y + 0.07, z + 0.09, z + 0.096, 'Z').box(-x + 0.06, x - 0.06, y + 0.03, y + 0.07, z - 0.096, z - 0.09, 'z');
  t.sign('led', 0, y + 0.09, z + 0.1, 2, 0.25);
  t.sign('led', 0, y + 0.09, z - 0.1, -2, 0.25);
}

// One long vault over the tracks and both platforms. Dark panels below, white ribbed sheet above, a strip of glass along the top,
// a maroon band at each eave, white ribs and rows of lights that hang down.
// What a station with another roof can change: sheet ([colour, kind] of the sheet above), under (the colour of the panels below), band (at
// the eaves), rib and ribEvery (the colour of the ribs on top, and the metres between them), skylight (a strip of glass along the top),
// lean (1: the top is in the middle, less than 1: it moves towards the first side, like a wing), droop (0 to 1: how much lower the roof is at
// the two ends),
// and extra: `*(tools, shape) {}` draws more.
export const roofOf = ({ sheet = [0xe6e9ea, KIND.ribs], under = 0x80868c, band = MAROON, rib = 0xcfd4d6, ribEvery = 10, skylight = true, lean = 1, droop = 0, extra } = {}) => {
  const [sheetColor, sheetKind] = sheet;
  const step = lean === 1 ? 2 : 1; // a rib is straight: on a bent roof it needs more pieces, or it hangs below the sheet
  return function* roof(tools) {
    const { b, g, L, plain, posts } = tools;
    const w0 = L.v0 - 0.6, w1 = L.v1 + 0.6, m = (w0 + w1) / 2, half = (w1 - w0) / 2;
    const base = FLOOR + 3.3, rise = Math.min(4.4, half * 0.4), N = plain ? 10 : 20, gap = skylight && !plain ? 1 : 0; // gap: segments left open at the top
    const low = (u) => 1 - droop * Math.min(1, Math.abs(u) / (L.long - 1.5)) ** 3; // 1 in the middle, less towards the ends
    const arch = (u, lift = 0) => Array.from({ length: N + 1 }, (_, k) => {
      const a = Math.PI * (k / N), h = Math.PI * (k / N) ** lean; // a: where it is across, h: how high it is there
      return [u, base + Math.sin(h) ** 0.8 * rise * low(u) + lift, m - Math.cos(a) * (half + lift * 0.6)];
    });
    const from = -L.long + 1.5, to = L.long - 1.5, us = along(from, to, 16);
    const inner = us.map((u) => arch(u)), outer = us.map((u) => arch(u, 0.22));
    const keep = [[0, N / 2 - gap], [N / 2 + gap, N]]; // the two sides, without the opening at the top
    const side = (rings, [k0, k1]) => rings.map((r) => r.slice(k0, k1 + 1));
    let len = [0];
    for (let k = 1; k <= N; k++) len.push(len[k - 1] + Math.hypot(inner[0][k][1] - inner[0][k - 1][1], inner[0][k][2] - inner[0][k - 1][2]));
    for (const [k0, k1] of keep) {
      yield;
      const uvs = (r, k) => [[us[r - 1], len[k0 + k]], [us[r - 1], len[k0 + k + 1]], [us[r], len[k0 + k + 1]], [us[r], len[k0 + k]]];
      b.use(sheetColor, sheetKind, { night: 0.05 }).skin(side(outer, [k0, k1]), { closed: false, uvs });
      b.use(under, KIND.panel, { night: 0.5, lit: 0.2 }).skin(side([...inner].reverse(), [k0, k1]), { closed: false, uvs: (r, k) => uvs(us.length - r, k) });
    }
    if (gap) {
      const [k0, k1] = [N / 2 - gap, N / 2 + gap];
      g.use(0xaed4da, KIND.glass, { glow: 0.12 }).skin(side(outer, [k0, k1]), { closed: false });
    }
    // The two ends, between the dark and the white, and the maroon band along each eave.
    b.use(0xb4bbbf, KIND.steel, { night: 0.3 });
    for (const [r, flip] of [[0, false], [us.length - 1, true]]) {
      for (let k = 0; k < N; k++) {
        if (gap && k >= N / 2 - gap && k < N / 2 + gap) continue;
        const q = [inner[r][k], inner[r][k + 1], outer[r][k + 1], outer[r][k]];
        b.face(flip ? q.reverse() : q);
      }
    }
    b.use(band, KIND.paint, { night: 0.4 });
    for (const k of [0, N]) b.box(from, to, base - 0.1, base + 0.3, inner[0][k][2] - 0.1, inner[0][k][2] + 0.1, 'xXyYzZ');
    yield;
    // Ribs on top of the sheet, now and then, and lights that hang from them over each platform.
    b.use(rib, KIND.steel, { night: 0.35 });
    for (const u of along(from + 1, to - 1, plain ? 32 : ribEvery)) {
      const r = arch(u, 0.3);
      for (let k = 0; k < N; k += step) {
        if (gap && k >= N / 2 - gap && k < N / 2 + gap) continue;
        b.beam(r[k], r[k + step > N ? N : k + step], 0.14, 0.2);
      }
    }
    yield;
    if (extra) yield* extra(tools, { N, arch, inner, outer, us, from, to, m, half, base, rise, gap, len });
    // Nothing may hang in the open slot at the top: a lamp or a column there has no sheet over it. So it keeps to the side of the slot.
    const slot = gap ? half * Math.cos(Math.PI * (0.5 - gap / N)) + 0.5 : 0, offSlot = (z) => (Math.abs(z - m) < slot ? m + (z < m ? -slot : slot) : z);
    // The height of the underside of the vault at z, a little under the sheet (the sheet is made of straight pieces).
    const ceilingAt = (u, z) => {
      const r = arch(u);
      for (let k = 0; k < N; k++) if (z <= r[k + 1][2]) return r[k][1] + ((r[k + 1][1] - r[k][1]) * (z - r[k][2])) / (r[k + 1][2] - r[k][2]);
      return r[N][1];
    };
    b.use(LAMP, 0, { glow: 0.95 });
    const light = FLOOR + 3.5;
    for (const p of L.platforms) {
      const wide = p.edges[0] >= 0 && p.edges[1] >= 0;
      for (let u = from + 2; u < to - 3; u += plain ? 9 : 4.5) {
        const v = (p.a(u) + p.b(u)) / 2;
        for (const z of (wide ? [p.a(u) + 1.6, p.b(u) - 1.6] : [v]).map(offSlot)) b.box(u, u + 2.4, light - 0.03, light + 0.03, z - 0.08, z + 0.08);
      }
      yield;
    }
    // Columns under the vault where the usual posts stand (so benches and boards keep away): square and pale, as along the platforms in the
    // photos. At the outer edge of a platform at the side; on an island two, a metre in from its edges.
    // None within 4 m of the head or the foot of a stair: there people walk. Each one is solid up to 1.2 m (the camera stops at higher walls).
    b.use(0xc8ccce, KIND.paint, { night: 0.5 });
    for (const [i, p] of L.platforms.entries()) {
      const island = p.edges[0] >= 0 && p.edges[1] >= 0, side = p.edges[1] >= 0 ? 1 : -1;
      const nearStair = (u) => L.stairs.some((q) => q.platform === i && u >= Math.min(q.u0, q.u1) - 4 && u <= Math.max(q.u0, q.u1) + 4);
      for (const at of posts) {
        if (nearStair(at)) continue;
        // On an island the name boards hang between the two rows, 34 m from the middle (platformInside in stations.js): a column stands beside them, not in their end.
        const u = island && Math.abs(Math.abs(at) - 34) < 1.65 ? Math.sign(at) * (34 + (Math.abs(at) < 34 ? -1.65 : 1.65)) : at;
        for (const z of (island ? [p.a(u) + 1.0, p.b(u) - 1.0] : [(side > 0 ? p.a(u) : p.b(u)) + side * 0.3]).map(offSlot)) {
          b.box(u - 0.25, u + 0.25, FLOOR, ceilingAt(u, z) + 0.1, z - 0.25, z + 0.25, 'xXzZ');
          tools.wall(u - 0.25, z, u + 0.25, z, FLOOR, FLOOR + 1.2);
          tools.wall(u, z - 0.25, u, z + 0.25, FLOOR, FLOOR + 1.2);
        }
      }
      yield;
    }
    if (plain) return;
    b.use(STEEL, KIND.steel, { night: 0.4 });
    for (const p of L.platforms) {
      for (const u of along(from + 4, to - 4, 16)) {
        const zs = (p.edges[0] >= 0 && p.edges[1] >= 0 ? [p.a(u) + 1.6, p.b(u) - 1.6] : [(p.a(u) + p.b(u)) / 2]).map(offSlot);
        for (const z of zs) b.box(u - 0.02, u + 0.02, light + 0.03, ceilingAt(u, z) + 0.1, z - 0.02, z + 0.02, 'xXzZ');
      }
    }
  };
};

export default {
  // SP24, SP26 and SP28 have a roof of their own: sripetaling-ioi.js, sripetaling-tamanperindustrian.js, sripetaling-puchongperdana.js.
  codes: ['SP19', 'SP20', 'SP21', 'SP22', 'SP25', 'SP27', 'SP29', 'SP31'],
  // Maroon boards with white letters.
  signs: { back: '#7a1a2d', ink: '#fff', soft: '#ecd5da' },
  boards: {
    tickets: { text: 'Tiket  ·  Ticket', back: '#7a1a2d', w: 512, h: 64 },
    office: { text: 'Customer Service', back: '#7a1a2d', w: 512, h: 64 },
    // The red letters over the gates.
    led: { text: 'Masuk  ·  Keluar', ink: '#ff3a2a', back: '#150808', w: 512, h: 64 },
  },

  inside: {
    // Big dark tiles that shine: a pale line between them, and nothing else.
    *floor({ b }, { x0, x1, z0, z1 }) {
      b.use(0x8a8d90, KIND.tile, { night: 0.9 }).box(x0, x1, -0.02, 0, z0, z1, 'Y');
      yield;
    },

    // A dark ceiling of metal panels, with two long rows of lights.
    *ceiling({ b, plain }, { x0, x1, z0, z1, high, clear }) {
      const bays = Math.max(1, Math.round((z1 - z0) / 3.2)), wide = (z1 - z0) / bays, rows = Array.from({ length: bays + 1 }, (_, i) => z0 + i * wide);
      b.use(0x80868c, KIND.panel, { night: 0.62, lit: 0.2 });
      for (let i = 0; i < bays; i++) for (const [p, q] of clear(rows[i], rows[i + 1])) b.face([[p, high, rows[i]], [q, high, rows[i]], [q, high, rows[i + 1]], [p, high, rows[i + 1]]]);
      yield;
      b.use(LAMP, 0, { glow: 0.9 });
      for (const f of [0.33, 0.67]) {
        const z = z0 + (z1 - z0) * f;
        for (const [p, q] of clear(z - 0.1, z + 0.1)) for (let x = p + 0.6; x < q - 1.8; x += plain ? 7.2 : 3.6) b.box(x, x + 3.0, high - 0.06, high - 0.01, z - 0.1, z + 0.1, 'yxXzZ');
      }
    },

    // Light grey panels up to the sill, glass above, a thin band of maroon at the top.
    *walls({ b, g, plain }, { wide, high, door, end }) {
      const x = wide / 2;
      if (door) {
        b.use(PANEL, KIND.panel, HALL).box(-x, x, door, high, 0, 0.115, 'zZ');
        b.use(MAROON, KIND.paint, HALL).box(-x, x, door, door + 0.12, -0.02, 0.14, 'yYzZ');
        for (const k of [-1, 1]) b.box(k * x - 0.06, k * x + 0.06, 0, door + 0.12, -0.02, 0.14, 'xXzZ');
        return;
      }
      if (end) {
        b.use(PANEL, KIND.panel, HALL).box(-x, x, 0, high, 0, 0.115, 'xXzZ');
        b.use(0x8b9296, KIND.steel, HALL).box(-x, x, 0, 0.1, -0.01, 0.13, 'zZ');
        return;
      }
      b.use(PANEL, KIND.panel, HALL).box(-x, x, 0, 1.0, 0, 0.115, 'YzZ');
      b.use(MAROON, KIND.paint, HALL).box(-x, x, high - 0.2, high, 0, 0.12, 'yzZ');
      g.use(GLASS, KIND.glass, { glow: 0.04 }).face([[-x, 1.0, 0.06], [x, 1.0, 0.06], [x, high - 0.2, 0.06], [-x, high - 0.2, 0.06]]);
      b.use(0xaab0b4, KIND.steel, HALL);
      const n = Math.max(1, Math.round(wide / (plain ? 3.6 : 1.8)));
      for (let i = 0; i <= n; i++) b.box(-x + (wide * i) / n - 0.035, -x + (wide * i) / n + 0.035, 1.0, high - 0.2, 0.02, 0.1, 'xXzZ');
      b.box(-x, x, 0.97, 1.02, -0.01, 0.13, 'YzZ');
    },

    // Stainless gates with red wings, and glass at their sides.
    // The big walls round the stairs: a grey a little darker than the light walls, so that the block in the middle of the hall can be seen.
    stairs: 0x9ea2a7,
    // The yellow path for blind people from the gates to the stairs.
    // Tall round columns of steel in the halls, as in the photos of Awan Besar and Muhibbah, and the path for blind people.
    more: together(columns({ kind: 'round', color: 0xc1c8cc, foot: 0x6d7479, wide: 0.5, every: 14, rows: [0.25, 0.75] }), guide()),
    gates: gatesAndSign,

    // Before the gates: grey ticket machines with a red frame, under a dark red band.
    tickets: tickets({ kind: 'cabinet', sign: 'tickets', body: 0xaeb4b8, trim: 0xc8242f, header: 0xc8242f, back: 0xe8e8e4, band: MAROON }),

    // At the end walls: a red office with a big window and a white ledge, a tall map, adverts.
    ends: ends({
      counter: { kind: 'desk', w: 4.2, base: 0x9b2335, fascia: MAROON, frame: 0xd0d4d6, top: 0xf2f2f0, sign: 'office' },
      map: { kind: 'stand' },
      adverts: true,
    }),
  },

  // Black tiles that shine, a red edge along the track, glass screens at the back, seats of steel.
  platform: {
    floor: 0x5a5e62, edge: MAROON, line: YELLOW,

    // The wall behind the platform: a low panel and a screen of glass on thin steel posts.
    *back({ b, g, plain }, { wide }) {
      const x = wide / 2;
      b.use(PANEL, KIND.panel, PLATFORM).box(-x, x, 0, 0.9, 0, 0.1, 'YzZ');
      b.use(0xaab0b4, KIND.steel, PLATFORM).box(-x, x, 0.9, 0.95, 0.0, 0.1, 'yYzZ');
      g.use(GLASS, KIND.glass, { glow: 0.04 }).face([[-x, 0.95, 0.05], [x, 0.95, 0.05], [x, 2.1, 0.05], [-x, 2.1, 0.05]]);
      yield;
      b.use(0xaab0b4, KIND.steel, PLATFORM);
      for (let u = -x + 0.6; u < x; u += plain ? 7.2 : 2.4) b.box(u - 0.035, u + 0.035, 0.95, 2.1, 0.02, 0.08, 'xXzZ');
      b.use(MAROON, KIND.paint, PLATFORM).box(-x, x, 2.1, 2.2, 0.0, 0.1, 'xXyYzZ');
    },

    stands: stands({ bench: { kind: 'shell', seat: 0xb9bec2, frame: 0x7f878c }, board: { frame: DARK, pole: STEEL }, bin: true }),

    // Yellow patches with dark diamonds along the track, where the stairs come up.
    *more({ b }, { p, end }) {
      for (const [e, f, k] of [[0, p.a, 1], [1, p.b, -1]]) {
        if (p.edges[e] < 0) continue;
        for (let u = -end + 9; u < end - 6; u += 18) {
          const z = f(u) + k * 1.5, w = 1.1;
          b.use(YELLOW, KIND.paint, PLATFORM).face([[u - 1.1, 0.012, z - w], [u - 1.1, 0.012, z + w], [u + 1.1, 0.012, z + w], [u + 1.1, 0.012, z - w]]);
          b.use(DARK, KIND.paint, PLATFORM);
          for (const d of [-0.66, 0, 0.66]) b.face([[u + d - 0.3, 0.016, z], [u + d, 0.016, z + 0.3], [u + d + 0.3, 0.016, z], [u + d, 0.016, z - 0.3]]);
        }
        yield;
      }
    },
  },

  shell: {
    roof: roofOf(),
  },
};
