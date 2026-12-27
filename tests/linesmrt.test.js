// The looks of the Kajang and the Putrajaya Line and what they share (src/stations/lines/kajang.js, putrajaya.js and mrt/body.js).
// lines.test.js already tries both at each kind of station (weight, people, walls). This is for what only they do.
// Run: node --test tests/linesmrt.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import { FLOOR, STAIR } from '../shared/station.js';
import { knowLine, ownOf } from '../src/stations/index.js';
import kajang from '../src/stations/lines/kajang.js';
import connaught from '../src/stations/lines/kajang-connaught.js';
import dark from '../src/stations/lines/kajang-dark.js';
import kwasa from '../src/stations/lines/kajang-kwasa.js';
import { facing, heightAt, sectionOf } from '../src/stations/lines/mrt/body.js';
import putrajaya from '../src/stations/lines/putrajaya.js';
import ampang from '../src/stations/lines/putrajaya-ampang.js';
import amber from '../src/stations/lines/putrajaya-amber.js';
import blue from '../src/stations/lines/putrajaya-blue.js';
import conlay from '../src/stations/lines/putrajaya-conlay.js';
import hospital from '../src/stations/lines/putrajaya-hospital.js';
import jinjang from '../src/stations/lines/putrajaya-jinjang.js';
import orange from '../src/stations/lines/putrajaya-orange.js';
import sentul from '../src/stations/lines/putrajaya-sentul.js';
import sowlin from '../src/stations/lines/putrajaya-sowlin.js';
import white from '../src/stations/lines/putrajaya-white.js';
import { built, painted } from './built.js';

const BLACK = 0x1c1f22, TILE = 0x50545a, BAND = 0xc9c7c0, GREY_BAND = 0x9fa1a4;
// Eight stations below ground have walls of their own: a small file with the look of the line and one or two colours changed. One file is
// for three stations (white walls).
const SMALL = { PY20: ampang, PY22: conlay, PY18: hospital, PY16: sentul, PY17: white, PY19: white, PY21: white, PY24: sowlin };
// Four stations of the Kajang Line have halls of their own: green columns at Kwasa Damansara, a dark floor at Kota Damansara and Phileo Damansara,
// blue columns at Taman Connaught.
const SMALL_KG = { KG04: kwasa, KG06: dark, KG12: dark, KG26: connaught };
// And one raised station of the Putrajaya Line has a hall of its own: pale floor and white walls at Jinjang.
const SMALL_HALL = { PY11: jinjang };
// And three have seats of their own on the platform: orange and blue blocks at Sri Damansara Barat, red and amber at Kepong Baru, blue and yellow at Sri Delima.
const SMALL_SEATS = { PY06: orange, PY10: amber, PY12: blue };
const near = (got, want, name = '') => assert.ok(Math.abs(got - want) < 1e-9, `${name} ${got} is not ${want}`);

// ---------- which stations get them ----------

test('every station of the two lines has the look of its line (or its own small file), and none is on both', () => {
  knowLine(kajang);
  knowLine(putrajaya);
  for (const file of Object.values(SMALL)) knowLine(file);
  for (const file of new Set(Object.values(SMALL_KG))) knowLine(file);
  for (const file of Object.values(SMALL_HALL)) knowLine(file);
  for (const file of Object.values(SMALL_SEATS)) knowLine(file);
  const { network: { stations } } = built('KG27').all, got = { KG: 0, PY: 0 };
  for (const st of stations) {
    const ids = Object.keys(st.codes).filter((id) => id in got);
    assert.ok(ids.length < 2, `${st.name} is on both lines: its look then needs a list of codes`);
    for (const id of ids) {
      assert.equal(ownOf(st).file, id === 'KG' ? SMALL_KG[st.codes[id]] ?? kajang : SMALL[st.codes[id]] ?? SMALL_HALL[st.codes[id]] ?? SMALL_SEATS[st.codes[id]] ?? putrajaya, `${st.name}`);
      got[id]++;
    }
  }
  assert.ok(got.KG >= 20 && got.PY >= 30, `stations of KG ${got.KG}, of PY ${got.PY}`);
});

