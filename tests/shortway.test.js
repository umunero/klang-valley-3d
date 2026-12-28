// The quicker ways to draw (src/world/shortway.js) leave out work of three.js. Here the real three.js draws the same scenes with
// and without them on a pretended graphics chip (chip.js). For every single drawing the same things have to be set up.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import zlib from 'node:zlib';
import * as THREE from 'three';
import { createCanvas } from '@napi-rs/canvas';
import { chip } from './chip.js';

globalThis.document ??= { createElement: () => createCanvas(1, 1) };
const { signMaterial } = await import('../src/transit/signs.js');
const { Build, KIND } = await import('../src/world/build.js');
const { geometryOf, meshing } = await import('../src/world/built.js');
const { glassMaterial, groundMaterial, richMaterial } = await import('../src/world/materials.js');
const { Pass } = await import('../src/world/picture.js');
const { shared } = await import('../src/world/shade.js');
const { fixed, shortWay } = await import('../src/world/shortway.js');
const { watch } = await import('../src/world/squares.js');

// The same numbers every time.
function dice(seed) {
  let a = seed;
  const roll = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return { roll, upTo: (n) => Math.floor(roll() * n), of: (list) => list[Math.floor(roll() * list.length)] };
}

let painted = 0;
const paint = (t) => {
  t.image.data.fill(++painted % 251);
  t.needsUpdate = true;
  return t;
};
const picture = () => paint(new THREE.DataTexture(new Uint8Array(16), 2, 2));
const box = (kind) => geometryOf(new Build().use(0x887766, kind).box(0, 1, 0, 1, 0, 1));
const far = () => Object.assign(new THREE.DepthTexture(4, 4), { compareFunction: THREE.LessEqualCompare, needsUpdate: true });
// A surface that gets another number for every single thing, the way three.js wants it.
const each = () => new THREE.ShaderMaterial({ uniforms: { uMine: { value: 0 } }, vertexShader: 'void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform float uMine; void main() { gl_FragColor = vec4(uMine); }' });
function before(renderer, scene, camera, shape, material) {
  if (!material.uniforms?.uMine) return;
  material.uniforms.uMine.value = this.id;
  material.uniformsNeedUpdate = true;
}

// Nine hundred boxes on a wide place, sorted into squares: only those that can be seen are drawn, in several parts (squares.js).
function wide() {
  const b = new Build();
  for (let i = 0; i < 900; i++) b.use(0x887766 + i).box((i % 30) * 6 - 90, (i % 30) * 6 - 88, 0, 3, Math.floor(i / 30) * 6 - 90, Math.floor(i / 30) * 6 - 88);
  const steps = meshing(b, new THREE.MeshBasicMaterial());
  let at;
  do at = steps.next(); while (!at.done);
  return at.value.geometry;
}
const seeing = watch(new THREE.Mesh()), HOOKS = ['onBeforeRender', 'onAfterRender', 'onBeforeShadow', 'onAfterShadow'];
// Looks at such shapes, whichever thing has them just now. Lines are never drawn in parts, and the game does not draw them.
function looksAt(thing) {
  for (const name of HOOKS) {
    thing[name] = function (...args) {
      const shape = args.find((a) => a?.isBufferGeometry), lines = this.material.wireframe;
      if (shape.squares && lines) shape.setDrawRange(0, Infinity);
      if (shape.squares && !lines) seeing[name].apply(this, args);
      if (name === 'onBeforeRender') before.apply(this, args);
    };
  }
}

