// The 3D city: the world, the player, the trains and the picture on the screen. It is loaded on its
// own, after the lesson and the map, and adds itself to the game.

import * as THREE from 'three';
import { Terrain, unpackHeights } from '../shared/terrain.js';
import { rest } from './core/chores.js';
import { ChipTime } from './core/chiptime.js';
import { cityIsFine, cityRuns, goFlat, keepPlace, startAgain, tooMuch } from './core/device.js';
import { CRISP, costOf, drawSteps, enlarged, firstStep, lighten, workSteps } from './core/looks.js';
import { clamp } from './core/math.js';
import { Pace } from './core/pace.js';
import { NextVisit, startOf } from './core/nextvisit.js';
import { LEVELS, ORDER, chooseLevel, handheld, learn, save, settings } from './core/settings.js';
import { settle } from './core/settle.js';
import { Sound } from './core/sound.js';
import { MINUTE } from './game.js';
import { Landmarks, landmarkTools } from './landmarks/index.js';
import { DarkSpots } from './life/darkspots.js';
import { Marker } from './life/marker.js';
import { peopleMaterials } from './life/people.js';
import { Follow, Player } from './life/player.js';
import { Places } from './places.js';
import { loadStreets, tilesNear } from './roads/streets.js';
import { preload } from './stations/index.js';
import { Buses } from './transit/buses.js';
import { dig } from './transit/cover.js';
import { Guide } from './transit/guide.js';
import { Planner } from './transit/planner.js';
import { Stations, stationSurfaces } from './transit/stations.js';
import { Tracks, trackSurfaces } from './transit/track.js';
import { Trains, trainShapes, trainSurfaces } from './transit/trains.js';
import { Travel } from './transit/travel.js';
import { Workshop } from './workshop/index.js';
import { Ahead } from './world/ahead.js';
import { CityLight } from './world/citylight.js';
import { buildingMaterial } from './world/facade.js';
import { Fountains } from './world/fountains.js';
import { roadMaterial } from './world/materials.js';
import { Picture } from './world/picture.js';
import { Programs } from './world/programs.js';
import { shared, useNoise } from './world/shade.js';
import { makeShopArt } from './world/shopart.js';
import { shortWay } from './world/shortway.js';
import { Sky } from './world/sky.js';
import { Without } from './world/without.js';
import { World } from './world/world.js';

const STILL = { x: 0, y: 0 };

const SURE = 700; // metres: a place so close to the start is shown on every level
const PATIENCE = 8000; // milliseconds the start waits for the places around it, and for the last details where they cannot come later
const FAMOUS = 30000; // and so long the last details wait for the famous buildings in the distance
const JERKY = 45; // ms from one picture to the next that nobody would call smooth
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

