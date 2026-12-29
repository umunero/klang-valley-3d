// Renders every sound into memory with a made-up game, measures it and draws its waveform and
// spectrogram. In the console: await test() or await test(['ride']); show(1) shows the next page.

import { stationLayout } from '../shared/station.js';
import { Sound } from '../src/core/sound.js';
import { passBy, airBrake } from '../src/core/sounds/city.js';
import { airRelease, doorShut, doorSlide } from '../src/core/sounds/doors.js';
import { doorBeeps, gateBeep, horn, melody, tap } from '../src/core/sounds/tones.js';
import { bird } from '../src/core/sounds/wildlife.js';
import { SIZE } from '../src/life/avatar-dress.js';
import { rate } from '../src/life/gait.js';
import { loadData } from '../src/load.js';
import { Network } from '../src/transit/network.js';

const FULL = 44100;
let RATE = FULL;
const data = await loadData('transit.bin');
const network = () => new Network(data);

// ---------- a made-up game ----------

// One square of city around the start: a road, some trees and, to the north, grass.
function fakeTile(ox, oz, { road = null, away = 18, trees = 0, lawn = false }) {
  const tile = { ox, oz, graph: null, trees: null, lawn: null };
  if (road !== null) {
    const edges = [], pts = [];
    const add = (cls, ax, az, bx, bz) => {
      edges.push(0, 1, cls, 0, 2, 70, 0, pts.length / 3, 9);
      for (let i = 0; i < 9; i++) pts.push(ox + ax + ((bx - ax) * i) / 8, 0, oz + az + ((bz - az) * i) / 8);
    };
    add(road, 100, 500 + away, 900, 500 + away);
    add(5, 560, 100, 560, 900);
    add(5, 100, 430, 900, 430);
    tile.graph = { edges: Int32Array.from(edges), pts: Float32Array.from(pts) };
  }
  const rows = new Float32Array(trees * 6);
  for (let i = 0; i < trees; i++) {
    const a = i * 2.4, r = 55 * Math.sqrt((i + 0.5) / trees);
    rows.set([500 + Math.cos(a) * r, 0, 500 + Math.sin(a) * r, 1, 0, 0], i * 6);
  }
  tile.trees = [rows, new Float32Array(0)];
  if (lawn) tile.lawn = new Uint8Array(500 * 500).fill(200);
  return tile;
}

function fakeGame(net, around = {}) {
  let tile = fakeTile(-500, -500, around);
  return {
    network: net, hours: 16, paused: false, mode: null,
    player: { x: 0, y: 0, z: 0, turn: 0, speed: 0, step: 0, stride: 0, ground: true },
    follow: { yaw: 0, first: false },
    terrain: { at: () => 0 },
    world: { tileAt: () => tile },
    travel: { ride: null, room: null, at: null, inside: 0 },
    trains: { frame: 1 },
    // somewhere else in the city
    place(x, z, what) {
      tile = fakeTile(x - 500, z - 500, what);
      this.player.x = x;
      this.player.z = z;
    },
  };
}

// Stands in for the voices of the browser and writes down what was said.
function fakeSpeech(said, ctx, langs = ['ms-MY', 'en-GB']) {
  return {
    getVoices: () => langs.map((lang) => ({ lang, name: lang })),
    speak: (u) => u.text.trim() && said.push({ at: +ctx.currentTime.toFixed(1), lang: u.lang, text: u.text }),
    cancel: () => {},
  };
}

function walk(game, speed, dt) {
  const p = game.player;
  p.speed = speed;
  if (speed > 0.2) p.step += dt * Math.PI * rate(speed / SIZE, speed < 2.7 ? 0 : 1);
}

// ---------- rides and platforms from the real timetable ----------

function findStop(net, lineId, from, to) {
  const line = net.lines.find((l) => l.id === lineId);
  for (const list of line.stops) {
    const i = list.findIndex((q) => q.station.name === from);
    if (i >= 0 && list[i + 1]?.station.name === to) return { line, a: list[i], b: list[i + 1] };
  }
  throw new Error(`no ride ${from} - ${to} on ${lineId}`);
}

// Sets the clock so that train 0 is `before` seconds from stopping at a.
const setClock = (net, line, a, before) => (net.clock = (((a.arrive - before - line.offset) % line.loop) + line.loop) % line.loop);