// Two renderers for one scene: the first is three.js as it comes, the second knows the quick way.
function city({ shadows = false, reversed = false } = {}) {
  const chips = [chip(), chip()], both = chips.map((c) => new THREE.WebGLRenderer({ canvas: c.canvas, context: c.gl, antialias: false, depth: false, reversedDepthBuffer: reversed })), [, quick] = both;
  for (const r of both) r.shadowMap.enabled = shadows;
  const asked = { long: 0 }, usual = quick.renderBufferDirect;
  quick.renderBufferDirect = (...args) => { asked.long++; usual(...args); };
  shortWay(quick, shared);

  for (const name of ['uNoise', 'uLamps', 'uOpen', 'uSigns', 'uShops']) shared[name].value = picture();
  shared.uFarShadow.value = far();
  const scene = new THREE.Scene(), sun = new THREE.DirectionalLight(0xffffff, 2);
  scene.fog = new THREE.FogExp2(0xffffff, 0.001);
  sun.castShadow = shadows;
  sun.shadow.mapSize.set(64, 64);
  scene.add(sun, new THREE.HemisphereLight(0xffffff, 0x444444, 1));
  const maps = [picture(), picture(), picture()], shapes = [box(KIND.paint), box(KIND.tile), box(KIND.steel), fixed(new THREE.BoxGeometry(1, 1, 1)), new THREE.BoxGeometry(1, 2, 1)];
  const many = fixed(new THREE.InstancedBufferGeometry()), one = box(KIND.concrete);
  many.index = one.index;
  for (const name in one.attributes) many.setAttribute(name, one.attributes[name]);
  many.setAttribute('aAt', new THREE.InstancedBufferAttribute(new Float32Array(40), 4));
  many.instanceCount = 6;
  shapes.push(wide(), many);
  const materials = [richMaterial('one'), richMaterial('two', { color: 'diffuseColor.r *= 0.5;' }), richMaterial('many', { vertexTop: 'attribute vec4 aAt;', vertex: 'transformed += aAt.xyz;' }), glassMaterial(),
    ...maps.map((map) => groundMaterial(map)), ...maps.map((map) => signMaterial(map)), signMaterial(maps[0], 0.5), new THREE.MeshLambertMaterial({ color: 0x336699, side: THREE.DoubleSide }),
    new THREE.MeshBasicMaterial({ map: maps[1] }), each()];
  const passes = [new Pass('uniform sampler2D tFrom; uniform vec2 uStep; void main() { gl_FragColor = texture2D(tFrom, vUv + uStep); }', { tFrom: { value: null }, uStep: { value: new THREE.Vector2() } }),
    new Pass('uniform sampler2D tFrom; uniform float uSeed; void main() { gl_FragColor = texture2D(tFrom, vUv) * uSeed; }', { tFrom: { value: null }, uSeed: { value: 1 } })];
  const large = new THREE.WebGLRenderTarget(64, 64, { type: THREE.HalfFloatType }), small = new THREE.WebGLRenderTarget(16, 16, { depthBuffer: false });
  const c = { chips, both, asked, scene, sun, one, camera: new THREE.PerspectiveCamera(60, 4 / 3, 0.1, 1000), maps, shapes, materials, passes, small };

  const show = (r, what = scene) => {
    // Both begin with the same: without what the other one has left in the things (shadows get that) and in the camera.
    what.traverse((thing) => thing.normalMatrix.identity());
    c.camera._reversedDepth = r.capabilities.reversedDepthBuffer; // as in the game, where it stays
    c.camera.updateProjectionMatrix();
    r.render(what, c.camera);
  };
  // The city into a picture of its own, or to the screen.
  c.only = (what, into = large) => both.forEach((r) => { r.setRenderTarget(into); show(r, what); });
  // One picture, as the game makes it: the city, then the steps up to the screen.
  c.draw = () => {
    for (const r of both) {
      r.setRenderTarget(large);
      show(r);
      passes[0].uniforms.tFrom.value = large.texture;
      passes[0].draw(r, small);
      passes[1].uniforms.tFrom.value = small.texture;
      passes[1].draw(r, null);
    }
  };
  c.put = (shape, material, x = 0, order = 0) => {
    const m = new THREE.Mesh(shape, material);
    m.position.set(x, 0, -8);
    m.frustumCulled = false;
    m.renderOrder = order;
    m.receiveShadow = true;
    looksAt(m);
    scene.add(m);
    return m;
  };
  return c;
}

// Both chips have drawn the same. three.js also asks for no triangles at all, the quick way leaves that out.
function same({ chips, both }, when) {
  const [plain, quick] = chips.map(({ drawn }) => drawn.splice(0).filter(({ args }) => args?.[1] !== 0));
  // three.js has one material for all shadows. The picture in it is left over from some thing before, and a shadow makes no use of it.
  for (const { values } of [...plain, ...quick]) if (values && 'opacity' in values && !('diffuse' in values)) delete values.map;
  assert.deepEqual(chips[1].faults, [], when);
  assert.deepEqual(chips[1].gone, chips[0].gone, `${when}: what is deleted`);
  assert.equal(quick.length, plain.length, `${when}: number of drawings`);
  for (const [i, a] of plain.entries()) for (const part in a) assert.deepEqual(quick[i][part], a[part], `${when}, drawing ${i + 1} of ${plain.length}, ${part}`);
  assert.equal(both[1].info.render.frame, both[0].info.render.frame, `${when}: number of pictures`);
  assert.equal(both[1].info.render.triangles, both[0].info.render.triangles, `${when}: number of triangles`);
  return plain.filter(({ what }) => what.startsWith('shape')).length;
}