// ---------- the pieces in mrt/body.js ----------

test('a face looks the way it is told, whatever the order of its corners, and its picture turns with it', () => {
  const faces = [], build = { face: (pts, normal, uvs) => faces.push({ pts, normal, uvs }) };
  const up = [[0, 0, 0], [0, 0, 1], [1, 0, 1], [1, 0, 0]], uvs = [[0, 0], [0, 1], [1, 1], [1, 0]];
  facing(build, up, [0, 1, 0], uvs);
  facing(build, up, [0, -1, 0], uvs);
  facing(build, up.slice().reverse(), [0, 1, 0]);
  assert.deepEqual(faces[0].pts, up, 'it looks up already');
  assert.deepEqual(faces[0].uvs, uvs);
  assert.deepEqual(faces[1].pts, up.slice().reverse(), 'turned to look down');
  assert.deepEqual(faces[1].uvs, uvs.slice().reverse(), 'the picture turns too');
  assert.deepEqual(faces[2].pts, up, 'a face given the other way round is turned up');
  assert.equal(faces[2].uvs, null);
  assert.ok(faces.every(({ normal }) => normal === null), 'the builder works the normal out itself');
});

test('the section of a roof: two slopes with a strip of glass, two slopes, or one slope', () => {
  const L = { v0: -6, v1: 6 }, low = FLOOR + 3.9, high = FLOOR + 5.9;
  const glass = sectionOf(L, { shape: 'gable', eave: 3.9, ridge: 5.9, skylight: 1 });
  assert.equal(glass.glass, 1);
  assert.equal(glass.pts.length, 4);
  assert.deepEqual([glass.pts[0], glass.pts[3]], [[-6.5, low], [6.5, low]], 'the eaves reach 0.5 m over the platforms');
  assert.equal(glass.pts[1][1], glass.pts[2][1]);
  near(glass.pts[2][0] - glass.pts[1][0], 1, 'the strip');
  assert.ok(glass.pts[1][1] < high && glass.pts[1][1] > low, 'the strip lies on the slopes, a little below the ridge');
  const gable = sectionOf(L, { eave: 3.9, ridge: 5.9 });
  assert.deepEqual([gable.glass, gable.pts], [-1, [[-6.5, low], [0, high], [6.5, low]]]);
  const lean = sectionOf(L, { shape: 'lean', eave: 3.9, ridge: 5.9, over: 1 });
  assert.deepEqual([lean.glass, lean.pts], [-1, [[-7, low], [7, high]]]);
});

test('the height of a roof at a place across it follows the slopes and stops at the eaves', () => {
  const { pts } = sectionOf({ v0: -6, v1: 6 }, { eave: 4, ridge: 6 }), [low, high] = [FLOOR + 4, FLOOR + 6];
  near(heightAt(pts, 0), high, 'ridge');
  near(heightAt(pts, -6.5), low, 'eave');
  near(heightAt(pts, -3.25), (low + high) / 2, 'half way up');
  near(heightAt(pts, 3.25), (low + high) / 2, 'half way down');
  near(heightAt(pts, -50), low, 'beyond the left eave');
  near(heightAt(pts, 50), low, 'beyond the right eave');
});

// ---------- Putrajaya Line: chevrons at the doors, below ground ----------