function startRide(game, lineId, from, to, before = 4) {
  const net = game.network;
  const { line, a, b } = findStop(net, lineId, from, to);
  setClock(net, line, a, before);
  const ride = { line, k: 0, camera: 0, now: net.train(line, 0, {}) };
  game.mode = ride;
  game.travel.ride = ride;
  return { ride, line, a, b, seconds: before + (b.arrive - a.arrive) };
}

function rideTick(game, dt) {
  const net = game.network, ride = game.travel.ride;
  net.clock += dt;
  net.train(ride.line, ride.k, ride.now);
  const path = ride.line.paths[ride.now.d];
  const under = path.deep.some(([x, y]) => ride.now.s > x + 10 && ride.now.s < y - 10);
  game.travel.inside += ((under ? 1 : 0) - game.travel.inside) * Math.min(1, dt * 4);
  path.at(ride.now.s, pos);
  Object.assign(game.player, { x: pos[0], y: pos[1] + 1, z: pos[2], speed: 0 });
}
const pos = [0, 0, 0];

// The player waits on a platform: the same edges the game would give.
function onPlatform(game, lineId, from, to, before) {
  const net = game.network;
  const { line, a } = findStop(net, lineId, from, to);
  setClock(net, line, a, before);
  const st = a.station;
  const L = stationLayout(st);
  const edges = L.platforms.flatMap((p, i) => [-1, 1].map((side, k) => ({ p, platform: i, side, track: p.edges[k] })))
    .filter((e) => e.track >= 0)
    .map((e) => ({ ...e, stops: net.lines.flatMap((l) => l.stops.flat()).filter((q) => q.station === st && q.track === e.track).map((q) => ({ ...q })) }));
  const edge = edges.find((e) => e.stops.some((q) => q.line === line && q.d === a.d));
  const v = edge.side < 0 ? edge.p.a(0) + 1.6 : edge.p.b(0) - 1.6;
  game.travel.at = { s: { st, L, exits: [] }, u: 0, v, on: true, edges: edges.filter((e) => e.platform === edge.platform) };
  Object.assign(game.player, { x: st.x - st.tz * v, y: st.y + 1.05, z: st.z + st.tx * v });
  const stop = edge.stops.find((q) => q.line === line && q.d === a.d);
  const now = {};
  return (dt) => {
    net.clock += dt;
    game.trains.frame++;
    net.train(line, 0, now);
    stop.train = now.stop && now.stop.station === st && now.d === a.d ? { k: 0, doors: now.doors, left: now.left, frame: game.trains.frame } : null;
  };
}

// ---------- the scenes ----------

const once = (at, run) => ({ at, run });