// What the game can do once there is a city.
const CITY = {
  async open() {
    const renderer = (this.renderer = new THREE.WebGLRenderer({ antialias: false, depth: false, reversedDepthBuffer: true, powerPreference: 'high-performance' }));
    this.longWay = shortWay(renderer, shared);
    this.holder.append(renderer.domElement);
    renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.lose();
    });
    const gl = renderer.getContext();
    // three.js asks the graphics chip for these numbers when it copies a part of a picture, and then waits until the chip
    // has done all its other work: seconds, while the city is loading. They are 0 from the start. Once told, it knows.
    for (const name of ['ROW_LENGTH', 'IMAGE_HEIGHT', 'SKIP_PIXELS', 'SKIP_ROWS', 'SKIP_IMAGES']) renderer.state.pixelStorei(gl[`UNPACK_${name}`], 0);
    const { level, chip, brain } = await chooseLevel(gl);
    this.level = this.like = level; // like: the level that the city resembles now, see simpler()
    cityRuns(level);
    this.quality = { ...LEVELS[level] }; // changes while playing, see adapt()
    this.chip = new ChipTime(gl);
    this.chip.speed = chip;
    this.brain = brain;
    renderer.shadowMap.enabled = this.quality.shadows;
    this.without = new Without(renderer.shadowMap);
    this.picture = new Picture(renderer, this.quality);
    this.scene = new THREE.Scene();
    this.scene.matrixWorldAutoUpdate = this.scene.matrixAutoUpdate = false; // see render()
    this.camera = new THREE.PerspectiveCamera(60, 1, 0.12, 70000);
    this.follow = new Follow(this.camera);
    if (this.turning) this.follow.speed = this.turning;
    this.spare = 3; // milliseconds per picture for work that can wait
    this.keepPace();
    // Asking for the size at every picture would make the browser look through the whole page each time.
    const resized = () => (this.resized = true);
    addEventListener('resize', resized);
    new ResizeObserver(resized).observe(renderer.domElement.parentElement);
    resized();
    this.fit(); // programs want to know what kind of picture they paint, see programs.js
  },

  // What needs no file. While the files are on their way, the helpers load their code and the first programs are made: they take longer than
  // all the rest. pieces: the files of the map tiles. street: it starts in the park, where neither a platform nor a train is near.
  async prepare(pieces, street) {
    const { scene, renderer, quality } = this;
    this.sky = new Sky(scene, renderer, quality);
    this.sky.view = quality.view;
    this.light = new CityLight(renderer, scene, quality);
    shared.uReach.value = quality.shadows ? quality.reach : 0;
    const programs = (this.programs = new Programs(this));
    programs.steps();
    await rest();
    this.world = new World(scene, quality, renderer, { buildings: buildingMaterial(), roads: roadMaterial(), pieces });
    this.world.light = this.light;
    this.ahead = new Ahead(renderer, this.world.group);
    programs.more();
    await rest();
    const { tracks, stations, trains } = (this.surfaces = { tracks: trackSurfaces(), stations: stationSurfaces(), trains: trainSurfaces(), landmarks: landmarkTools() });
    if (street) programs.later(tracks.inside, stations.room, stations.leaf, stations.leafGlass, trains.solid, trains.glass);
    programs.more();
    await rest();
    this.peopleMaterials = peopleMaterials();
    this.spots = new DarkSpots(scene, quality.shadows ? 0.6 : 1);
    this.player = new Player(scene, this.peopleMaterials, { shadows: quality.shadows, plain: quality.plain, spots: this.spots });
    programs.more();
    programs.seen();
    await rest();
  },

  // files: see cityfiles.js. street: see prepare().
  async load(files, street) {
    await this.prepare(files.pieces, street);
    const [grid, packed] = await files.ground, heights = unpackHeights(new Int16Array(packed), grid.cols);
    this.terrain = new Terrain(grid, heights);
    this.world.begin(this.terrain, heights);
    await rest();
  },

  // Puts the player somewhere and waits until the streets and the famous buildings around are there. progress: called with the share.
  async start({ x, z, turn = 0, pitch = -0.08 }, progress) {
    this.player.place(x, this.terrain.at(x, z), z, turn);
    this.follow.yaw = -turn - Math.PI / 2;
    this.follow.pitch = pitch;
    this.world.update(x, z);
    const { world, landmarks } = this, from = performance.now(), all = world.waiting || 1;
    for (let streets = 0; performance.now() - from < 20000 && !this.still; ) {
      if (!world.waiting || (world.near.length && world.waiting < all * 0.55)) streets ||= performance.now();
      if (streets && (landmarks.around(x, z).every((l) => l.shown) || performance.now() - streets > 6000)) break;
      // There are no pictures yet that could come late. With nothing to do the page waits for its helpers.
      await (world.chores.busy ? rest() : new Promise((r) => setTimeout(r, 8)));
      // The far ones can wait: until the first picture the processor has enough to do.
      if (!streets) world.update(x, z);
      if (!landmarks.around(x, z).every((l) => l.shown)) landmarks.update(x, z, this.dots);
      world.chores.run(10);
      progress(1 - world.waiting / all);
    }
  },

  // The first picture needs a lot at once: clouds, and how much sky every place sees. All of it is made with
  // breaks, because somebody may already use the lesson.
  async dawn() {
    const { sky, light } = this;
    sky.set(this.hours);
    await sky.clouds.first(this.clock, this.cover ?? this.cloudy());
    while (light.todo.length) {
      light.look(light.todo.shift());
      await rest();
    }
  },

  // One step of the game. Tests call this directly to play faster than real time.
  update(dt) {
    const { input, player, follow } = this;
    this.clock += dt;
    player.dt = dt; // the step of this picture: the avatar works out from it how fast the floor goes
    this.time = (this.time + dt / MINUTE) % 1440;
    this.sky.set(this.hours);
    this.hints = [];
    if (input.free) follow.look(input);
    this.travel?.update(dt);
    if (this.mode) this.mode.update(dt);
    else {
      player.walk(dt, this.busy ? STILL : input.move(), follow.yaw, { run: input.holds('run') || this.alwaysRun, jump: input.free && input.hit('jump'), solids: this.world.solids, limit: this.limit });
      this.travel?.after();
      if (input.hit('view')) follow.first = !follow.first;
    }
    for (const s of this.systems) s.update(dt);
    if (!this.busy) for (const h of this.hints) if (input.hit(h.key)) { h.run(); break; }
    if (!this.mode) {
      player.visible = follow.sees();
      follow.update(dt, player.x, player.y, player.z, { solids: this.world.solids, high: player.high, ...this.view });
    }
    this.stations?.aside(dt, this.mode || follow.first ? null : this.camera.position, player);
    player.draw();
    this.world.update(player.x, player.z);
    const from = performance.now(), { chores } = this.world;
    // While the graphics chip catches up in the dark, nothing new is built that can wait.
    if (!this.catching || chores.urgent) chores.run(this.busy && chores.urgent ? 12 : this.spare);
    // Where one walks from the street into a station and nothing goes dark, the graphics chip gets what one sees there before.
    if (this.mode || !this.stations?.nearStairs) this.ahead.clear();
    else if (!this.catching) this.ahead.next(this.travel.hidden);
    this.chored = performance.now() - from;
  },

  // Clear mornings, big clouds in the afternoon, as usual in the Klang Valley.
  cloudy() {
    const h = this.hours;
    return -0.05 + 0.1 * Math.exp(-(((h - 16.5) / 3.2) ** 2)) + 0.05 * Math.sin(this.time / 97);
  },

  // Makes the picture as large as its place on the screen.
  fit() {
    const { renderer, camera } = this, c = renderer.domElement;
    if (this.resized || this.dpr !== window.devicePixelRatio) {
      const { clientWidth, clientHeight } = c.parentElement;
      this.resized = false;
      if (this.w !== clientWidth || this.h !== clientHeight || this.dpr !== window.devicePixelRatio) this.measured(clientWidth, clientHeight);
    }
    const { scale, w, h } = this;
    if (this.fits !== this.picture.w || this.ratio !== scale || this.high !== h) {
      this.ratio = scale;
      this.high = h;
      const larger = enlarged(scale, this.dpr);
      renderer.setPixelRatio(larger ? Math.min(this.dpr, CRISP) : scale);
      renderer.setSize(w, h);
      this.picture.resize(larger ? Math.max(1, Math.round(w * scale)) : c.width, larger ? Math.max(1, Math.round(h * scale)) : c.height, larger);
      this.fits = this.picture.w;
      camera.aspect = w / h;
      camera.fov = w < h ? 74 : 60;
      camera.updateProjectionMatrix();
      this.dots = (camera.projectionMatrix.elements[5] * h) / 2; // see famousOf()
    }
  },

  render() {
    const { camera } = this;
    this.fit();
    settle(this.scene);
    const p = camera.position;
    const above = p.y - this.terrain.at(p.x, p.z);
    shared.uTime.value = this.clock;
    shared.uClear.value = this.follow.first || this.free ? 0.8 : clamp(this.follow.now * 1.25, 0.8, 8);
    shared.uPush.value = clamp(0.2 / Math.max(1.4, above), 0.001, 0.09);
    this.light.update(p.x, this.terrain.at(p.x, p.z), p.z, this.sky.dir, this.gone ?? 0.016);
    if (!this.travel?.inside) this.sky.clouds.update(this.gone ?? 0.016, this.clock, this.cover ?? this.cloudy());
    if (this.quality.shadows) this.sky.follow(this.player.x, this.player.y, this.player.z);
    // Where the street and the rooms below are both there, only what one sees of them is drawn.
    if (this.travel) this.without.begin(this.travel.unseen(camera));
    this.picture.draw(this.scene, camera);
    this.without.end();
  },

  run() {
    this.running = true;
    this.shown = 0; // pictures
    this.catching = 0; // more than 0 while the graphics chip catches up in the dark, see drawn()
    this.hold = false; // no picture just now
    this.blind = false; // the screen is dark, see places.js
    this.drawnAt = 0;
    const { pace, chip } = this;
    let last = performance.now();
    const frame = (now) => {
      requestAnimationFrame(frame);
      if (this.still || this.hold) return void (last = now);
      if (this.lost) {
        this.mourn((now - last) / 1000);
        last = now;
        return;
      }
      if (!pace.due(now)) return;
      // While nobody does anything, half the pictures keep the device cool. Rides are there to watch.
      const idle = !this.mode && !this.tally && this.input.idle(40);
      if (idle && (this.skip = !this.skip)) return;
      const from = performance.now();
      const real = (now - last) / 1000;
      last = now;
      this.gone = real;
      this.chored = 0;
      if (!this.paused) this.update(Math.min(real, 0.05));
      this.ui?.update(real);
      this.input.endFrame();
      // The map and the lesson hide the city completely, so it need not be drawn. In the dark two pictures a second do: then what is new comes
      // to the graphics chip little by little, and there is more time for building it.
      const hidden = this.ui?.covers || (this.blind && !this.catching && now - this.drawnAt < 500);
      if (!hidden) {
        this.drawnAt = now;
        chip.begin();
        this.render();
        chip.end();
      }
      this.shown++;
      const work = performance.now() - from - this.chored;
      this.work += (work - this.work) * 0.08;
      this.spare = clamp(pace.goal - this.work - 3, 1.5, 7);
      // Loading and dark moments are not a fair test.
      const fair = !hidden && !idle && !this.busy && this.world.waiting < 5;
      pace.note(now, work, fair, chip.ms);
      if (fair) this.remember(now);
      this.tally?.(now); // somebody counts, see check.js
    };
    requestAnimationFrame(frame);
  },

  // ---------- when the graphics chip gives up ----------

  // Phones take the picture away when memory is short, mostly while the page is in the background.
  // Then the page starts again and goes on at the same place.
  lose() {
    if (this.lost) return;
    this.lost = true;
    if (this.running) keepPlace(this.whereabouts());
    if (!document.hidden) tooMuch(this.level);
    if (!this.running) startAgain();
    else if (document.hidden) document.addEventListener('visibilitychange', () => startAgain(), { once: true });
  },

  // This device cannot show the city smoothly. The lesson and the map run well everywhere.
  async giveUp() {
    const { ui } = this;
    if (this.gaveUp || this.mode || this.tally || !ui || ui.current || ui.chooser || ui.intro.open) return;
    this.gaveUp = true;
    const to = await ui.choose('The 3D city is not smooth on this device', [
      { text: 'Go to the lesson and the map', note: 'They run smoothly here, with all trips' },
      { text: 'Stay in the 3D city', note: `With about ${Math.round(1000 / this.pace.mean)} pictures a second` }]);
    if (to === 0) goFlat();
    else save({ weak: false }); // do not ask again
  },

  // The map and the lesson still work. Whoever comes back to the city has to start it again.
  async mourn(dt) {
    this.ui?.update(dt);
    this.input.endFrame();
    if (this.asked || this.ui?.covers || this.ui?.intro.open) return;
    this.asked = true;
    await this.ui.choose('The picture stopped, because the graphics chip gave up.', [{ text: 'Go on where you were', note: 'The page loads again, with a simpler picture' }], true);
    startAgain();
  },

  whereabouts() {
    const { player, follow, travel, time } = this;
    const { x, z, turn } = player;
    const station = travel?.ride?.nextStop()?.station ?? travel?.station?.st;
    return { x, z, turn, pitch: Math.max(-0.2, Math.min(0.3, follow.pitch)), time, station: station && Object.values(station.codes)[0] };
  },

  // ---------- as smooth as the device allows ----------

  // How many pictures a second are enough: phones stay cool with 60 to 90, computers may use fast screens.
  // Saving the battery means 30.
  enough: () => 1000 / (settings.calm ? 31 : handheld() ? 95 : 125),

  keepPace() {
    const known = settings.found?.at?.[this.level] ?? {}; // how it went last time
    this.base = { ...this.quality };
    this.work = 8;
    this.pace = new Pace({ fastest: this.enough(), draw: 0, work: workSteps, state: known, change: () => this.adapt() });
    this.known = known;
    this.nextVisit = new NextVisit();
  },

  // The page has another size, or it is moved to another screen.
  measured(w, h) {
    const dpr = window.devicePixelRatio || 1, { pace, known } = this;
    const pane = { w, h, dpr: handheld() ? Math.min(1.7, dpr) : dpr }; // phones get hot
    Object.assign(this, { w, h, dpr, pane });
    this.looks = drawSteps(this.base, w, h, pane.dpr);
    const last = this.looks.length - 1, chip = this.chip.speed;
    pace.climb(last, pace.steps.work, this.looks.map((s) => costOf(s, this.base, w, h, chip)));
    if (!this.fitted) {
      // What was right last time, or on the simpler level, or what the speed test says.
      this.fitted = true;
      if (known.scale) {
        const at = this.looks.findIndex((s) => s.scale <= known.scale + 0.01);
        pace.draw = at < 0 ? last : at;
      } else {
        const before = settings.found?.at?.[ORDER[ORDER.indexOf(this.level) - 1]];
        const { draw, every } = startOf(this.looks, this.base, w, h, firstStep(this.looks, this.base, w, h, chip, this.brain), before);
        pace.draw = draw;
        pace.every = Math.max(pace.every, pace.refreshes(every));
      }
    }
    this.adapt();
  },

  // Does what the pace keeper wants.
  adapt() {
    const { pace, quality, world, picture } = this;
    const look = this.looks[pace.draw], { shade, ...less } = lighten(this.base, pace.work);
    this.scale = look.scale;
    picture.set(look);
    picture.shade = shade;
    Object.assign(quality, less);
    if (world) world.lookAt.next = 0;
    this.chip.forget();
    this.changed = true;
  },

  // The level is too much for this device. What can change while playing does so at once, the rest
  // follows with the next visit.
  simpler(level) {
    const { shadows, shadowSize, reach } = this.quality; // these stay as they are until the next visit
    this.like = level;
    Object.assign(this.quality, LEVELS[level], { shadows, shadowSize, reach });
    this.base = { ...this.quality };
    this.sky.view = this.quality.view;
    this.world.changed = true;
    this.measured(this.w, this.h);
  },

  // ---------- while much is new ----------

  // Resolves when the graphics chip keeps up with the page again. After a jump to a new place it is up to two seconds
  // behind, and for so long the picture stands still. So it stays dark until then. It gets one picture at a time:
  // nobody sees them, and more would only make it longer.
  async drawn(most = 3500) {
    const gl = this.renderer.getContext(), until = performance.now() + most, late = () => performance.now() > until;
    this.catching++;
    try {
      for (let n = 0, before = Infinity; !late(); n++) {
        const { shown } = this;
        this.hold = false;
        while (this.shown === shown && !late()) await pause(4);
        this.hold = true;
        const from = performance.now(), fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        while (fence && gl.clientWaitSync(fence, gl.SYNC_FLUSH_COMMANDS_BIT, 0) === gl.TIMEOUT_EXPIRED && !late()) await pause(4);
        gl.deleteSync(fence);
        const behind = performance.now() - from;
        // Quick enough, or as quick as it will be on this device.
        if (behind < Math.max(50, this.pace.goal * 3) || (n > 2 && behind > before * 0.7)) break;
        before = behind;
      }
    } finally {
      this.hold = false;
      this.catching--;
    }
  },

  // For a while pictures may come late, and that says nothing about this device: nothing is noted down for the next
  // visit, and then the pace keeper begins anew. over: resolves when that is over.
  async rough(over) {
    const { every, draw, work } = this.pace;
    this.before ??= { every, draw, work };
    this.unfinished = (this.unfinished ?? 0) + 1;
    try {
      await over;
    } finally {
      // Unless something else is still going on.
      if (!--this.unfinished) {
        this.pace.retry(this.before);
        this.before = null;
      }
    }
  },

  // The player comes to another place, and what is there has to be built.
  arrive() {
    return this.rough(this.built());
  },

  // Resolves when all of that is there, also what is far away. Somebody who drives on always finds something new.
  async built(most = 15000) {
    const { world } = this, until = performance.now() + most;
    do await pause(100); while ((this.busy || world.waiting || world.chores.busy) && performance.now() < until);
  },

  // Keeps what was found for the next visit. That may start with another level, see nextvisit.js.
  remember(now) {
    if (this.unfinished || now < (this.nextNote ?? 0)) return;
    this.nextNote = now + 5000;
    this.notes = (this.notes ?? 0) + 1;
    const { pace, level, like } = this, { found } = settings, jerky = pace.mean > JERKY;
    if (this.notes === 12) {
      cityIsFine(this.level);
      if (settings.weak && !jerky) save({ weak: false });
    }
    // With the simplest city of all there is nothing left to leave out.
    this.jerky = jerky && like === ORDER[0] ? (this.jerky ?? 0) + 1 : 0;
    if (this.jerky >= 5 && settings.weak !== false) this.giveUp();
    const { every, first, goal, work, mean } = pace, { w, h, scale, pane, changed } = this;
    this.changed = false;
    const next = this.nextVisit.note({
      auto: !LEVELS[settings.level], level, like, changed, late: jerky || pace.spent(this.work), mean, every, first, goal, work, busy: this.work, chip: this.chip.ms,
      scale, top: !pace.draw, cost: costOf(this.looks[pace.draw], this.base, w, h), pane, hand: handheld(), memory: navigator.deviceMemory,
    }, found);
    if (next?.at) this.simpler(next.at);
    if (next) learn(next.changes);
  },
};