// A level has its own floor in a stacked station (Ampang Park, Persiaran KLCC), and its own doors.
for (const code of ['PY22', 'PY20', 'PY21']) {
  test(`${code}: a black chevron points at every door of every platform, on the floor of its own level`, () => {
    const s = built(code, undefined, putrajaya), { st, L } = s, black = painted(s, BLACK);
    assert.equal(s.kind, 'under');
    for (const lv of st.stacked ? [0, 1] : [0]) {
      const p = L.platforms[lv], F = FLOOR + (st.stacked ? st.ys[lv] - st.y : 0), at = black.filter(([, y]) => Math.abs(y - (F + 0.012)) < 1e-6);
      let doors = 0;
      for (const [e, f] of [[0, p.a], [1, p.b]]) {
        if (p.edges[e] < 0) continue;
        const k = e ? -1 : 1;
        for (const d of s.edges.find((q) => q.platform === lv && q.track === p.edges[e])?.doors ?? []) {
          if (Math.abs(d) > L.long + 4) continue; // beyond the end of the room: none
          doors++;
          const tip = at.filter(([u, , v]) => Math.abs(u - d) < 0.2 && Math.abs(v - (f(d) + k)) < 0.2);
          assert.ok(tip.length >= 2, `${code}, level ${lv}: no chevron at the door at ${d.toFixed(1)} m`);
        }
      }
      assert.ok(doors > 0, `${code}, level ${lv}: no doors`);
      assert.equal(at.length % 8, 0, `${code}, level ${lv}: two bars of four corners for each door`);
    }
  });
}

// ---------- Kajang Line: dark tiles on the platform, cut where the stairs go down ----------

for (const code of ['KG27', 'KG35', 'KG34', 'KG23']) {
  test(`${code}: no dark tile lies over the stairs, also not on weak devices`, () => {
    for (const plain of [false, true]) {
      const s = built(code, undefined, kajang, { plain }), corners = painted(s, TILE), tiles = [];
      for (let i = 0; i + 3 < corners.length; i += 4) tiles.push(corners.slice(i, i + 4));
      assert.ok(tiles.length > 4, `${code}: ${tiles.length} tiles`);
      for (const q of s.L.stairs) {
        const [u0, u1] = [Math.min(q.u0, q.u1), Math.max(q.u0, q.u1)];
        for (const tile of tiles) {
          const [ta, tb] = [Math.min, Math.max].map((f) => f(...tile.map((c) => c[0]))), [va, vb] = [Math.min, Math.max].map((f) => f(...tile.map((c) => c[2])));
          const over = ta < u1 - 0.01 && tb > u0 + 0.01 && va < q.v + 1.5 - 0.01 && vb > q.v - 1.5 + 0.01;
          assert.ok(!over, `${code}${plain ? ' (weak)' : ''}: a tile over the stairs at ${q.v.toFixed(1)} m, u ${ta.toFixed(1)} to ${tb.toFixed(1)}`);
        }
      }
    }
  });
}

// ---------- Putrajaya Line below ground: the wall colour of four stations, a grey band under the chevrons ----------

const hue = (c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255];

test('eight stations below ground have the colour of their walls: green, red-brown with a copper ceiling, orange timber, white, a brown timber ceiling, and white with a red-orange one', () => {
  const [r, g, b] = [hue(ampang.room.wall), hue(sentul.room.wall), hue(conlay.room.wall)].map((c) => c);
  assert.ok(r[1] > r[0] && r[1] > r[2], 'Ampang Park is green');
  assert.ok(g[0] > g[1] + 0x20 && g[1] > g[2], 'Sentul Barat is red-brown');
  assert.ok(hue(sentul.room.ceiling)[0] > hue(sentul.room.ceiling)[2] + 0x20, 'with a copper ceiling');
  assert.ok(b[0] > 0xb0 && b[0] > b[1] + 0x30 && b[1] > b[2] + 0x30, 'Conlay is orange');
  assert.ok(hue(hospital.room.ceiling)[0] > hue(hospital.room.ceiling)[2] + 0x20, 'Hospital Kuala Lumpur has a ceiling of brown timber');
  assert.ok(hue(sowlin.room.ceiling)[0] > hue(sowlin.room.ceiling)[1] + 0x50, 'Chan Sow Lin has a red-orange ceiling');
  assert.ok(hue(white.room.wall).every((c) => c > 0xd8) && sowlin.room.wall === white.room.wall, 'Titiwangsa and Chan Sow Lin have white walls');
  for (const [code, file] of Object.entries(SMALL)) {
    assert.ok(file.codes.includes(code), `${code} is not in the codes of its file`);
    assert.ok(file.room.wall !== putrajaya.room.wall || file.room.ceiling !== putrajaya.room.ceiling, `${code} changes nothing`);
    for (const key of ['signs', 'seat', 'escalator', 'boards', 'entrances', 'inside', 'platform', 'shell']) assert.equal(file[key], putrajaya[key], `${code}: ${key} is the line's`);
    assert.equal(file.room.build, putrajaya.room.build, `${code}: the chevrons and the timber are the line's`);
  }
});

