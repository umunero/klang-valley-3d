// Test page for the screens: the real network, the real map pictures and a pretend game.
// window.test.set('train') and the like switch between situations; ?nobar hides the buttons.

import { Input } from '../src/core/input.js';
import { loadData, loadGround } from '../src/load.js';
import { Network } from '../src/transit/network.js';
import { Ride } from '../src/transit/travel.js';
import { UI } from '../src/ui/ui.js';
import { Pieces } from '../src/world/pieces.js';
import { TILE, tileKey } from '../shared/geo.js';
import { stationLayout, toWorld } from '../shared/station.js';
import { unpackHeights } from '../shared/terrain.js';

const query = new URLSearchParams(location.search);
const real = import.meta.glob('../src/transit/{planner,guide}.js');

// ---------- a picture behind the screens ----------

const canvas = document.querySelector('#view canvas');

function backdrop(hours) {
  const w = (canvas.width = innerWidth), h = (canvas.height = innerHeight);
  const g = canvas.getContext('2d');
  const day = hours > 7 && hours < 19;
  const sky = g.createLinearGradient(0, 0, 0, h * 0.62);
  sky.addColorStop(0, day ? '#8fb8da' : '#0a1020');
  sky.addColorStop(1, day ? '#eef1ee' : '#2b2f42');
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
  let seed = 7;
  const next = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  for (let x = -20; x < w; x += 46) {
    const tall = h * (0.12 + next() * 0.3);
    g.fillStyle = day ? ['#b9b4a8', '#8d9aa3', '#d6d2c6', '#6f7d86'][Math.floor(next() * 4)] : '#161b28';
    g.fillRect(x, h * 0.62 - tall, 40, tall);
    g.fillStyle = day ? 'rgb(39 49 58 / 0.55)' : next() > 0.5 ? '#e8c77a' : '#3a4358';
    for (let y = h * 0.62 - tall + 8; y < h * 0.6; y += 12) g.fillRect(x + 5, y, 30, 4);
  }
  g.fillStyle = day ? '#77776f' : '#1d2026';
  g.fillRect(0, h * 0.62, w, h * 0.38);
  g.fillStyle = day ? '#cdc9bc' : '#34353a';
  for (let k = -6; k <= 6; k++) {
    g.beginPath();
    g.moveTo(w / 2 + k * 14, h * 0.62);
    g.lineTo(w / 2 + k * 220, h);
    g.lineTo(w / 2 + k * 220 + 6, h);
    g.fill();
  }
  g.fillStyle = '#e8b23a'; // the player
  g.fillRect(w / 2 - 14, h * 0.66, 28, 46);
  g.fillStyle = '#b98360';
  g.fillRect(w / 2 - 9, h * 0.66 - 18, 18, 18);
}

// ---------- map pictures from the real worker ----------

async function makeWorld() {
  const [grid, packed] = await Promise.all([loadGround(), loadData('ground.bin', true)]);
  const worker = new Worker(new URL('../src/world/worker.js', import.meta.url), { type: 'module' });
  worker.postMessage({ start: true, grid, heights: unpackHeights(new Int16Array(packed), grid.cols) });
  const jobs = new Map();
  let id = 1, busy = 0;
  worker.onmessage = ({ data }) => {
    busy--;
    jobs.get(data.id)?.(data);
    jobs.delete(data.id);
  };
  const send = (job) => new Promise((done) => {
    jobs.set(id, done);
    busy++;
    worker.postMessage({ id: id++, ...job });
  });
  const near = new Map(), pieces = new Pieces();
  return {
    tiles: new Map(),
    asked: 0,
    async mapImage(tx, tz, size) {
      if (busy > 1) return null;
      this.asked++;
      const out = await send({ map: true, tx, tz, size, packed: await pieces.get(tx, tz) });
      return out.image ?? null;
    },
    // A full tile, for the street names.
    tileAt(x, z) {
      const tx = Math.floor(x / TILE), tz = Math.floor(z / TILE);
      const key = tileKey(tx, tz);
      if (!near.has(key)) {
        near.set(key, null);
        pieces.get(tx, tz).then((packed) => send({ tx, tz, detail: 2, trees: 0.45, paint: 256, avoid: null, packed })).then((out) => near.set(key, out.error ? null : out), () => {});
      }
      return near.get(key);
    },
  };
}

// ---------- the pretend game ----------