// Other people and cars. They are only loaded if the level has any, see settings.js.
async function crowded(game) {
  const { people, cars } = game.quality, parts = {};
  const [crowd, traffic, bench] = await Promise.all([people && import('./life/crowd.js'), cars && import('./life/traffic.js'), cars && import('./workshop/cars.js')]);
  if (crowd) parts.passersby = () => new crowd.Passersby(game);
  if (traffic) {
    const shop = bench.carShop(), shapes = traffic.carShapes(shop), close = () => shop.close();
    shapes.then(close, close); // what went wrong is seen when they are needed
    parts.traffic = async () => new traffic.Traffic(game, { shapes: await shapes });
  }
  return parts;
}

// The cars in the jams come last, when the city can be used already. Their shapes are made when one of these roads is near, but their programs before that: the
// picture stands still when the graphics chip meets a new one, and theirs are the longest of all. Resolves when the programs are there.
async function jammed(game) {
  const { quality, programs, world } = game;
  if (!quality.jam) return;
  const [streets, { Jam, jamShapes }, { carShop }] = await Promise.all([loadStreets(), import('./life/jam.js'), import('./workshop/cars.js')]);
  const jam = new Jam(game, { streets }), near = () => !world.underground && tilesNear(streets, game.player.x, game.player.z, quality.jamFar).some(([key]) => world.tiles.has(key));
  const come = async () => {
    while (!game.completeAt || !near()) await pause(1000);
    const shop = carShop();
    jam.fleet.fill(await jamShapes(shop, quality).finally(() => shop.close()));
    game.jam = jam;
    keepOff(game, jam);
    game.systems.push(jam);
  };
  come().catch(noJam);
  await Promise.all(jam.fleet.surfaces().map((mesh) => Promise.all([programs.make(mesh.material), mesh.castShadow && programs.shadow(mesh)])));
}
const noJam = (err) => console.warn('jam', err); // without them the city is just emptier