for (const [code, file] of Object.entries(SMALL)) {
  test(`${code}: the walls and the ceiling are drawn in the colours of its small file`, () => {
    const s = built(code, undefined, file);
    assert.ok(painted(s, file.room.wall).length > 0 || painted(s, file.room.wall, 'outer').length > 0, `${code}: nothing in the colour of the wall`);
    assert.ok(painted(s, file.room.ceiling).length > 0 || painted(s, file.room.ceiling, 'outer').length > 0, `${code}: nothing in the colour of the ceiling`);
  });
}

for (const code of ['PY22', 'PY20', 'PY21']) {
  test(`${code}: a grey band lies along each edge of a platform, under the chevrons, and never over the ways up`, () => {
    const s = built(code, undefined, putrajaya), { st, L } = s, grey = painted(s, GREY_BAND);
    for (const lv of st.stacked ? [0, 1] : [0]) {
      const p = L.platforms[lv], F = FLOOR + (st.stacked ? st.ys[lv] - st.y : 0), faces = [];
      const at = grey.filter(([, y]) => Math.abs(y - (F + 0.007)) < 1e-6);
      for (let i = 0; i + 3 < at.length; i += 4) faces.push(at.slice(i, i + 4));
      const edges = [0, 1].filter((e) => p.edges[e] >= 0).length;
      assert.ok(faces.length >= edges * 8, `${code}, level ${lv}: ${faces.length} pieces of the band for ${edges} edges`);
      for (const face of faces) {
        const [us, vs] = [0, 2].map((k) => face.map((c) => c[k])), [u0, u1, v0, v1] = [Math.min(...us), Math.max(...us), Math.min(...vs), Math.max(...vs)];
        const m = (v0 + v1) / 2, u = (u0 + u1) / 2, off = Math.min(...[0, 1].filter((e) => p.edges[e] >= 0).map((e) => Math.abs(m - [p.a, p.b][e](u))));
        assert.ok(off > 0.8 && off < 2, `${code}, level ${lv}: the band is ${off.toFixed(2)} m from an edge`);
        for (const q of L.stairs.filter((q) => q.platform === lv)) {
          const over = u0 < Math.max(q.u0, q.u1) - 0.01 && u1 > Math.min(q.u0, q.u1) + 0.01 && v0 < q.v + STAIR / 2 - 0.01 && v1 > q.v - STAIR / 2 + 0.01;
          assert.ok(!over, `${code}, level ${lv}: the band lies over the ways up at ${q.v.toFixed(1)} m`);
        }
      }
    }
  });
}

// ---------- Putrajaya Line, raised: a pale band beside the doors with chevrons on it ----------