async function main() {
  const holder = document.querySelector('#view');
  const input = new Input(canvas);
  if (query.has('touch')) input.touch = true;
  const transit = await loadData('transit.bin');
  const network = new Network(transit);
  const world = await makeWorld();
  network.clock = 4000;

  const game = (window.game = {
    input,
    network,
    world,
    time: 17 * 60 + 4,
    clock: 100,
    busy: false,
    mode: null,
    hints: [],
    player: { x: 330, y: 35, z: 420, turn: -2.2, speed: 0, ground: true },
    follow: { yaw: 0.6, pitch: -0.1, first: false, far: 4.6 },
    travel: { at: null, room: null, ride: null },
    guide: null,
    sound: { unlock() {}, set(o) { this.last = o; } },
    log: [],
    get hours() {
      return (this.time / 60) % 24;
    },
    go(place) {
      this.log.push(['go', place]);
      const s = place.station != null ? network.stations[place.station] : place;
      Object.assign(this.player, { x: s.x, z: s.z });
      return Promise.resolve();
    },
    choose(title, options) {
      return this.ui.choose(title, options);
    },
  });
  holder.dataset.ready = '1';
  const ui = (game.ui = new UI(game));
  const hint = (key, text) => ({ key, text, run: () => game.log.push(['hint', key, text]) });

  // ---------- planner and guide, real ones when they exist ----------

  let planner = null, Guide = null;
  try {
    planner = new (await real['../src/transit/planner.js']()).Planner(network);
    Guide = (await real['../src/transit/guide.js']()).Guide;
  } catch {
    // not written yet: the hand-made route below is used
  }

  const line = (id) => network.lines.find((l) => l.id === id);
  const stopAt = (l, d, name) => l.stops[d].findIndex((q) => q.station.name === name);

  function ride(id, from, to) {
    const l = line(id);
    const d = stopAt(l, 0, from) < stopAt(l, 0, to) ? 0 : 1;
    const i = stopAt(l, d, from), j = stopAt(l, d, to);
    return { kind: 'ride', seconds: network.ride(l.stops[d][i], l.stops[d][j]), line: l.index, d, i, j, stations: l.stops[d].slice(i, j + 1).map((q) => q.station.id), towards: l.ends[d] };
  }

  function fakeGuide() {
    const spot = (x, z, name) => ({ x, z, name });
    const a = ride('KJ', 'KLCC', 'Masjid Jamek'), b = ride('AG', 'Masjid Jamek', 'Chan Sow Lin');
    const legs = [
      { kind: 'walk', seconds: 240, metres: 310, from: spot(330, 420, 'KLCC park'), to: spot(195, -148, 'KLCC'), part: 'in' },
      { kind: 'wait', seconds: 120, line: a.line, d: a.d, towards: a.towards, headway: 180 },
      a,
      { kind: 'change', seconds: 210, metres: 160, from: spot(-1627, 879, 'Masjid Jamek'), to: spot(-1692, 930, 'Masjid Jamek') },
      { kind: 'wait', seconds: 180, line: b.line, d: b.d, towards: b.towards, headway: 360 },
      b,
      { kind: 'walk', seconds: 150, metres: 190, from: spot(446, 3334, 'Chan Sow Lin'), to: spot(520, 3450, 'Jalan Chan Sow Lin'), part: 'out' },
    ];
    const total = legs.reduce((s, l) => s + l.seconds, 0);
    return {
      route: { total, legs },
      index: 0,
      left: total,
      metres: 240,
      text: 'Walk to KLCC, exit A',
      next: 'Then the Kelana Jaya Line to Masjid Jamek',
      target: { x: 195, y: 36, z: -148 },
      done: false,
      stop() {
        game.log.push(['guide stop']);
        this.route = null;
      },
    };
  }

  // ---------- situations ----------

  let move = null; // what changes every frame

  function reset() {
    move = null;
    Object.assign(game, { mode: null, busy: false, hints: [], guide: null });
    Object.assign(game.travel, { at: null, room: null, ride: null });
    input.free = true;
    ui.close();
  }

  function stand(x, z, hours, yaw = 0.6) {
    Object.assign(game.player, { x, z, y: 35, turn: -yaw - Math.PI / 2 });
    game.follow.yaw = yaw;
    game.time = hours * 60 + 4;
    backdrop(hours);
  }

  // A station with its platform edges, like the game builds it.
  function station(name, id) {
    const st = network.stations.find((s) => s.name === name && s.stops.some((q) => network.lines[q.l].id === id));
    const L = stationLayout(st);
    const stops = network.lines.flatMap((l) => l.stops.flat()).filter((q) => q.station === st);
    const edges = L.platforms.flatMap((p, i) => [-1, 1].map((side, k) => ({ p, platform: i, side, track: p.edges[k] })))
      .filter((e) => e.track >= 0)
      .map((e) => ({ ...e, stops: stops.filter((q) => q.track === e.track) }));
    return { id: st.id, name: st.name, st, L, kind: st.kind, edges };
  }

  function platform(name, id, hours, onPlatform = true) {
    const s = station(name, id);
    const [x, z] = toWorld(s.st, 0, (s.L.v0 + s.L.v1) / 2);
    stand(x, z, hours);
    const first = s.edges.filter((e) => e.platform === 0);
    game.travel.at = onPlatform ? { s, on: true, platform: 0, edges: first, u: 0 } : { s, hall: true, u: 0 };
  }

  // A train on a line: the first one that is on its way to (or standing at) the station.
  function board(id, to, { standing = false, d = null } = {}) {
    const l = line(id);
    const now = {};
    for (let t = 0; t < l.loop; t += 2) {
      for (let k = 0; k < l.count; k++) {
        network.clock = 4000 + t;
        network.train(l, k, now);
        const stop = standing ? now.stop : now.next;
        if (stop?.station.name !== to || !!now.stop !== standing || (d != null && now.d !== d)) continue;
        if (standing ? now.doors < 1 : now.left < 25) continue;
        const r = Object.assign(Object.create(Ride.prototype), { line: l, k, now, game, camera: 0, sitting: null, car: 0, x: 0 });
        game.mode = r;
        game.travel.ride = r;
        return r;
      }
    }
    throw new Error(`no train to ${to}`);
  }

  function follow(r) {
    const path = r.line.paths[r.now.d];
    const p = [0, 0, 0], q = [0, 0, 0];
    path.at(r.now.s, p);
    path.at(r.now.s + 5, q);
    const turn = Math.atan2(q[2] - p[2], q[0] - p[0]);
    Object.assign(game.player, { x: p[0], z: p[2], y: p[1], turn });
    game.follow.yaw = -turn - Math.PI / 2;
  }

  function onTrain(id, to, hours, opts) {
    stand(0, 0, hours);
    const r = board(id, to, opts);
    follow(r);
    move = (dt) => {
      network.train(r.line, r.k, r.now);
      follow(r);
      void dt;
    };
    return r;
  }

  const situations = {
    street() {
      stand(330, 420, 17);
      game.hints = [hint('use', 'Sit on the bench'), hint('car', 'Get into the car')];
    },
    night() {
      stand(-1990, 1080, 22);
      game.hints = [hint('car', 'Get into the taxi')];
    },
    platform() {
      platform('Pasar Seni', 'KJ', 9);
      game.hints = [hint('use', 'Get on, to Gombak'), hint('skip', 'Skip the wait')];
    },
    hall() {
      platform('Masjid Jamek', 'AG', 18, false);
      game.hints = [hint('use', 'Change to LRT Kelana Jaya Line')];
    },
    shared() {
      platform('Hang Tuah', 'AG', 12);
    },
    long() {
      platform('Putra Heights', 'KJ', 20.5);
      game.hints = [hint('use', 'Change to LRT Sri Petaling Line'), hint('skip', 'Skip the wait')];
    },
    under() {
      const s = station('KLCC', 'KJ');
      stand(s.st.x, s.st.z, 13);
      game.travel.room = s;
    },
    train() {
      onTrain('KJ', 'KLCC', 8);
      game.hints = [hint('use', 'Sit down'), hint('skip', 'Skip to KLCC')];
    },
    doors() {
      const r = onTrain('KJ', 'Masjid Jamek', 8, { standing: true });
      game.hints = [hint('use', 'Get off at Masjid Jamek')];
      move = () => follow(r);
    },
    mrt() {
      onTrain('KG', 'Pasar Seni', 21, { d: 0 });
    },
    drive() {
      stand(150, 800, 15, 1.2);
      game.mode = { isCar: true, speed: 14.2, road: 'Jalan Raja Chulan', update() {} };
      game.hints = [hint('car', 'Get out')];
      move = (dt) => {
        game.player.x -= dt * 8;
        game.player.z += dt * 3;
      };
    },
    guide() {
      stand(330, 420, 17);
      game.guide = fakeGuide();
      game.hints = [hint('use', 'Sit on the bench')];
    },
    guideride() {
      const r = onTrain('KJ', 'Kampung Baru', 8, { d: stopAt(line('KJ'), 0, 'KLCC') < stopAt(line('KJ'), 0, 'Masjid Jamek') ? 0 : 1 });
      const g = (game.guide = fakeGuide());
      Object.assign(g, { index: 2, left: 960, text: 'Stay on for 3 stops to Masjid Jamek', next: 'Then the Ampang Line to Chan Sow Lin', target: null });
      game.hints = [hint('skip', `Skip to ${r.nextStop().station.name}`)];
    },
    // A route from the real planner, led by the real guide.
    planned() {
      stand(330, 420, 17);
      if (!Guide) throw new Error('no planner yet');
      const guide = new Guide(game, planner);
      guide.start(planner.routes({ x: 330, z: 420, name: 'KLCC park' }, { x: -2000, z: 1070, name: 'Merdeka Square' })[0]);
      game.guide = guide;
      move = (dt) => guide.update(dt);
    },
    // The same guide in a train, on the way to its station.
    plannedride() {
      const r = onTrain('KJ', 'Kampung Baru', 8, { d: stopAt(line('KJ'), 0, 'KLCC') < stopAt(line('KJ'), 0, 'Masjid Jamek') ? 0 : 1 });
      const guide = new Guide(game, planner);
      const to = network.stations.find((s) => s.name === 'Chan Sow Lin' && s.codes.AG);
      guide.start(planner.routes(guide.from(), { station: to.id })[0]);
      game.guide = guide;
      move = (dt) => {
        network.train(r.line, r.k, r.now);
        follow(r);
        guide.update(dt);
      };
    },
    arrived() {
      situations.guide();
      Object.assign(game.guide, { done: true, text: 'You have arrived', next: '' });
    },
    choose() {
      stand(330, 420, 17);
      const ends = (id, d) => `To ${line(id).ends[d]}`;
      ui.choose('Masjid Jamek: where to?', [
        { text: 'Exit A', note: 'Jalan Tun Perak', color: '' },
        { text: 'Exit B', note: 'Masjid Jamek Sultan Abdul Samad', color: '' },
        { text: ends('AG', 0), note: 'LRT Ampang Line', color: line('AG').color },
        { text: ends('SP', 1), note: 'LRT Sri Petaling Line', color: line('SP').color },
        { text: ends('KJ', 0), note: 'LRT Kelana Jaya Line', color: line('KJ').color },
      ]).then((i) => game.log.push(['chose', i]));
    },
    toast() {
      situations.street();
      ui.toast('Photo saved', 'Look in your downloads folder');
      ui.toast('You missed the stop', 'A new way has been found');
    },
    help() {
      situations.street();
      ui.open('help');
    },
    big() {
      situations.street();
      ui.place.announce('Petronas Twin Towers', '452 m, the tallest twin towers in the world.');
    },
    // The map screen with the real planner, and a guide for its button.
    map() {
      stand(330, 420, 17);
      if (Guide) game.guide = new Guide(game, planner);
      move = (dt) => game.guide?.update(dt);
      ui.open('map');
    },
    settings() {
      situations.street();
      ui.open('settings');
    },
    start() {
      stand(330, 420, 17);
      let loaded;
      ui.start(new Promise((r) => (loaded = r))).then(() => game.log.push(['started']));
      window.test.loaded = loaded;
    },
  };

  // ---------- the loop ----------

  window.test = {
    set(name) {
      reset();
      situations[name]();
      return name;
    },
    // Average time of ui.update over many frames, in milliseconds.
    cost(frames = 600, changing = true) {
      let total = 0, worst = 0;
      for (let i = 0; i < frames; i++) {
        if (changing) {
          game.player.x += 0.06;
          game.follow.yaw += 0.01;
          network.clock += 1 / 60;
          move?.(1 / 60);
        }
        const from = performance.now();
        ui.update(1 / 60);
        const took = performance.now() - from;
        total += took;
        worst = Math.max(worst, took);
      }
      return { average: total / frames, worst };
    },
  };

  if (!query.has('nobar')) {
    const bar = document.querySelector('#bar');
    for (const name of Object.keys(situations)) {
      const b = document.createElement('button');
      b.textContent = name;
      b.onclick = () => window.test.set(name);
      bar.append(b);
    }
  }

  let last = performance.now();
  const frame = (now) => {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    network.clock += dt;
    game.clock += dt;
    move?.(dt);
    if (!game.mode && input.free) {
      // A very simple walk, so that the joystick and the looking around can be tried.
      const { x, y } = input.move();
      const { player, follow: f } = game;
      player.x += (-Math.sin(f.yaw) * y + Math.cos(f.yaw) * x) * 4 * dt;
      player.z += (-Math.cos(f.yaw) * y - Math.sin(f.yaw) * x) * 4 * dt;
      f.yaw -= input.look.x * 0.0024;
    }
    // The game runs a hint when its key has been pressed.
    for (const h of game.hints) {
      if (input.hit(h.key)) {
        h.run();
        break;
      }
    }
    ui.update(dt);
    input.endFrame();
  };
  requestAnimationFrame(frame);
  addEventListener('resize', () => backdrop(game.hours));
  situations.street();
  window.ready = true;
}

main().catch((e) => {
  console.error(e);
  document.title = String(e);
});