// People walk around cars, not through them.
function keepOff(game, cars) {
  const { limit } = game;
  game.limit = (x, z, player) => {
    const at = limit(x, z, player);
    return cars.push(at.x, at.z, 0.32, player.y);
  };
}

// Fills the city. What takes long is made by the shop in the background, the rest here piece by piece: somebody may
// be using the lesson at this time, and it has to answer at once. Resolves with what is still going on then: the streets.
async function fillCity(game, { shop, files, lines, from, back, share }) {
  const signs = makeShopArt(), noise = shop.make('noise').then(useNoise), leaves = shop.make('leaves');
  const trains = lines.then(() => trainShapes(game.network, shop)), others = crowded(game);
  trains.catch(() => {}); // lines tells what is wrong
  others.catch(() => {}); // seen below
  await game.load(files, !back);
  await lines;
  const { network, world, quality, programs, surfaces } = game, waits = [signs, noise];
  programs.progress = share('programs');
  // Nothing on the page has to wait for these.
  waits.push(leaves.then((picture) => world.greenery.paint(picture)), files.land.then((picture) => world.paintLand(picture)));
  waits.push(files.towers.then((rows) => shop.make('distance', { grid: world.grid, heights: world.terrain.h, rows })).then((far) => world.addDistance(far)));
  for (const wait of waits) wait.catch(() => {}); // seen below
  const parts = {
    tracks: async () => {
      const tracks = new Tracks(network, world, quality, surfaces.tracks, true);
      for (const _ of tracks.plan(network)) await rest();
      dig(network.paths, world.terrain, tracks.cuts);
      return tracks;
    },
    stations: () => new Stations(network, world, game.tracks, quality, surfaces.stations),
    landmarks: () => new Landmarks(world, surfaces.landmarks),
    trains: async () => new Trains(network, world, quality, await trains, surfaces.trains),
    travel: () => new Travel(game),
    planner: () => game.planner ?? new Planner(network),
    guide: () => new Guide(game, game.planner),
    places: () => new Places(game),
    fountains: () => new Fountains(world),
    buses: () => new Buses(world, game.stations.streets.list, (material) => programs.make(material)),
    ...(await others),
    sound: () => new Sound(game),
  };
  let streets = null;
  for (const name in parts) {
    game[name] = await parts[name]();
    programs.more();
    // With the landmarks it is known where no tree may grow. So the streets can begin.
    if (game.landmarks && !streets) {
      const { landmarks } = game;
      landmarks.prepare = (material, soon = programs.calm) => programs.make(material, soon); // what comes into view goes before what is made for later
      landmarks.loaded.then(() => landmarks.around(from.x, from.z).forEach((l) => programs.make(l.material, true)));
      streets = game.start(from, share('streets'));
      streets.catch(() => {}); // seen in openCity
    }
    await rest();
  }
  await Promise.all(waits);
  return { streets };
}