// Forty things from few shapes and surfaces, like houses and roads, and one with a surface for each side.
function fill(c, { of, roll }) {
  const things = Array.from({ length: 40 }, () => {
    const m = c.put(of(c.shapes), of(c.materials));
    m.position.set(roll() * 20 - 10, roll() * 6, -5 - roll() * 30);
    m.receiveShadow = roll() < 0.5;
    m.castShadow = roll() < 0.5;
    return m;
  });
  c.put(c.shapes[3], Array.from({ length: 6 }, () => of(c.materials.filter((m) => !m.uniforms))));
  return things;
}

test('while nothing changes, nearly everything is drawn the quick way, and like three.js does it', () => {
  for (const [shadows, reversed] of [[false, false], [false, true], [true, false], [true, true]]) { // the game has it reversed
    const c = city({ shadows, reversed });
    c.materials.pop(); // what gets new numbers for every thing always takes the long way
    c.shapes.splice(4, 1); // and what is not fixed
    fill(c, dice(1)).at(-1);
    c.scene.remove(c.scene.children.at(-1)); // and what has several surfaces
    for (let n = 1; n <= 8; n++) {
      if (n === 4) for (const s of c.shapes) s.index.needsUpdate = true;
      if (n === 6) for (const m of c.materials) m.needsUpdate = true;
      c.asked.long = 0;
      c.draw();
      const all = same(c, `picture ${n}`), { long } = c.asked;
      // With shadows only what follows a thing with the same surface is quick.
      if (n % 2) assert.ok(n === 1 || long <= all * (shadows ? 0.75 : 0), `${long} of ${all} drawings took the long way in picture ${n}`);
    }
  }
});