// each: seconds to render, around: the made-up surroundings, set: before it starts,
// tick: every step, events: single things at a moment
const SCENES = {
  'street by day, big road': { seconds: 20, around: { road: 2, trees: 20 } },
  'quiet park, 7:30': { seconds: 20, around: { road: 5, away: 90, trees: 110 }, set: (g) => (g.hours = 7.5) },
  'street at night, 23:00': { seconds: 20, around: { road: 5, trees: 30 }, set: (g) => (g.hours = 23) },
  'trees at night, 20:00': { seconds: 12, around: { trees: 110 }, set: (g) => (g.hours = 20) },
  'high above the city': { seconds: 12, around: { road: 2 }, set: (g) => (g.player.y = 80) },
  'heavy rain': { seconds: 10, around: { road: 3 }, set: (g, s) => s.setRain(1) },
  'walk, then run (street)': {
    seconds: 9, around: {},
    tick: (g, s, t, dt) => walk(g, t < 0.3 ? 0 : t < 4.5 ? 1.7 : 7.2, dt),
  },
  'walk on grass': { seconds: 6, around: { lawn: true }, tick: (g, s, t, dt) => walk(g, 1.7, dt) },
  'walk in an underground hall': {
    seconds: 6, around: {},
    set: (g) => {
      const st = g.network.stations.find((q) => q.name === 'KLCC');
      g.travel.room = { st };
      g.travel.inside = 1;
    },
    tick: (g, s, t, dt) => walk(g, 1.7, dt),
  },
  'jump and land': {
    seconds: 3, around: {},
    tick: (g, s, t) => (g.player.ground = !(t > 0.5 && t < 1.3) && !(t > 1.8 && t < 2.3)),
  },
  birds: {
    seconds: 14, around: {}, set: (g) => (g.hours = 3),
    events: ['sparrow', 'myna', 'koel', 'dove'].map((kind, i) => once([0.2, 1.8, 5, 10][i], (s) => bird(s, kind, { pan: i / 3 - 0.5, far: 0.2 }))),
  },
  'car, then motorbike passing': {
    seconds: 14, around: {},
    events: [once(0.2, (s) => passBy(s, { away: 9, speed: 12, loud: 0.34 })), once(7, (s) => passBy(s, { away: 9, speed: 14, bike: true, loud: 0.34 })), once(5.5, (s) => airBrake(s, -0.5, 0.04))],
  },
  'train passing outside': {
    seconds: 24, around: {},
    set: (g) => {
      // beside the Kelana Jaya line, 18 m from the track, between two stations
      const { line, a, b } = findStop(g.network, 'KJ', 'Kerinchi', 'Abdullah Hukum');
      const path = line.paths[a.d];
      const s = (a.s + b.s) / 2, p = path.at(s, [0, 0, 0]), q = path.at(s + 5, [0, 0, 0]);
      const dx = q[0] - p[0], dz = q[2] - p[2], l = Math.hypot(dx, dz);
      Object.assign(g.player, { x: p[0] - (dz / l) * 18, y: p[1] - 9, z: p[2] + (dx / l) * 18 });
      g.terrain.at = () => p[1] - 9;
      // find when train 0 is there
      const leg = line.legs.find((q2) => q2.to === b);
      let at = leg.t0;
      const probe = {};
      for (; at < leg.t1; at += 0.5) {
        g.network.clock = at - line.offset + line.loop;
        if (g.network.train(line, 0, probe).s > s) break;
      }
      g.network.clock = at - 12 - line.offset + line.loop;
    },
    tick: (g, s, t, dt) => (g.network.clock += dt),
  },
  'train stops at your platform': {
    seconds: 52, around: {},
    set: (g, s, run) => (run.platform = onPlatform(g, 'KJ', 'Bangsar', 'KL Sentral', 7)),
    tick: (g, s, t, dt, run) => run.platform(dt),
  },
  'ride LRT Kelana Jaya (tunnel)': {
    seconds: 130, around: {},
    set: (g, s, run) => (run.ride = startRide(g, 'KJ', 'KLCC', 'Ampang Park', 4)),
    tick: (g, s, t, dt) => rideTick(g, dt),
  },
  'ride MRT (into the tunnel)': {
    seconds: 150, around: {},
    set: (g, s, run) => (run.ride = startRide(g, 'KG', 'Semantan', 'Muzium Negara', 4)),
    tick: (g, s, t, dt) => rideTick(g, dt),
  },
  'underground hall and escalator': {
    seconds: 16, around: {},
    set: (g, s, run) => {
      const net = g.network;
      const st = net.stations.find((q) => q.name === 'KLCC');
      run.st = st;
      g.travel.room = { st, lifts: [{ x: 17.5, z: 0, k: 1, y: 1.05, platform: 0 }] };
      g.travel.inside = 1;
    },
    tick: (g, s, t, dt, run) => {
      // walk up to the escalator
      const { st } = run;
      const u = -6 + t * 1.3;
      Object.assign(g.player, { x: st.x + st.tx * u, z: st.z + st.tz * u, y: st.y + 1.05 });
      walk(g, t > 2 && t < 14 ? 1.5 : 0, dt);
    },
  },
  'ticket gate': {
    seconds: 4, around: {},
    set: (g) => {
      g.travel.at = { hall: true, u: 0, v: 0, s: { L: { v0: -10, v1: 10 }, exits: [{ u: 0, side: 1 }] } };
    },
    tick: (g, s, t) => (g.travel.at.v = 5.5 + t * 1.6),
  },
  'drive a car': {
    seconds: 24, around: { road: 3 },
    set: (g) => (g.mode = { isCar: true, speed: 0 }),
    tick: (g, s, t) => (g.mode.speed = t < 2 ? 0 : t < 14 ? Math.min(23, (t - 2) * 2.1) : t < 18 ? 23 : Math.max(0, 23 - (t - 18) * 4.5)),
    events: [once(16, (s) => s.play('horn'))],
  },
  'ride a motorbike': {
    seconds: 14, around: { road: 3 },
    set: (g) => (g.mode = { isCar: true, bike: true, speed: 0 }),
    tick: (g, s, t) => (g.mode.speed = t < 1.5 ? 0 : t < 9 ? (t - 1.5) * 2.6 : Math.max(0, 19.5 - (t - 9) * 4)),
  },
  'door chimes, slide, beeps': {
    seconds: 12, around: {}, set: (g) => (g.hours = 3),
    events: [
      once(0.1, (s) => melody(s, 'open', { echo: 0.15 })), once(1.6, (s) => doorSlide(s, true)), once(4, (s) => melody(s, 'close', { echo: 0.15 })),
      once(5.6, (s) => doorBeeps(s, { echo: 0.12 })), once(5.6, (s) => doorSlide(s, false)), once(7.8, (s) => doorShut(s)),
      once(9, (s) => airRelease(s)), once(10.4, (s) => melody(s, 'speak', { loud: 0.09 })),
    ],
  },
  'screen sounds, gate, horn': {
    seconds: 6, around: {}, set: (g) => (g.hours = 3),
    events: [once(0.2, (s) => tap(s)), once(0.7, (s) => s.play('tap')), once(1.2, (s) => s.play('open')), once(2, (s) => s.play('arrive')), once(3.8, (s) => gateBeep(s)), once(4.6, (s) => horn(s))],
  },
  'a whole visit': {
    seconds: 112, around: { road: 2, trees: 35 },
    set: (g, s, run) => (run.stage = 0),
    // street by day, walking, the same street at night, down into KLCC, one ride to Ampang Park
    tick: (g, s, t, dt, run) => {
      const stage = t < 14 ? 0 : t < 24 ? 1 : t < 34 ? 2 : t < 48 ? 3 : 4;
      if (stage !== run.stage) {
        run.stage = stage;
        if (stage === 2) g.hours = 22.5;
        if (stage === 3) {
          g.hours = 16;
          const st = g.network.stations.find((q) => q.name === 'KLCC');
          g.travel.room = { st, lifts: [{ x: 17.5, z: 0, k: 1, y: 1.05, platform: 0 }] };
          g.travel.at = { on: false };
          Object.assign(g.player, { x: st.x, y: st.y + 1.05, z: st.z });
        }
        if (stage === 4) {
          g.travel.room = g.travel.at = null;
          startRide(g, 'KJ', 'KLCC', 'Ampang Park', 2);
        }
      }
      if (stage === 3) g.travel.inside = Math.min(1, g.travel.inside + dt * 2);
      // after half a minute of riding, skip to just before the next station
      if (stage === 4 && !run.skipped && t > 80 && !g.travel.ride.now.stop) {
        run.skipped = true;
        g.network.clock += Math.max(0, g.travel.ride.now.left - 14);
      }
      if (stage === 4) rideTick(g, dt);
      else walk(g, stage === 1 || (stage === 3 && t < 45) ? 1.7 : 0, dt);
    },
  },
};

