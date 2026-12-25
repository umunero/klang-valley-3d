// The quicker ways to draw (src/world/shortway.js) leave out work of three.js. Here the real three.js draws the same scenes with
// and without them on a pretended graphics chip (chip.js). For every single drawing the same things have to be set up.

import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { createCanvas } from '@napi-rs/canvas';
import { chip } from './chip.js';

globalThis.document ??= { createElement: () => createCanvas(1, 1) };
const { signMaterial } = await import('../src/transit/signs.js');
const { Build, KIND } = await import('../src/world/build.js');
const { geometryOf } = await import('../src/world/built.js');
const { glassMaterial, groundMaterial, richMaterial } = await import('../src/world/materials.js');
const { Pass } = await import('../src/world/picture.js');
const { shared } = await import('../src/world/shade.js');
const { fixed, shortWay } = await import('../src/world/shortway.js');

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

const picture = () => {
  const t = new THREE.DataTexture(new Uint8Array(16), 2, 2);
  t.needsUpdate = true;
  return t;
};
const box = (kind) => geometryOf(new Build().use(0x887766, kind).box(0, 1, 0, 1, 0, 1));

function city(shadows) {
  const chips = [chip(), chip()], [plain, quick] = chips.map((c) => new THREE.WebGLRenderer({ canvas: c.canvas, context: c.gl, antialias: false, depth: false }));
  for (const r of [plain, quick]) r.shadowMap.enabled = shadows;
  const asked = { long: 0 }, usual = quick.renderBufferDirect;
  quick.renderBufferDirect = (...args) => { asked.long++; usual(...args); };
  shortWay(quick, shared);

  for (const name of ['uNoise', 'uLamps', 'uOpen', 'uSigns', 'uShops']) shared[name].value = picture();
  shared.uFarShadow.value = new THREE.DepthTexture(4, 4);
  Object.assign(shared.uFarShadow.value, { compareFunction: THREE.LessEqualCompare, needsUpdate: true });
  const scene = new THREE.Scene(), sun = new THREE.DirectionalLight(0xffffff, 2), camera = new THREE.PerspectiveCamera(60, 4 / 3, 0.1, 1000);
  scene.fog = new THREE.FogExp2(0xffffff, 0.001);
  scene.add(sun, new THREE.HemisphereLight(0xffffff, 0x444444, 1));
  const maps = [picture(), picture(), picture()], shapes = [box(KIND.paint), box(KIND.tile), box(KIND.steel), fixed(new THREE.BoxGeometry(1, 1, 1)), new THREE.BoxGeometry(1, 2, 1)];
  const many = fixed(new THREE.InstancedBufferGeometry()), one = box(KIND.concrete);
  many.index = one.index;
  for (const name in one.attributes) many.setAttribute(name, one.attributes[name]);
  many.setAttribute('aAt', new THREE.InstancedBufferAttribute(new Float32Array(40), 4));
  many.instanceCount = 6;
  shapes.push(many);
  const materials = [richMaterial('one'), richMaterial('two', { color: 'diffuseColor.r *= 0.5;' }), glassMaterial(), ...maps.map((map) => groundMaterial(map)), ...maps.map((map) => signMaterial(map)),
    signMaterial(maps[0], 0.5), new THREE.MeshLambertMaterial({ color: 0x336699, side: THREE.DoubleSide }), new THREE.MeshBasicMaterial({ map: maps[1] })];
  const passes = [new Pass('uniform sampler2D tFrom; uniform vec2 uStep; void main() { gl_FragColor = texture2D(tFrom, vUv + uStep); }', { tFrom: { value: null }, uStep: { value: new THREE.Vector2() } }),
    new Pass('uniform sampler2D tFrom; uniform float uSeed; void main() { gl_FragColor = texture2D(tFrom, vUv) * uSeed; }', { tFrom: { value: null }, uSeed: { value: 1 } })];
  const wide = new THREE.WebGLRenderTarget(64, 64, { type: THREE.HalfFloatType }), small = new THREE.WebGLRenderTarget(16, 16, { depthBuffer: false });

  // One picture, as the game makes it: the city into a picture of its own, then the steps up to the screen.
  const draw = () => {
    for (const r of [plain, quick]) {
      r.setRenderTarget(wide);
      r.render(scene, camera);
      passes[0].uniforms.tFrom.value = wide.texture;
      passes[0].draw(r, small);
      passes[1].uniforms.tFrom.value = small.texture;
      passes[1].draw(r, null);
    }
  };
  return { chips, asked, scene, sun, camera, maps, shapes, materials, passes, draw };
}