test('whatever changes between two pictures, the quick way sets up the same as three.js', () => {
  for (const shadows of [false, true]) {
    for (let seed = 1; seed <= 12; seed++) {
      const c = city({ shadows, reversed: seed % 2 > 0 }), d = dice(seed), { of, roll, upTo } = d, things = fill(c, d), lamp = new THREE.PointLight(0xffaa66, 5), done = [], shadow = shared.uFarShadow.value;
      const mapped = c.materials.filter((m) => m.map), lists = c.shapes.map((s) => s.attributes.position);
      const changes = {
        'a thing moves': () => of(things).position.set(roll() * 20 - 10, roll() * 6, -5 - roll() * 30),
        'a thing is mirrored': () => (of(things).scale.x *= -1),
        'a thing is hidden or shown': () => { const m = of(things); m.visible = !m.visible; },
        'a thing gets another surface': () => (of(things).material = of(c.materials)),
        'a thing gets another shape': () => (of(things).geometry = of(c.shapes)),
        'a thing takes shadows or not': () => { const m = of(things); m.receiveShadow = !m.receiveShadow; },
        'a thing throws a shadow or not': () => { const m = of(things); m.castShadow = !m.castShadow; },
        'things come in another order': () => (of(things).renderOrder = upTo(3)),
        'part of a shape is drawn': () => of(c.shapes).setDrawRange(upTo(3) * 6, of([0, 6, 12, Infinity])),
        'a shape gets other corners': () => { const { index } = of(c.shapes); index.array.set([upTo(8), upTo(8)]); index.needsUpdate = true; },
        'points of a shape move': () => { const p = of(lists); p.array[upTo(9)] = roll(); p.needsUpdate = true; },
        'a shape is thrown away and used again': () => of(c.shapes).dispose(),
        'there are more or fewer of a shape': () => (c.shapes.at(-1).instanceCount = 1 + upTo(10)),
        'a surface is made anew': () => (of(c.materials).needsUpdate = true),
        'a surface shows its other side': () => { const m = of(c.materials); m.side = of([THREE.FrontSide, THREE.DoubleSide, THREE.BackSide]); m.needsUpdate = true; },
        'a surface shows only its lines': () => { const m = of(c.materials); m.wireframe = !m.wireframe; },
        'a surface gets another picture': () => (of(mapped).map = of(c.maps)),
        'a surface gets a new picture': () => (of(mapped).map = picture()),
        'a surface is thrown away and used again': () => of(c.materials).dispose(),
        'a picture is painted anew': () => paint(of([...c.maps, shared.uLamps.value, shared.uNoise.value])),
        'a picture is thrown away and used again': () => of([...c.maps, shared.uLamps.value]).dispose(),
        'a shared picture is another one': () => (shared.uLamps.value = of([...c.maps, picture()])),
        'there is no shadow of far houses': () => (shared.uFarShadow.value = of([null, shadow, shadow])),
        'time passes': () => { shared.uTime.value += 0.016; shared.uNight.value = roll(); },
        'the sun moves': () => { c.sun.position.set(roll(), roll(), roll()); c.sun.intensity = roll() * 3; },
        'the haze changes': () => { if (c.scene.fog) c.scene.fog.density = roll() * 0.01; },
        'there is another haze': () => (c.scene.fog = of([null, new THREE.FogExp2(0xffffff, roll() * 0.01), new THREE.FogExp2(0xffffff, 0.002)])),
        'a lamp is switched on or off': () => (lamp.parent ? c.scene.remove(lamp) : c.scene.add(lamp)),
        'somebody walks and looks round': () => { c.camera.position.x = roll() * 4; c.camera.rotation.y = roll() - 0.5; },
        'the camera sees wider': () => { c.camera.zoom = 1 + roll(); c.camera.updateProjectionMatrix(); },
        'there is another camera': () => (c.camera = roll() < 0.7 ? new THREE.PerspectiveCamera(50 + roll() * 30, 4 / 3, 0.1, 1000) : new THREE.OrthographicCamera(-9, 9, 9, -9, 0.1, 1000)),
        'the last step changes': () => { c.passes[1].uniforms.uSeed.value = roll(); c.passes[0].uniforms.uStep.value.set(roll(), roll()); },
        nothing: () => {},
      };
      for (let n = 1; n <= 40; n++) {
        const names = Array.from({ length: 1 + upTo(3) }, () => of(Object.keys(changes)));
        for (const name of names) changes[name]();
        done.push(names.join(', '));
        c.draw();
        same(c, `shadows ${shadows}, seed ${seed}, picture ${n}, after: ${done.slice(-3).join(' | ')}`);
      }
    }
  }
});

test('of a big shape only the parts are drawn that can be seen, in the picture and in the shadow, and for each part the same is set up', () => {
  for (const options of [{}, { reversed: true }, { shadows: true }, { shadows: true, reversed: true }]) {
    const c = city(options), big = c.shapes.at(-2), all = big.index.count, name = JSON.stringify(options), chosen = new Set();
    for (const [i, k] of [0, 1, 0, 5].entries()) Object.assign(c.put(i === 2 ? c.shapes[0] : big, c.materials[k], i), { castShadow: true });
    c.sun.position.set(30, 40, 10);
    for (let n = 0; n < 12; n++) {
      c.camera.rotation.y = n * 0.55;
      c.only();
      // Drawings that follow each other with the same list and the same program are parts of one shape, or two shapes that lie beside each other.
      const drawn = c.chips[0].drawn.filter(({ what, args }) => what === 'shape' && args[1] > 0 && args[1] !== c.shapes[0].index.count), parts = drawn.filter((d, i) => i && d.index === drawn[i - 1].index && d.args[3] > drawn[i - 1].args[3] && JSON.stringify(d.values) === JSON.stringify(drawn[i - 1].values));
      for (const d of parts) {
        const { args: [, count, , from], ...set } = d, { args: [, last, , start], ...was } = drawn[drawn.indexOf(d) - 1];
        assert.ok(from > start + last * 2, `${name}: a part follows the one before with something between them`);
        assert.deepEqual(set, was, `${name}: everything is still set up`);
      }
      for (const { args } of drawn) chosen.add(args.join(' '));
      assert.ok(drawn.length >= 3 && drawn.every(({ args }) => args[1] < all), `${name}: picture ${n}`);
      if (n === 11) assert.ok(chosen.size > 8, `${name}: whoever looks round sees other parts`);
      c.several = (c.several ?? 0) + parts.length;
      same(c, `${name} picture ${n}`);
    }
    assert.ok(c.several >= 6, `${name}: only ${c.several} times there was more than one part`);
  }
});