// ---------- rendering and measuring ----------

async function render(name) {
  const scene = SCENES[name];
  // long scenes are rendered a little more coarsely, so they are done within a minute
  const long = scene.seconds > 60;
  RATE = long ? 32000 : FULL;
  const STEP = long ? 0.1 : 0.05;
  const ctx = new OfflineAudioContext(2, RATE * scene.seconds, RATE);
  const said = [];
  const game = fakeGame(network(), scene.around);
  const sound = new Sound(game, { context: ctx, speech: fakeSpeech(said, ctx) });
  sound.set({ on: true, voice: true, volume: 1 });
  const run = {};
  scene.set?.(game, sound, run);
  const events = [...(scene.events ?? [])].sort((a, b) => a.at - b.at);
  let next = 0, cost = 0, ticks = 0;
  const alive = new Set();
  const tick = (t) => {
    scene.tick?.(game, sound, t, STEP, run);
    while (next < events.length && events[next].at <= t) events[next++].run(sound);
    const from = performance.now();
    sound.update(STEP);
    cost += performance.now() - from;
    ticks++;
    for (const [k, v] of Object.entries(sound.layers)) if (v) alive.add(k);
  };
  for (let k = 1; k * STEP < scene.seconds - 0.01; k++) {
    ctx.suspend(k * STEP).then(() => {
      tick(k * STEP);
      ctx.resume();
    });
  }
  tick(0);
  const from = performance.now();
  const buffer = await ctx.startRendering();
  return { name, buffer, said, errors: sound.errors, alive: [...alive], update: cost / ticks, speed: scene.seconds / ((performance.now() - from) / 1000) };
}

const db = (x) => (x > 0 ? +(20 * Math.log10(x)).toFixed(1) : -120);

