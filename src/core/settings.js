// Graphics levels and the player's choices, remembered in this browser only.

import { chipByName } from './chips.js';
import { brainTest, chipTest } from './speed.js';

// near, mid, far: metres up to which streets have all, some or few details. paint: dots of the ground
// picture for these three. fine, leaves, lamps: metres up to which people have all details, trees have
// leaves and street lamps are drawn. inside, shape: metres up to which cars have an inside, and their
// exact shape. seats, windows: the same for trains. famous, shells, halls: metres up to which landmarks have
// all details, stations are drawn, and their inside is there. plain: made of few and simple shapes.
// view: metres until the haze hides most things. reach: metres with sharp shadows.
// people, cars: how many others there are at most. The owner wants none, to save work for the processor. Then
// nothing of them is loaded, and there is no driving, no traffic light and no sound of the streets. To bring them
// back, write numbers here again; they were 12, 26, 56, 90 people and 8, 16, 34, 54 cars.
// jam: only on the 22 roads that are jammed most the owner wants cars since 28 December 2026, see src/life/jam.js. So many at most around
// the player, jamKinds: how many models of them, jamFar: metres up to which there are any. They stand close together, so many are needed.
// once, dots: milliseconds that the chip of a middling laptop needs for a picture, whatever its size, and for every million
// dots of it, see costOf() in looks.js. toil: milliseconds that its processor needs for a picture in the size of a phone;
// with people and cars 2.1, 2.6, 4.2 and 5.
export const LEVELS = {
  lowest: { near: 90, mid: 420, far: 1000, paint: [128, 256, 512], trees: 0.3, plain: true, shadows: false, shadowSize: 1024, reach: 60, people: 0, fine: 0, leaves: 30, lamps: 110, cars: 0, jam: 0, jamKinds: 0, jamFar: 0, inside: 7, shape: 40, seats: 3, windows: 25, famous: 160, shells: 700, halls: 100, view: 2800, samples: 0, glow: false, corners: false, once: 2.7, dots: 4.7, toil: 1.6 },
  low: { near: 150, mid: 900, far: 1900, paint: [128, 256, 512], trees: 0.45, plain: true, shadows: false, shadowSize: 1024, reach: 60, people: 0, fine: 5, leaves: 60, lamps: 200, cars: 0, jam: 240, jamKinds: 6, jamFar: 300, inside: 12, shape: 80, seats: 5, windows: 45, famous: 350, shells: 1000, halls: 150, view: 4300, samples: 0, glow: false, corners: false, once: 2.5, dots: 5.8, toil: 2 },
  medium: { near: 260, mid: 1300, far: 2700, paint: [256, 512, 1024], trees: 0.8, plain: false, shadows: true, shadowSize: 1024, reach: 62, people: 0, fine: 13, leaves: 85, lamps: 400, cars: 0, jam: 440, jamKinds: 10, jamFar: 440, inside: 32, shape: 130, seats: 22, windows: 120, famous: 800, shells: 1300, halls: 240, view: 5600, samples: 4, glow: true, corners: true, once: 3.9, dots: 5.9, toil: 3.2 },
  high: { near: 380, mid: 1800, far: 3600, paint: [256, 512, 1024], trees: 1, plain: false, shadows: true, shadowSize: 2048, reach: 95, people: 0, fine: 16, leaves: 85, lamps: 640, cars: 0, jam: 700, jamKinds: 23, jamFar: 560, inside: 45, shape: 160, seats: 40, windows: 190, famous: 1300, shells: 1500, halls: 330, view: 7000, samples: 4, glow: true, corners: true, once: 4.8, dots: 6.4, toil: 3.9 },
};
export const ORDER = Object.keys(LEVELS);
for (const l of ORDER) LEVELS[l].lines = 1; // how far tracks and trains can be seen, as a share of normal
export const DRIVING = ORDER.some((l) => LEVELS[l].cars > 0); // does the game speak of cars at all?

const KEY = 'klang-valley-3d';

// What the browser remembers now. Null when it cannot be read: private windows may not allow it.
function kept() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? {};
  } catch {
    return null;
  }
}

export const settings = { level: 'auto', sound: true, voice: true, mouse: 1, calm: false, ...kept() };

// Says whether it could be kept. Klang Valley 3D may be open in several tabs, and each knows only what was there when it was opened. So only the
// changes are written: until 29 December 2026 an old tab wrote back all it knew, and saved trips and the switch for notifications were gone.
export function save(changes) {
  Object.assign(settings, changes);
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...kept(), ...changes }));
    return true;
  } catch {
    return false; // mostly not important
  }
}

// Takes over what another tab has saved meanwhile. Says whether something of it is new.
export function takeOver(...names) {
  const now = kept(), text = (value) => JSON.stringify(value);
  const news = now ? names.filter((name) => text(now[name]) !== text(settings[name])) : [];
  for (const name of news) settings[name] = now[name];
  return news.length > 0;
}

// Is this a phone or a tablet? Fingers, no mouse.
export const handheld = () => matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches;