// Puts the city into the game. lines: resolves when the train network is there. files: see cityfiles.js. from: where it starts. back: the
// same if somebody was there before the page had to start again. loading: called with the share that is done.
export async function openCity(game, { lines, files, from, back, loading }) {
  const steps = (game.steps = []), note = (name) => steps.push([name, performance.now()]); // for "Check this device"
  note('code');
  preload(from.x, from.z, SURE);
  Object.assign(game, CITY);
  await game.open();
  note('test of the chip');
  // On a first visit the programs for the graphics chip take longest, later the streets.
  const done = { streets: 0, programs: 0 }, share = (part) => (much) => {
    done[part] = much;
    loading(0.05 + 0.4 * done.streets + 0.55 * done.programs);
  };
  const shop = new Workshop();
  let streets;
  try {
    ({ streets } = await fillCity(game, { shop, files, lines, from, back, share }));
  } finally {
    shop.close();
  }
  const marker = new Marker(game.scene);
  if (game.traffic) keepOff(game, game.traffic);

  const { update } = game;
  game.update = function (dt) {
    this.network.clock += dt;
    update.call(this, dt);
    this.camera.updateMatrixWorld(); // trains and cars are drawn only where it looks now, not where it looked at the last picture
    this.trains.update(this.camera);
    this.jam?.draw(dt);
  };
  const last = { x: 0, z: 0, deep: false, past: 1 };
  game.systems.push(
    {
      update(dt) {
        const { x, z } = game.player, deep = game.world.showDeep;
        last.past += dt;
        // What is near changes slowly.
        if (last.past > 0.25 || Math.abs(x - last.x) > 2 || Math.abs(z - last.z) > 2 || deep !== last.deep) {
          Object.assign(last, { x, z, deep, past: 0 });
          game.tracks.update(x, z);
          game.stations.update(x, z, game.travel.foot.passage);
          game.landmarks.update(x, z, game.dots);
          game.fountains.update(x, z);
          game.buses.update(x, game.player.y, z);
        }
        game.stations.tick(dt, game.trains, game.travel.at?.s ?? game.travel.room, game.player.y, game.hours);
      },
    },
    game.guide,
    ...(game.passersby ? [game.passersby] : []),
    { update: (dt) => marker.update(dt, game.guide, game.camera, game.clock) },
    ...(game.traffic ? [game.traffic] : []),
    game.sound,
  );
  game.programs.later(...marker.materials); // nobody is led yet. But who starts at once needs the arrow before any train: so it is named last
  await game.landmarks.loaded;
  game.fit();
  if (back) game.time = back.time;
  const { programs, landmarks, world: { buildings } } = game, { prepare } = landmarks, details = () => Promise.all([buildings.finish(prepare), jammed(game).catch(noJam)]);
  if (programs.behind) game.stations.ready = prepare;
  await Promise.all([game.stations.late.near(from.x, from.z, PATIENCE), programs.all().then(() => note('programs')), streets.then(() => note('streets'))]);
  programs.progress = null;
  if (!programs.behind) await Promise.race([details(), pause(PATIENCE)]); // the cars need files of their own: nobody waits long for those
  await game.dawn();
  game.spoilt = await game.picture.prove(); // effects that this device draws wrong
  game.update(0.001); // puts people, cars and trains in their places
  game.render();
  note('first picture');
  game.run();
  game.ready = true;
  // The other programs are made while the city can already be used. First the longest one, for the fronts of the houses: everybody sees those. Those of the famous
  // buildings in the distance come along: later the picture would stand still for each of them.
  game.completeAt = 0;
  programs.calm = true;
  // Who stands still, or sees the lesson, the map or the dark, does not mind a picture that stands still, too.
  programs.unseen = () => game.blind || game.ui?.covers || game.ui?.intro.open || (!game.mode && game.input.idle(0.3));
  const after = programs.behind ? [details(), programs.finish()] : [];
  after.push(landmarks.come(game, FAMOUS));
  game.rough(Promise.all(after).then(() => Promise.all(programs.made.values()))).then(() => (game.completeAt = performance.now()));
  game.pictures?.close(); // the city paints the map from now on
  game.pictures = null;
  document.addEventListener('visibilitychange', () => document.hidden && !game.lost && keepPlace(game.whereabouts()));
}