function measure({ buffer }) {
  const L = buffer.getChannelData(0), R = buffer.getChannelData(1);
  const window_ = Math.floor(RATE * 0.4);
  let peak = 0, sum = 0, jump = 0, loudest = 0, part = 0, bad = 0;
  for (let i = 0; i < L.length; i++) {
    const a = Math.abs(L[i]), b = Math.abs(R[i]);
    if (!Number.isFinite(L[i]) || !Number.isFinite(R[i])) bad++;
    peak = Math.max(peak, a, b);
    const e = (L[i] * L[i] + R[i] * R[i]) / 2;
    sum += e;
    part += e;
    if ((i + 1) % window_ === 0) {
      loudest = Math.max(loudest, part / window_);
      part = 0;
    }
    if (i) jump = Math.max(jump, Math.abs(L[i] - L[i - 1]), Math.abs(R[i] - R[i - 1]));
  }
  return { peak: db(peak), rms: db(Math.sqrt(sum / L.length)), loudest: db(Math.sqrt(loudest)), jump: +jump.toFixed(3), bad };
}

// Radix-2 transform, in place.
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) [re[i], re[j], im[i], im[j]] = [re[j], re[i], im[j], im[i]];
  }
  for (let len = 2; len <= n; len <<= 1) {
    const a = (-2 * Math.PI) / len;
    for (let i = 0; i < n; i += len) {
      for (let k = 0; k < len / 2; k++) {
        const c = Math.cos(a * k), s = Math.sin(a * k);
        const x = i + k, y = x + len / 2;
        const tr = re[y] * c - im[y] * s, ti = re[y] * s + im[y] * c;
        re[y] = re[x] - tr;
        im[y] = im[x] - ti;
        re[x] += tr;
        im[x] += ti;
      }
    }
  }
}

function draw(result, numbers, wide) {
  const W = wide ? 1360 : 672, WAVE = 62, SPEC = 150;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = WAVE + SPEC + 14;
  const g = canvas.getContext('2d');
  const L = result.buffer.getChannelData(0), R = result.buffer.getChannelData(1);
  g.fillStyle = '#101316';
  g.fillRect(0, 0, W, canvas.height);
  // waveform: full height is -6 dB, both ears
  g.fillStyle = '#7fc8a9';
  const per = L.length / W;
  for (let x = 0; x < W; x++) {
    let lo = 0, hi = 0;
    for (let i = Math.floor(x * per); i < (x + 1) * per && i < L.length; i++) {
      lo = Math.min(lo, L[i], R[i]);
      hi = Math.max(hi, L[i], R[i]);
    }
    g.fillRect(x, WAVE / 2 - hi * WAVE, 1, Math.max(1, (hi - lo) * WAVE));
  }
  // spectrogram: 30 Hz at the bottom to 16 kHz at the top, logarithmic
  const N = 4096;
  const image = g.createImageData(W, SPEC);
  const re = new Float64Array(N), im = new Float64Array(N);
  for (let x = 0; x < W; x++) {
    const from = Math.floor(((x + 0.5) / W) * L.length) - N / 2;
    for (let i = 0; i < N; i++) {
      const k = from + i;
      re[i] = k >= 0 && k < L.length ? ((L[k] + R[k]) / 2) * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N)) : 0;
      im[i] = 0;
    }
    fft(re, im);
    for (let y = 0; y < SPEC; y++) {
      const f0 = 30 * (16000 / 30) ** ((SPEC - 1 - y) / SPEC), f1 = 30 * (16000 / 30) ** ((SPEC - y) / SPEC);
      let m = 0;
      for (let b = Math.floor((f0 / RATE) * N); b <= Math.ceil((f1 / RATE) * N); b++) m = Math.max(m, Math.hypot(re[b], im[b]));
      const v = Math.max(0, Math.min(1, (20 * Math.log10(m / (N / 4) + 1e-9) + 100) / 80));
      const p = (y * W + x) * 4;
      image.data[p] = 255 * Math.min(1, v * v * 1.9);
      image.data[p + 1] = 255 * Math.max(0, v * 1.7 - 0.7);
      image.data[p + 2] = 255 * Math.max(0, Math.sin(v * Math.PI * 0.9) * 0.75);
      image.data[p + 3] = 255;
    }
  }
  g.putImageData(image, 0, WAVE);
  g.fillStyle = '#9aa0a6';
  g.font = '10px system-ui';
  for (const f of [100, 1000, 10000]) {
    const y = WAVE + SPEC - (Math.log(f / 30) / Math.log(16000 / 30)) * SPEC;
    g.fillRect(0, y, 6, 1);
    g.fillText(f >= 1000 ? `${f / 1000}k` : f, 8, y + 3);
  }
  const every = result.buffer.duration > 60 ? 20 : result.buffer.duration > 12 ? 4 : 1;
  for (let t = 0; t < result.buffer.duration; t += every) g.fillText(`${t}s`, (t / result.buffer.duration) * W, canvas.height - 3);
  const figure = document.createElement('figure');
  const caption = document.createElement('figcaption');
  caption.textContent = `${result.name} · peak ${numbers.peak} dB · rms ${numbers.rms} dB · loudest ${numbers.loudest} dB`;
  figure.append(caption, canvas);
  return figure;
}