const device = () => ({ hand: handheld(), memory: navigator.deviceMemory, cores: navigator.hardwareConcurrency });

// With a processor slower than this the city shows less than some 25 pictures a second, whatever is
// left out. Measured on imitated phones: 14 to 19 at a speed of 0.08, and 29 at 0.10.
export const HOPELESS = 0.09;

// How fast the processor is. Measured at the first visit, and at every visit as long as it seems hopeless.
let measured;
export const brainSpeed = async () => (measured ??= settings.found?.brain > HOPELESS ? settings.found.brain : await brainTest());

// While a page starts, much else goes on in the device and can halve the result. So the best one counts.
const onceMore = async () => (measured = Math.max(await brainSpeed(), await brainTest()));

// A device that seems hopeless gets two more tries, a moment later.
export async function tooSlow() {
  for (let i = 0; i < 2 && (await brainSpeed()) < HOPELESS; i++) {
    await new Promise((r) => setTimeout(r, 500));
    await onceMore();
  }
  return (await brainSpeed()) < HOPELESS;
}

// The first level for a device: the nicest one that should run evenly. chip, brain: speed of the
// graphics chip and the processor.
// A cheap phone (0.17) shows 56 to 58 pictures a second on "lowest", but only 41 to 56 on "low". If a device has more room
// than it seemed, a later visit gets the next level, see nextvisit.js.
export function levelFor({ chip, brain = 1 }, { hand = false, memory, cores } = device()) {
  if (chip < 0.09 || brain < 0.2) return 'lowest';
  if (chip < 0.33 || brain < 0.33 || memory <= 2 || cores <= 2) return 'low';
  if (hand) return chip > 0.75 && brain > 0.38 && !(memory <= 4) ? 'medium' : 'low';
  if (chip < 0.6) return 'low'; // on "medium" it would never show 60 pictures a second, however few dots they have
  if (chip > 2.6 && brain > 0.55 && !(memory <= 4) && !(cores <= 4)) return 'high';
  return 'medium';
}

// What to believe of the test of a graphics chip. It often finds the chip of an iPhone asleep: one got less than 0.25 and then kept 60 pictures a second,
// as sharp as a phone gets them. So Apple's chips count as half a laptop at least. If that is too much, pace.js notices within seconds.
export const credible = (speed, name) => Math.min(3, Math.max(/apple/i.test(name) ? 0.5 : 0.25, speed));

// The test of the graphics chip, on a canvas of its own, so that nothing of it stays behind in the game. longest: milliseconds.
export function testChip(longest) {
  const own = document.createElement('canvas').getContext('webgl2', { powerPreference: 'high-performance' });
  const speed = chipTest(own, longest);
  own.getExtension('WEBGL_lose_context')?.loseContext();
  return speed;
}

// Which level to use, and how fast the graphics chip and the processor are as far as we know. The result
// of the first visit is kept, so that the city looks the same every time, and corrected by learn().
export async function chooseLevel(gl) {
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  let { found } = settings;
  if (found?.name !== name || !LEVELS[found.level]) {
    const speed = { chip: chipByName(name), brain: await onceMore() };
    if (speed.chip === null) {
      try {
        speed.chip = credible(testChip(), name);
      } catch (e) {
        console.warn('speed test', e);
        speed.chip = 0.5;
      }
    }
    let level = levelFor(speed);
    while (settings.fell?.[level] > 1 && level !== ORDER[0]) level = ORDER[ORDER.indexOf(level) - 1]; // see device.js
    found = { name, chip: +speed.chip.toFixed(2), brain: +speed.brain.toFixed(3), level };
    save({ found });
  }
  found = again(found);
  if (found !== settings.found) save({ found });
  return { level: LEVELS[settings.level] ? settings.level : found.level, chip: found.chip, brain: found.brain };
}

// A level was too much: what to remember, so that the next visits start with a lower one. days: until it gets another chance, the first time.
export const lower = (found, level, now = Date.now(), days = 1) => ({ level, most: level, since: now, days: Math.max(days, Math.min(90, (found?.days ?? 0) * 3)) });

// The next better level, if it is worth a try.
export const better = (found, level) => (level === found?.most ? undefined : ORDER[ORDER.indexOf(level) + 1]);

// Maybe only another program kept the device busy at that time. So after some days the better level
// gets another chance, and if it fails again, the next one comes much later.
export function again(found, now = Date.now()) {
  const next = ORDER.includes(found.most) && better(null, found.most);
  if (!(now - found.since > found.days * 864e5) || !next) return found;
  return { ...found, level: found.level === found.most ? next : found.level, most: undefined, since: undefined };
}

// The level of the next visit, as far as we know.
export const nextLevel = () => (LEVELS[settings.level] ? settings.level : settings.found?.level);

// Remembers how the city ran: the steps of pace.js, and for the next visit another level if this one was not the right one, see nextvisit.js.
export function learn(changes) {
  if (settings.found) save({ found: { ...settings.found, ...changes } });
}
