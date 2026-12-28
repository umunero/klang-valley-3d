// The programs for the graphics chip, with a pretended chip: which come before the start, which after it, and who does not have to wait.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';

globalThis.document ??= { hidden: false };
globalThis.requestAnimationFrame ??= (fn) => setTimeout(fn, 1);
const { Programs } = await import('../src/world/programs.js');
const { kinds } = await import('../src/world/shade.js');

// A chip that needs `slow` ms for every program. asked: the names of the surfaces in the order in which their programs were asked for.
function chip({ behind = true, slow = 2 } = {}) {
  const asked = [], drawn = [], ready = new Map();
  const renderer = {
    extensions: { has: () => behind }, info: { programs: [] }, debug: {}, shadowMap: {},
    properties: { get: (material) => ({ currentProgram: { program: material, isReady: () => performance.now() > ready.get(material) } }) },
    setRenderTarget() {},
    compile(scene) {
      const all = new Set();
      scene.traverse(({ material }) => {
        asked.push(material.name);
        ready.set(material, performance.now() + slow);
        all.add(material);
      });
      return all;
    },
    render: (scene) => scene.traverse((o) => o.isMesh && o.material.visible && drawn.push(o.material.name)),
    getContext: () => ({ getProgramParameter: () => true, flush() {} }),
  };
  const programs = new Programs({ renderer, scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(), picture: { scene: null, steps: () => [] }, light: { shadows: false }, sky: { clouds: { steps: () => [] } } });
  programs.steps = () => {};
  return { programs, asked, drawn };
}

const surface = (name) => Object.assign(new THREE.MeshBasicMaterial(), { name });

test('surfaces that nobody sees at the start do not hold it up, and nothing is drawn with them until their programs are there', async () => {
  kinds.clear();
  const { programs, asked, drawn } = chip(), street = surface('street'), tunnel = surface('tunnel');
  programs.later(tunnel);
  assert.equal(tunnel.visible, false);
  kinds.set('street', street).set('tunnel', tunnel);
  programs.scene.add(new THREE.Mesh(programs.dot, tunnel));
  await programs.all();
  assert.deepEqual(asked, ['street']);
  assert.equal(tunnel.visible, false);
  programs.calm = true;
  await programs.finish();
  assert.deepEqual(asked, ['street', 'tunnel']);
  assert.equal(tunnel.visible, true);
  assert.ok(drawn.includes('tunnel'), 'its program has been used once before somebody sees it');
});

test('a browser that cannot make programs in the background makes all of them before the start', async () => {
  kinds.clear();
  const { programs, asked } = chip({ behind: false }), tunnel = surface('tunnel');
  programs.later(tunnel);
  assert.equal(tunnel.visible, true);
  kinds.set('tunnel', tunnel);
  await programs.all();
  assert.deepEqual(asked, ['tunnel']);
});

test('who jumps to another place right after the start gets the missing surfaces before all others', async () => {
  kinds.clear();
  const { programs, asked } = chip(), fronts = Array.from({ length: 12 }, (_, i) => surface(`front ${i}`)), late = [surface('tunnel'), surface('train')];
  programs.later(...late);
  await programs.all();
  programs.calm = true;
  const fine = fronts.map((front) => programs.make(front)), rest = programs.finish();
  await programs.hurry();
  assert.ok(late.every((m) => m.visible), 'all can be drawn when the jump ends');
  const before = asked.filter((name) => name.startsWith('front')).length;
  assert.ok(before < 8, `only what was on its way already came before them, not ${before} fronts`);
  assert.equal(programs.calm, true);
  await Promise.all([...fine, rest]);
  assert.equal(asked.length, 14, 'nothing is made twice, nothing is left out');
  await programs.hurry(); // nothing is missing: no wait
});