// Both chips have drawn the same. three.js also asks for no triangles at all, the quick way leaves that out.
function same(chips, when) {
  const [plain, quick] = chips.map(({ drawn }) => drawn.splice(0).filter(({ args }) => args?.[1] !== 0));
  assert.deepEqual(chips[1].faults, [], when);
  assert.equal(quick.length, plain.length, `${when}: number of drawings`);
  for (const [i, a] of plain.entries()) for (const part in a) assert.deepEqual(quick[i][part], a[part], `${when}, drawing ${i + 1} of ${plain.length}, ${part}`);
}

// Forty things from few shapes and surfaces, like houses and roads.
function fill({ scene, shapes, materials }, { of, roll }) {
  return Array.from({ length: 40 }, () => {
    const m = new THREE.Mesh(of(shapes), of(materials));
    m.position.set(roll() * 20 - 10, roll() * 6, -5 - roll() * 30);
    m.frustumCulled = false;
    scene.add(m);
    return m;
  });
}

test('while nothing changes, nearly everything is drawn the quick way, and like three.js does it', () => {
  for (const shadows of [false, true]) {
    const c = city(shadows);
    fill(c, dice(1));
    for (let n = 1; n <= 5; n++) {
      c.asked.long = 0;
      c.draw();
      const all = c.chips[0].drawn.filter(({ what }) => what !== 'clear').length, { long } = c.asked;
      same(c.chips, `picture ${n}`);
      // With shadows only what follows a thing with the same surface is quick.
      if (n > 2) assert.ok(long < all * (shadows ? 0.75 : 0.2), `${long} of ${all} drawings took the long way`);
    }
  }
});

test('whatever changes between two pictures, the quick way sets up the same as three.js', () => {
  for (const shadows of [false, true]) {
    for (let seed = 1; seed <= 12; seed++) {
      const c = city(shadows), d = dice(seed), { of, roll, upTo } = d, things = fill(c, d), lamp = new THREE.PointLight(0xffaa66, 5), done = [];
      const changes = {
        'a thing moves': () => of(things).position.set(roll() * 20 - 10, roll() * 6, -5 - roll() * 30),
        'a thing is mirrored': () => (of(things).scale.x *= -1),
        'a thing is hidden or shown': () => { const m = of(things); m.visible = !m.visible; },
        'a thing gets another surface': () => (of(things).material = of(c.materials)),
        'a thing gets another shape': () => (of(things).geometry = of(c.shapes)),
        'a thing takes shadows or not': () => { const m = of(things); m.receiveShadow = !m.receiveShadow; },
        'things come in another order': () => (of(things).renderOrder = upTo(3)),
        'part of a shape is drawn': () => of(c.shapes).setDrawRange(upTo(3) * 6, of([0, 6, 12, Infinity])),
        'a shape gets other corners': () => (of(c.shapes).index.needsUpdate = true),
        'points of a shape move': () => (of(c.shapes).attributes.position.needsUpdate = true),
        'a shape is thrown away and used again': () => of(c.shapes).dispose(),
        'there are more or fewer of a shape': () => (c.shapes.at(-1).instanceCount = 1 + upTo(9)),
        'a surface is made anew': () => (of(c.materials).needsUpdate = true),
        'a surface shows its other side': () => { const m = of(c.materials); m.side = of([THREE.FrontSide, THREE.DoubleSide, THREE.BackSide]); m.needsUpdate = true; },
        'a surface gets another picture': () => { const m = of(c.materials.filter((q) => q.map)); m.map = of(c.maps); },
        'a picture is painted anew': () => (of([...c.maps, shared.uLamps.value, shared.uNoise.value]).needsUpdate = true),
        'a shared picture is another one': () => (shared.uLamps.value = of(c.maps)),
        'time passes': () => { shared.uTime.value += 0.016; shared.uNight.value = roll(); },
        'the sun moves': () => { c.sun.position.set(roll(), roll(), roll()); c.sun.intensity = roll() * 3; },
        'the haze changes': () => (c.scene.fog.density = roll() * 0.01),
        'a lamp is switched on or off': () => (lamp.parent ? c.scene.remove(lamp) : c.scene.add(lamp)),
        'somebody walks and looks round': () => { c.camera.position.x = roll() * 4; c.camera.rotation.y = roll() - 0.5; },
        'the camera sees wider': () => { c.camera.fov = 50 + roll() * 30; c.camera.updateProjectionMatrix(); },
        'the last step changes': () => { c.passes[1].uniforms.uSeed.value = roll(); c.passes[0].uniforms.uStep.value.set(roll(), roll()); },
        nothing: () => {},
      };
      for (let n = 1; n <= 40; n++) {
        const names = Array.from({ length: 1 + upTo(3) }, () => of(Object.keys(changes)));
        for (const name of names) changes[name]();
        done.push(names.join(', '));
        c.draw();
        same(c.chips, `shadows ${shadows}, seed ${seed}, picture ${n}, after: ${done.slice(-3).join(' | ')}`);
      }
    }
  }
});