for (const code of ['PY14', 'PY07', 'PY04']) {
  test(`${code}: a pale band lies beside the doors of each raised platform, with a chevron at the doors, and the band leaves the stairs free`, () => {
    for (const plain of [false, true]) {
      const s = built(code, undefined, putrajaya, { plain }), { L } = s, band = painted(s, BAND), chevrons = painted(s, BLACK).filter(([, y]) => Math.abs(y - (FLOOR + 0.02)) < 1e-6), faces = [];
      assert.equal(s.kind, 'high');
      for (let i = 0; i + 3 < band.length; i += 4) faces.push(band.slice(i, i + 4));
      assert.ok(faces.length >= 8, `${code}: ${faces.length} pieces of the band`);
      for (const face of faces) {
        assert.ok(face.every(([, y]) => Math.abs(y - (FLOOR + 0.01)) < 1e-6), `${code}: the band does not lie on the floor`);
        const [us, vs] = [0, 2].map((k) => face.map((c) => c[k])), [u0, u1, v0, v1] = [Math.min(...us), Math.max(...us), Math.min(...vs), Math.max(...vs)];
        for (const q of L.stairs) {
          const over = u0 < Math.max(q.u0, q.u1) - 0.01 && u1 > Math.min(q.u0, q.u1) + 0.01 && v0 < q.v + STAIR / 2 - 0.01 && v1 > q.v - STAIR / 2 + 0.01;
          assert.ok(!over, `${code}${plain ? ' (weak)' : ''}: the band lies over the stairs at ${q.v.toFixed(1)} m, u ${u0.toFixed(1)} to ${u1.toFixed(1)}`);
        }
      }
      assert.ok(chevrons.length >= 8 && chevrons.length % 8 === 0, `${code}: ${chevrons.length} corners of chevrons, two bars of four for each`);
      // Every chevron lies on the band: between 0.85 and 2.85 m from the edge of a platform.
      for (const [u, , v] of chevrons) {
        const off = Math.min(...L.platforms.flatMap((p) => [0, 1].filter((e) => p.edges[e] >= 0).map((e) => Math.abs(v - [p.a, p.b][e](u)))));
        assert.ok(off > 0.8 && off < 2.9, `${code}: a chevron ${off.toFixed(2)} m from the edge`);
      }
    }
  });
}

// ---------- raised halls of both lines: columns, the path for blind people, fans ----------

const SQUARE = (q, w) => Math.abs(q[1] - q[0] - w) < 0.01 && Math.abs(q[3] - q[2] - w) < 0.01;

test('the hall of a raised Kajang station has big grey columns that open towards the ceiling and thin brass ones, all stopping people, and the yellow path from the gates to the stairs', () => {
  const s = built('KG27', undefined, kajang), tulips = s.stands.filter((q) => SQUARE(q, 0.78)), thin = s.stands.filter((q) => SQUARE(q, 0.5));
  assert.ok(tulips.length >= 2, `${tulips.length} big columns`);
  assert.ok(thin.length >= 4, `${thin.length} thin columns`);
  assert.ok(painted(s, 0xd3d6d8).length > 0 && painted(s, 0xb0a07f).length > 0, 'the columns are drawn');
  const path = painted(s, 0xe0c24a);
  assert.ok(path.length >= 16, `${path.length} corners of the path`);
  assert.ok(path.every(([, y]) => y < 0.1), 'the path lies on the floor of the hall');
});

test('the hall of a raised Putrajaya station has thick sand columns that open towards the ceiling, cream path for blind people on a dark floor, and big black fans between the columns', () => {
  const s = built('PY14', undefined, putrajaya), columns = s.stands.filter((q) => SQUARE(q, 0.88));
  assert.ok(columns.length >= 4, `${columns.length} columns`);
  assert.ok(painted(s, 0xd9c9a4).length > 0, 'the columns are drawn');
  assert.ok(painted(s, 0xeee3b0).length >= 16, 'the path is drawn');
  const fans = painted(s, 0x2b2f33);
  assert.ok(fans.length >= 3 * 8, `${fans.length} corners of the fans`);
  const sand = hue(putrajaya.inside.floor);
  assert.ok(sand[0] < 0x60 && sand[1] < 0x60 && sand[2] < 0x60, 'the floor of the hall is dark grey');
});

