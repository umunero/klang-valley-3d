// The programs for the graphics chip, with a pretended chip: which come before the start, which after it, and who does not have to wait.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';

globalThis.document ??= { hidden: false };
globalThis.requestAnimationFrame ??= (fn) => setTimeout(fn, 1);
const { Programs } = await import('../src/world/programs.js');
const { kinds, tune } = await import('../src/world/shade.js');

// How many programs are made side by side depends on the processors: one with 2 of them, four with 8 or more. What has to hold on every device is tried with all these
// numbers, whatever this computer has.
const CORES = [2, 4, 6, 8], madeFor = {};
for (const cores of CORES) {
  Object.defineProperty(navigator, 'hardwareConcurrency', { value: cores, configurable: true });
  madeFor[cores] = (await import(`../src/world/programs.js?cores=${cores}`)).Programs;
}
const everywhere = (name, fn) => test(name, { concurrency: CORES.length }, (t) => Promise.all(CORES.map((cores) => t.test(`${cores} processors`, () => fn(cores)))));

// A chip that needs `slow` ms for every program. asked: the names of the surfaces in the order in which their programs were asked for.
function chip({ behind = true, slow = 2, cores } = {}) {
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
  const programs = new (madeFor[cores] ?? Programs)({ renderer, scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(), picture: { scene: null, steps: () => [] }, light: { shadows: false }, sky: { clouds: { steps: () => [] } } });
  programs.steps = () => {};
  return { programs, asked, drawn, renderer };
}

const surface = (name) => Object.assign(new THREE.MeshBasicMaterial(), { name });
const painted = (name) => tune(surface(name), name, { color: `// ${name}` }); // one that is not small
const pause = (ms) => new Promise((done) => setTimeout(done, ms));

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

test('a program that is gone again, or one that fails, keeps no surface invisible', async (t) => {
  kinds.clear();
  const wrong = t.mock.method(console, 'error', () => {});
  const { programs, renderer } = chip(), tunnel = surface('tunnel'), train = surface('train');
  let greeted = 0;
  renderer.info.programs.push({ program: undefined, isReady: () => true, getUniforms: () => assert.fail('it is gone') }, { program: {}, isReady: () => true, getUniforms: () => greeted++ });
  programs.later(tunnel, train);
  await programs.all();
  await programs.finish();
  assert.equal(greeted, 1);
  assert.equal(wrong.mock.callCount(), 0);
  assert.ok(tunnel.visible && train.visible);

  const other = chip(), leaf = surface('leaf');
  other.renderer.info.programs.push({ program: {}, isReady: () => true, getUniforms: () => { throw new Error('refused'); } });
  other.programs.later(leaf);
  await other.programs.finish();
  assert.equal(wrong.mock.callCount(), 1);
  assert.ok(leaf.visible, 'an error with another program does not keep it invisible');
});

test('the arrow that leads people is there before the trains', async () => {
  kinds.clear();
  const { programs, asked } = chip();
  programs.later(surface('room'), surface('train'));
  programs.later(surface('arrow'));
  await programs.finish();
  assert.deepEqual(asked, ['arrow', 'room', 'train']);
});

test('what somebody needs now comes before all others, also when it was asked for earlier', async () => {
  kinds.clear();
  const { programs, asked } = chip(), tower = surface('tower'), all = Array.from({ length: 12 }, (_, i) => programs.make(surface(`front ${i}`)));
  all.push(programs.make(tower));
  assert.equal(programs.make(tower, true), all.at(-1), 'it is not made twice');
  await Promise.all(all);
  assert.equal(asked.length, 13);
  assert.ok(asked.indexOf('tower') < 5, `only what was on its way already came before it: ${asked.join(', ')}`);
  programs.make(tower, true); // it is there already
  assert.equal(programs.jobs.length, 0);
});

everywhere('who walks around does not see the picture stand still: the first use of a program waits for a better moment, but not for ever', async (cores) => {
  const { programs, drawn } = chip({ cores });
  let walks = true;
  Object.assign(programs, { calm: true, unseen: () => !walks });
  const tower = programs.make(painted('tower'));
  await programs.make(surface('arrow')); // a small one that three.js brings: nobody notices it
  await pause(300);
  assert.deepEqual(drawn, ['arrow']);
  walks = false;
  await tower;
  assert.deepEqual(drawn, ['arrow', 'tower']);
  // Somebody who never stops
  walks = true;
  const from = performance.now();
  await programs.make(painted('hill'));
  assert.ok(Math.abs(performance.now() - from - 3000) < 900, `${Math.round(performance.now() - from)} ms`);
  // A jump: the screen gets dark, and what comes now is needed.
  const train = painted('train'), late = programs.make(painted('mosque'));
  programs.later(train);
  programs.finish();
  const jump = performance.now();
  await programs.hurry();
  await late;
  assert.ok(performance.now() - jump < 900, `${Math.round(performance.now() - jump)} ms`);
  assert.deepEqual(drawn.slice().sort(), ['arrow', 'hill', 'mosque', 'tower', 'train']);
});

everywhere('who waits for a better moment when somebody jumps comes at once, also when nothing is missing at the new place', async (cores) => {
  const { programs, drawn } = chip({ cores }), names = ['tower', 'hill', 'mosque'];
  Object.assign(programs, { calm: true, unseen: () => false }); // somebody walks, and nobody says yet that the screen is dark
  const all = names.map((name) => programs.make(painted(name)));
  await pause(400);
  assert.deepEqual(drawn, [], 'they wait');
  const jump = performance.now();
  await programs.hurry();
  await Promise.all(all);
  assert.ok(performance.now() - jump < 900, `${Math.round(performance.now() - jump)} ms`);
  assert.deepEqual(drawn, names);
  // At the new place somebody walks again, and the picture must not stand still there either.
  await pause(600);
  const station = programs.make(painted('station'));
  await pause(400);
  assert.deepEqual(drawn, names, 'it waits again');
  programs.calm = false;
  await station;
});

test('nobody stands behind those that wait, however few programs are made side by side, and for somebody who never stops they come one by one', async () => {
  kinds.clear();
  const { programs, asked, drawn } = chip(), names = ['tower', 'hill', 'mosque', 'station'], at = [], from = performance.now(), past = () => performance.now() - from;
  Object.assign(programs, { calm: true, unseen: () => false });
  const all = names.map((name) => programs.make(tune(surface(name), name, { color: `// ${name}` })).then(() => at.push(past())));
  await programs.make(surface('arrow'));
  assert.ok(past() < 900, `the arrow after ${Math.round(past())} ms`);
  assert.deepEqual([asked.length, drawn], [5, ['arrow']], 'all programs are made, but only the arrow was used');
  await Promise.all(all);
  assert.deepEqual(drawn.slice(1).sort(), names.sort());
  at.forEach((ms, i) => assert.ok(ms >= 3000 + i * 750 && ms < 3900 + i * 1000, `number ${i + 1} after ${Math.round(ms)} ms`));
});

test('it is known which surfaces the graphics chip met between two moments', async () => {
  kinds.clear();
  const { programs } = chip(), street = tune(surface('street'), 'road', { color: '' }), from = performance.now();
  await programs.make(street);
  const between = performance.now();
  await new Promise((done) => setTimeout(done, 5));
  await programs.make(surface('plain'));
  assert.deepEqual(programs.met(from, between), ['road']);
  assert.deepEqual(programs.met(between, performance.now()), ['MeshBasicMaterial']);
});