// What hardly ever comes together by chance. Every one gets a new city, with nothing in it.
const RARE = {
  'the same picture again and again, without steps after it'(c, look) {
    c.put(c.shapes[0], c.materials[0]);
    for (let n = 0; n < 4; n++) { c.camera.position.x = n; c.only(); look(); }
  },
  'one thing always takes the long way, and is the last one of a picture and the first one of the next'(c, look) {
    for (const k of [1, 2]) c.put(c.shapes[0], c.materials[0], k);
    c.put(c.shapes[4], c.materials.at(-3), 3); // not fixed
    for (let n = 0; n < 4; n++) { c.only(); look(); }
    c.shapes[4].dispose();
    for (let n = 0; n < 2; n++) { c.only(); look(); }
    c.materials.at(-3).dispose();
    for (let n = 0; n < 2; n++) { c.only(); look(); }
  },
  'a lamp goes on, a surface gets another picture, the lamp goes off'(c, look) {
    const [, , , , ground] = c.materials, lamp = new THREE.PointLight(0xffaa66, 5);
    c.put(c.shapes[0], ground);
    for (const change of [() => {}, () => {}, () => c.scene.add(lamp), () => (ground.map = c.maps[2]), () => c.scene.remove(lamp), () => {}, () => (ground.map = c.maps[1]), () => {}]) { change(); c.draw(); look(); }
  },
  'the same, but the lamp goes on while the city is drawn to the screen'(c, look) {
    const [, , , , ground] = c.materials, lamp = new THREE.PointLight(0xffaa66, 5);
    c.put(c.shapes[0], ground);
    for (let n = 0; n < 3; n++) { c.only(); look(); }
    c.scene.add(lamp);
    c.only(c.scene, null);
    look();
    c.scene.remove(lamp);
    c.only(c.scene, null);
    look();
    ground.map = c.maps[2];
    for (let n = 0; n < 3; n++) { c.only(); look(); }
  },
  'the city is drawn to the screen, brighter every time'(c, look) {
    c.put(c.shapes[0], new THREE.MeshLambertMaterial());
    for (const r of c.both) r.toneMapping = THREE.ACESFilmicToneMapping;
    for (let n = 1; n < 5; n++) {
      for (const r of c.both) r.toneMappingExposure = n;
      c.only(c.scene, null);
      look();
    }
  },
  'every picture has a new camera'(c, look) {
    c.put(c.shapes[0], c.materials[0]);
    for (let n = 1; n < 5; n++) { c.camera = new THREE.PerspectiveCamera(50 + n, 4 / 3, 0.1, 1000); c.only(); look(); }
  },
  'two lights throw shadows'(c, look) {
    const second = new THREE.DirectionalLight(0xffffff, 1);
    second.position.set(5, 5, 0);
    second.castShadow = true;
    second.shadow.mapSize.set(64, 64);
    c.scene.add(second);
    for (const k of [0, 1]) c.put(c.shapes[k], c.materials[0], k).castShadow = true;
    for (let n = 0; n < 4; n++) { c.only(); look(); }
  },
  'two scenes with other lights use the same surfaces'(c, look) {
    const other = new THREE.Scene(), sun = new THREE.DirectionalLight(0xff0000, 7);
    sun.position.set(3, 1, 0);
    other.add(sun, new THREE.HemisphereLight(0x00ff00, 0x0000ff, 4));
    other.fog = c.scene.fog;
    c.put(c.shapes[0], c.materials[0]);
    other.add(c.put(c.shapes[1], c.materials[0]).clone());
    for (let n = 0; n < 8; n++) { c.only(n % 4 > 1 ? other : c.scene); look(); }
  },
  'one step draws to the screen and into a picture'(c, look) {
    for (let n = 0; n < 8; n++) {
      for (const r of c.both) c.passes[0].draw(r, n % 4 > 1 ? null : c.small);
      look();
    }
  },
  'steps into pictures with soft edges, and into those that need smaller copies of themselves'(c, look) {
    const soft = new THREE.WebGLRenderTarget(16, 16, { samples: 4 }), copies = new THREE.WebGLRenderTarget(16, 16, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    for (let n = 0; n < 4; n++) for (const target of [soft, copies, c.small]) {
      for (const r of c.both) c.passes[0].draw(r, target);
      look();
    }
  },
  'signs with another picture between two things of one surface'(c, look) {
    const [a, b] = c.materials.filter((m) => m.kin?.startsWith('sign'));
    c.put(c.shapes[0], a, 0);
    c.put(c.shapes[0], b, 1);
    for (let n = 0; n < 3; n++) { c.only(); look(); }
    c.put(c.shapes[1], a, 2, 1); // comes last, and has never been drawn: that takes the long way
    c.only();
    look();
  },
  async 'trains go by, and the player walks'(c, look) {
    const { Trains, trainShapes } = await import('../src/transit/trains.js'), { buildCar } = await import('../src/transit/cars.js'), { Network } = await import('../src/transit/network.js');
    const { Avatar } = await import('../src/life/avatar.js'), { peopleMaterials } = await import('../src/life/people.js');
    const network = new Network(JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL('../public/data/transit.bin', import.meta.url))))), { camera, scene, sun } = c;
    for (const line of network.lines) for (const stops of line.stops) for (const stop of stops) stop.edge = {};
    const trains = new Trains(network, { group: scene, surface: { visible: true }, showDeep: true }, { view: 3000, lines: 1, seats: 12, windows: 60, shadows: sun.castShadow }, await trainShapes(network, { make: async (_, options) => buildCar(options) }));
    const avatar = new Avatar(scene, peopleMaterials().light, { shadows: sun.castShadow, plain: true }), p = { x: 0, y: 0, z: 0, turn: 0, step: 0, stride: 1, sit: 0, air: 0, speed: 1.7, vy: 0, high: 0 }, at = [0, 0, 0];
    // three.js sends only the part of a list that is told to it, and forgets that part then. Here two renderers want to know it.
    trains.group.traverse((m) => { const list = m.geometry?.attributes.aAt.data; if (list) list.clearUpdateRanges = () => {}; });
    for (const [i, line] of [...network.lines, network.lines[0]].entries()) {
      network.clock = 9 * 3600 + i * 40;
      for (let n = 0; n < 4; n++) {
        network.clock += 0.4;
        const t = network.train(line, 0, {});
        line.paths[t.d].at(t.s, at);
        camera.position.set(at[0] + 9, at[1] + 3, at[2] + 9);
        camera.lookAt(at[0], at[1], at[2]);
        camera.updateMatrixWorld();
        trains.update(camera);
        Object.assign(p, { x: at[0] + 6, y: at[1], z: at[2] + 6 + n * 0.05, step: n * 0.3 });
        avatar.draw(p, 0.03);
        c.only();
        assert.ok(look() > 2, `${line.id}: there is something to draw`);
      }
    }
  },
  'more of a shape are asked for than its list has'(c, look) {
    c.put(c.shapes.at(-1), c.materials[2]);
    for (const n of [3, 14, 14, 2, 14]) { c.shapes.at(-1).instanceCount = n; c.only(); look(); }
  },
  'two shapes share their lists: these change, then one shape after the other is thrown away'(c, look) {
    const { one } = c, many = c.shapes.at(-1), again = () => { for (let n = 0; n < 3; n++) { c.only(); look(); } };
    c.put(one, c.materials[0]);
    c.put(many, c.materials[2]);
    again();
    for (const list of [one.index, one.attributes.position]) { list.array[1] = 2; list.needsUpdate = true; again(); }
    for (const shape of [one, many, one]) { shape.dispose(); again(); }
  },
  'only one of two alike surfaces is changed'(c, look) {
    const [a, b] = c.materials.filter((m) => m.kin === 'ground');
    c.put(c.shapes[0], a, 0);
    c.put(c.shapes[0], b, 1);
    for (let n = 0; n < 3; n++) { c.only(); look(); }
    Object.assign(b, { alphaTest: 0.5, needsUpdate: true });
    for (let n = 0; n < 3; n++) { c.only(); look(); }
  },
};
for (const [name, run] of Object.entries(RARE)) {
  test(name, async () => {
    for (const options of [{}, { reversed: true }, { shadows: true }]) {
      const c = city(options);
      let n = 0;
      await run(c, () => same(c, `${Object.keys(options)} picture ${++n}`));
    }
  });
}