test('the walls around the stairs of a hall have the colour of the line: slate grey at the Kajang Line, sand at the Putrajaya Line', () => {
  assert.equal(kajang.inside.stairs, 0x5a6068);
  assert.equal(putrajaya.inside.stairs, 0xcdb98a);
  for (const [code, file] of [['KG27', kajang], ['PY14', putrajaya]]) {
    const s = built(code, undefined, file);
    assert.ok(painted(s, file.inside.stairs, 'outer').length > 8, `${code}: no wall in the colour of the stairs`);
  }
});

test('at PY15 the street is level with the hall: the name board over the exit has a bar behind it and a post at each end', () => {
  const s = built('PY15', undefined, putrajaya), { hall } = s.L, { shape, drop } = s.exits[0];
  assert.ok(drop <= 0.4 && shape.step[0] === 0, 'a level way out along the hall, as this test expects');
  const v = shape.top[1] + shape.step[1] * (shape.run + 0.36 - 0.08); // the middle of the bar, 8 cm behind the board
  const frame = painted(s, 0x2b2f33, 'inner').filter(([, , w]) => Math.abs(w - v) < 0.1);
  assert.ok(frame.length >= 16, `${frame.length} corners of the bar and the posts`);
  const [us, ys] = [frame.map((p) => p[0]), frame.map((p) => p[1])];
  assert.ok(Math.min(...us) <= -1.95 && Math.max(...us) >= 1.95, 'wider than the board (3.6 m)');
  assert.ok(Math.min(...ys) <= hall.y - 0.25, 'the posts reach the ground');
  assert.ok(Math.max(...ys) >= hall.y + 2.7, 'the bar is as high as the board');
});

test('Kwasa Damansara has thick columns in pale olive green in its hall, and no stripes on the floor', () => {
  const s = built('KG04', undefined, kwasa), thick = s.stands.filter((q) => SQUARE(q, 0.98)); // 0.9 m and 4 cm each side that stop people
  assert.ok(thick.length >= 4, `${thick.length} thick columns`);
  assert.ok(painted(s, 0xa3b080).length > 0, 'the columns are drawn in olive green');
  assert.equal(painted(s, 0x70727a).length, 0, 'there are no dark stripes on the floor');
  assert.ok(painted(s, 0xe0c24a).length >= 16, 'the yellow path is still there');
  assert.equal(kwasa.platform, kajang.platform, 'the platform is the line\'s');
});

test('Kota Damansara and Phileo Damansara have a dark floor in the hall, with the columns and the path of the line', () => {
  const grey = hue(dark.inside.floor);
  assert.ok(grey[0] < 0x50 && grey[1] < 0x50 && grey[2] < 0x50, 'the floor is dark');
  for (const code of ['KG06', 'KG12']) {
    const s = built(code, undefined, dark);
    assert.equal(painted(s, 0x70727a).length, 0, `${code}: no stripes on the floor`);
    assert.ok(s.stands.filter((q) => SQUARE(q, 0.5)).length >= 2, `${code}: the thin columns stand`);
    assert.ok(painted(s, 0xe0c24a).length >= 16, `${code}: the yellow path`);
  }
  for (const key of ['signs', 'seat', 'platform', 'shell', 'entrances', 'room']) assert.equal(dark[key], kajang[key], `${key} is the line's`);
});

test('Jinjang has a pale floor with a dark path for blind people, white columns and white walls in its hall, the rest of the Putrajaya Line', () => {
  const grey = hue(jinjang.inside.floor);
  assert.ok(grey.every((c) => c > 0xb8), 'the floor is pale');
  assert.ok(jinjang.inside.walls !== putrajaya.inside.walls && jinjang.inside.more !== putrajaya.inside.more, 'walls and columns are its own');
  const s = built('PY11', undefined, jinjang), columns = s.stands.filter((q) => SQUARE(q, 0.88));
  assert.ok(columns.length >= 4, `${columns.length} columns`);
  assert.ok(painted(s, 0xe6e5e1).length > 0, 'white columns and walls are drawn');
  assert.equal(painted(s, 0xeee3b0).length, 0, 'there is no cream path on the pale floor');
  assert.ok(painted(s, 0x5d6064).length >= 16, 'the dark path is drawn');
  assert.ok(painted(s, 0x2b2f33).length >= 3 * 8, 'the black fans are still there');
  for (const key of ['signs', 'seat', 'platform', 'shell', 'entrances', 'room']) assert.equal(jinjang[key], putrajaya[key], `${key} is the line's`);
});

