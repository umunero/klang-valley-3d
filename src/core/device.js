// What this device can do, and how earlier visits ended.
//
// A page that is too much for a phone just disappears and starts again. So the page leaves a note
// while the city is running and takes it away when somebody leaves. If the note is still there at the
// next visit, the city was too much: then it gets simpler, and in the end only the lesson and the map
// are left, which run everywhere.

import { chipByName } from './chips.js';
import { ORDER, save, settings, tooSlow } from './settings.js';

const NOTE = 'klang-valley-3d-run', PLACE = 'klang-valley-3d-place', WISH = 'klang-valley-3d-wish', LOCK = 'klang-valley-3d';

const read = (box, key) => {
  try {
    return JSON.parse(globalThis[box].getItem(key));
  } catch {
    return null; // nothing there, or private windows that allow no saving
  }
};
const write = (box, key, value) => {
  try {
    if (value) globalThis[box].setItem(key, JSON.stringify(value));
    else globalThis[box].removeItem(key);
  } catch {
    // not important
  }
};

const REST = 'The lesson and the map work in full.';

// Why there is no 3D city, and what the button that tries it anyway says.
export const FLAT = {
  asked: { why: `You opened the light version without the 3D city. ${REST}`, again: 'Show the 3D city' },
  webgl: { why: `This browser cannot draw the 3D city. An update of the browser or another one may help. ${REST}` },
  slow: { why: `This browser draws without the graphics chip, so the 3D city would be very slow. Often it helps to switch on "hardware acceleration" in the settings of the browser. ${REST}`, again: 'Show the 3D city anyway' },
  weak: { why: `This device is too slow to show the 3D city smoothly. ${REST}`, again: 'Show the 3D city anyway' },
  memory: { why: `This device has little memory, so the 3D city could close the browser. ${REST}`, again: 'Show the 3D city anyway' },
  fell: { why: `The 3D city was too much for this device the last times. ${REST}`, again: 'Try the 3D city again' },
  offline: { why: 'There is no internet at the moment, and the 3D city needs it. The lesson and the map still work.', again: 'Try the 3D city again' },
  load: { why: `The 3D city could not be loaded. Check your connection. ${REST}`, again: 'Try again' },
};

// The name of the graphics chip, or null when the browser cannot draw in 3D the way the city needs it.
function chipName() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return null;
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return name;
  } catch {
    return null;
  }
}

// Loads the page anew, or with another address. From now on nobody may send the browser back in its history: Chrome would forget about the
// loading (tried on 28 December 2026). See src/ui/back.js.
export const leaving = { now: false };

export function startAgain(address) {
  leaving.now = true;
  if (address) location.assign(address);
  else location.reload();
}

// Starts the page again, this time with the city in any case.
export function tryCity() {
  write('sessionStorage', WISH, true);
  startAgain(read('sessionStorage', WISH) ? '' : '?3d');
}

// Gives one of FLAT if this device should start without the city, otherwise null.
// asked: somebody wants no city. force: somebody wants it in any case.
export async function whyFlat({ asked = false, force = false } = {}) {
  await lastVisit();
  force ||= !!read('sessionStorage', WISH);
  write('sessionStorage', WISH); // only once, in case the city closes the page again
  if (asked && !force) return FLAT.asked;
  const name = chipName();
  if (name === null) return FLAT.webgl;
  if (force) return null;
  if ((settings.fell?.[ORDER[0]] ?? 0) >= 2) return FLAT.fell;
  if (chipByName(name) < 0.05 && chipByName(name) !== null) return FLAT.slow;
  if (navigator.deviceMemory <= 1) return FLAT.memory;
  // weak: how it went the last time, if the city has been shown here.
  const offline = navigator.onLine === false; // true only means that there may be internet
  if (settings.weak ?? (!offline && (await tooSlow()))) return FLAT.weak;
  return offline ? FLAT.offline : null;
}

// The city is jerky although everything is left out that can be. From now on this device starts with
// the lesson and the map.
export function goFlat() {
  save({ weak: true });
  startAgain(/[?&]3d\b/.test(location.search) ? '?2d' : '');
}

// Did the last visit end with a crash?
async function lastVisit() {
  const note = read('localStorage', NOTE);
  if (!note) return;
  // The game may be open in another window. That window holds the lock as long as it lives.
  const locks = await navigator.locks?.query?.().catch(() => null);
  if (locks?.held.some((l) => l.name === LOCK)) return;
  write('localStorage', NOTE);
  if (Date.now() - note.at < 7 * 864e5) tooMuch(note.level);
}

// The city was too much at this level: use a lower one from now on. It gets another chance after some days, but only one: the second time this
// counts for good.
export function tooMuch(level) {
  const at = ORDER.indexOf(level), times = (settings.fell?.[level] ?? 0) + 1;
  const changes = { fell: { ...settings.fell, [level]: times } };
  if (at > 0) {
    const { found } = settings;
    changes.level = 'auto';
    if (found) changes.found = { ...found, level: ORDER[Math.min(at - 1, Math.max(0, ORDER.indexOf(found.level)))], most: ORDER[at - 1], since: times > 1 ? undefined : Date.now(), days: Math.max(9, found.days ?? 0) };
  }
  save(changes);
}

// Call this when the city starts.
export function cityRuns(level) {
  let note = { level, at: Date.now() };
  write('localStorage', NOTE, note);
  navigator.locks?.request?.(LOCK, { mode: 'shared' }, () => new Promise(() => {})).catch(() => {});
  addEventListener('pagehide', () => write('localStorage', NOTE, (note = null)));
  // In the background a phone may close the page at any time. That says nothing about the city.
  document.addEventListener('visibilitychange', () => note && write('localStorage', NOTE, document.hidden ? null : note));
}

// The city has run for a while without trouble.
export function cityIsFine(level) {
  if (settings.fell?.[level]) save({ fell: { ...settings.fell, [level]: 0 } });
}

// Where somebody was, for the case that the page has to start again.
// place: { x, z, turn, pitch, station, time }
export const keepPlace = (place) => write('sessionStorage', PLACE, place && { ...place, at: Date.now() });

export function lastPlace() {
  const place = read('sessionStorage', PLACE);
  keepPlace(null);
  return place && Date.now() - place.at < 40 * 60000 ? place : null;
}