// every scene rendered so far, in the order of the list
const drawn = new Map();
window.show = (page = 0, per = 8) => {
  const cards = Object.keys(SCENES).filter((n) => drawn.has(n)).map((n) => drawn.get(n));
  document.querySelector('#live').style.display = 'none';
  document.querySelector('#table').style.display = 'none';
  document.querySelector('#cards').replaceChildren(...cards.slice(page * per, page * per + per));
  return `page ${page + 1} of ${Math.ceil(cards.length / per)}`;
};
window.showTable = () => {
  document.querySelector('#live').style.display = 'none';
  document.querySelector('#cards').replaceChildren();
  document.querySelector('#table').style.display = '';
};

window.results = {};
window.test = async (only) => {
  const names = Object.keys(SCENES).filter((n) => !only || only.some((o) => n.includes(o)));
  const cards = [];
  const rows = [], said = {};
  for (const name of names) {
    document.querySelector('#state').textContent = `rendering ${name} ...`;
    const result = await render(name);
    window.results[name] = result;
    const numbers = measure(result);
    rows.push({ name, seconds: SCENES[name].seconds, ...numbers, errors: result.errors, updateMs: +result.update.toFixed(3), realtime: Math.round(result.speed), layers: result.alive.join(' ') });
    if (result.said.length) said[name] = result.said;
    cards.push(draw(result, numbers, false));
    drawn.set(name, cards[cards.length - 1]);
  }
  document.querySelector('#cards').replaceChildren(...cards);
  const table = document.createElement('table');
  table.innerHTML = `<tr>${Object.keys(rows[0]).map((k) => `<th>${k}</th>`).join('')}</tr>` +
    rows.map((r) => `<tr>${Object.entries(r).map(([k, v]) => `<td class="${(k === 'peak' && v > -1) || (k === 'errors' && v) || (k === 'bad' && v) ? 'bad' : ''}">${v}</td>`).join('')}</tr>`).join('');
  document.querySelector('#table').replaceChildren(table);
  document.querySelector('#state').textContent = 'done';
  return { rows, said };
};

// ---------- playing by ear ----------

let live = null;
function start() {
  if (!live) {
    const game = fakeGame(network(), { road: 2, trees: 40 });
    const sound = new Sound(game);
    live = { game, sound, scene: null, t: 0, run: {} };
    let last = performance.now();
    const frame = (now) => {
      requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const scene = SCENES[live.scene];
      live.t += dt;
      scene?.tick?.(live.game, live.sound, live.t, dt, live.run);
      live.sound.update(dt);
    };
    requestAnimationFrame(frame);
  }
  live.sound.unlock();
  return live;
}

function button(holder, text, run) {
  const b = document.createElement('button');
  b.textContent = text;
  b.onclick = run;
  document.querySelector(holder).append(b);
}

for (const name of Object.keys(SCENES)) {
  button('#scenes', name, () => {
    const l = start();
    const scene = SCENES[name];
    const fresh = fakeGame(network(), scene.around);
    Object.assign(l.game, fresh);
    l.sound.setRain(0);
    l.scene = name;
    l.t = 0;
    l.run = {};
    scene.set?.(l.game, l.sound, l.run);
    for (const e of scene.events ?? []) setTimeout(() => e.run(l.sound), e.at * 1000);
  });
}
for (const name of ['tap', 'open', 'arrive', 'horn', 'step', 'gate', 'chime-open', 'chime-close', 'beeps']) button('#shots', name, () => start().sound.play(name));
button('#shots', 'say (Malay, English)', () => {
  const { sound } = start();
  sound.announcer.announce({ ms: 'Stesen berikutnya, KLCC.', en: 'Next station, KLCC.' });
});
document.querySelector('#run').onclick = () => window.test();
window.ready = true;