test('three raised stations of the Putrajaya Line have seat blocks in colours of their own, the others have red ones', () => {
  const want = { PY06: [0xe2561f, 0x2447b5], PY10: [0xc8302f, 0xe8a317], PY12: [0x1f4fb0, 0xf2b705] };
  for (const [code, [front, back]] of Object.entries(want)) {
    const file = SMALL_SEATS[code], s = built(code, undefined, file), island = s.L.platforms.some((p) => p.edges[0] >= 0 && p.edges[1] >= 0);
    assert.ok(file.codes.includes(code), `${code} is in the codes of its file`);
    assert.ok(painted(s, front).length >= 8, `${code}: seats in the first colour`);
    if (island) assert.ok(painted(s, back).length >= 8, `${code}: seats in the second colour`);
    assert.ok(s.stands.some((q) => Math.abs(q[1] - q[0] - 2.2) < 0.01), `${code}: the seats stop people`);
    for (const key of ['signs', 'seat', 'inside', 'shell', 'entrances', 'room']) assert.equal(file[key], putrajaya[key], `${code}: ${key} is the line's`);
    assert.notEqual(file.platform.stands, putrajaya.platform.stands, `${code}: its own seats`);
    assert.equal(file.platform.more, putrajaya.platform.more, `${code}: the chevrons are the line's`);
  }
  const s = built('PY14', undefined, putrajaya);
  assert.ok(painted(s, 0xc8302f).length >= 8, 'red seats at the others');
});

test('the underside of the roof of a raised Kajang station is dusty pink near both eaves and pale grey in the middle, and not so at Putrajaya', () => {
  const pink = 0xd2a8c4, s = built('KG27', undefined, kajang), corners = painted(s, pink, 'outer'), m = (s.L.v0 + s.L.v1) / 2;
  assert.ok(corners.length >= 8, `${corners.length} corners of pink soffit`);
  assert.ok(corners.some((c) => c[2] < m - 3) && corners.some((c) => c[2] > m + 3), 'on both slopes');
  assert.ok(painted(s, 0xb3bbc1, 'outer').length >= 8, 'pale grey in the middle');
  assert.equal(painted(built('PY14', undefined, putrajaya), pink, 'outer').length, 0, 'no pink at Putrajaya');
  const slope = { shape: 'gable', eave: 3.9, ridge: 5.9, skylight: 1.0, over: 0.55 }, { pts } = sectionOf(s.L, slope);
  assert.ok(corners.every((c) => c[1] <= heightAt(pts, c[2]) + 0.01), 'under the roof');
});

test('Taman Connaught has steel blue thin columns and pale blue-grey big ones in its hall, no brass, and the stripes and the path of the line', () => {
  const s = built('KG26', undefined, connaught), tulips = s.stands.filter((q) => SQUARE(q, 0.78)), thin = s.stands.filter((q) => SQUARE(q, 0.5));
  assert.ok(tulips.length >= 2 && thin.length >= 4, `${tulips.length} big columns, ${thin.length} thin ones`);
  assert.ok(painted(s, 0xb6c4cf).length > 0 && painted(s, 0x6c8fa8).length > 0, 'the blue columns are drawn');
  assert.equal(painted(s, 0xb0a07f).length, 0, 'no brass');
  assert.ok(painted(s, 0x70727a).length > 0, 'the stripes of the floor stay');
  assert.ok(painted(s, 0xe0c24a).length >= 16, 'the yellow path stays');
  for (const key of ['signs', 'seat', 'platform', 'shell', 'entrances', 'room']) assert.equal(connaught[key], kajang[key], `${key} is the line's`);
});
