// The garage: a page to look over the real cars, one after the other, and to say which are right. The 3D part is in yard.js, what the page tells about
// each car in carfacts.js, and what somebody says about them is kept by carmarks.js. In the console: garage.
//
//   #saga or ?car=saga   starts with this car
//   ?still               stops the clock and shows nothing but the car, for tests and films: garage.step(seconds) and garage.draw() move it by hand

import { hasEngine } from '../src/life/apart.js';
import { movingShape } from '../src/life/carparts.js';
import { MODELS } from '../src/life/carshapes.js';
import { el } from '../src/ui/dom.js';
import { icon } from '../src/ui/icons.js';
import { ALWAYS, CARS, MADE, allPhotos, drawingLink, guesses, paints, photoLink, sizeOf } from './carfacts.js';
import { asText, openMarks } from './carmarks.js';
import Maker from './garageworker.js?worker&inline';
import { openYard } from './yard.js';

const IDS = Object.keys(CARS), PARTS = ['Front', 'Back', 'Side', 'Roof', 'Lamps', 'Wheels', 'Grille', 'Colour', 'Size', 'Inside', 'Something is missing'];
const VIEWS = [['Corner', 'corner'], ['Front', 'front'], ['Side', 'side'], ['Back', 'back'], ['Top', 'top'], ['Inside', 'inside']];
const SIDES = ['Front right', 'Front left', 'Rear right', 'Rear left'];
const $ = (id) => document.getElementById(id), full = (id) => `${CARS[id].maker} ${CARS[id].name}`;
const button = (inner, press, props) => el('button', { type: 'button', onclick: press, ...props }, ...[inner].flat());
const link = (spec, text, href) => el(spec, { href, target: '_blank', rel: 'noopener' }, text);
const asked = new URLSearchParams(location.search), still = asked.has('still');

let now = null, yard = null, marks = null;

// ---------- the shapes ----------

// They are made in the background. Where a browser does not allow that, the page makes them itself.
const shapes = {}, waiting = new Map();
let maker = null;
const byHand = (id, done) => setTimeout(() => done(movingShape({ id })), 30); // first the page may show that it works
try {
  maker = new Maker();
  maker.onmessage = ({ data: { id, made } }) => { waiting.get(id)?.(made); waiting.delete(id); };
  maker.onerror = (e) => {
    console.warn('garage: no helper in the background', e.message ?? '');
    maker = null;
    for (const [id, done] of waiting) byHand(id, done);
    waiting.clear();
  };
} catch { maker = null; }
const shapeOf = (id) => (shapes[id] ??= new Promise((done) => {
  if (!maker) return byHand(id, done);
  waiting.set(id, done);
  maker.postMessage({ id, kind: 'moving', about: { id } });
}));

// ---------- one car ----------

// Buttons that stay down: on() says whether.
let pressed = [];
const keepDown = (b, on) => { pressed.push([b, on]); return b; };
const flag = (text, on, set) => keepDown(button(text, () => set(!on())), on);
function showPressed() {
  for (const [b, on] of pressed) {
    const down = !!on();
    if (b.down !== down) { b.down = down; b.setAttribute('aria-pressed', String(down)); }
  }
}
// Somebody looks somewhere: the hint how to turn the car has done its work.
let spot = null; // the line of "Look here first" that was tapped last
function look(place, line = null) {
  spot = line;
  yard.look(place);
  $('hint').hidden = true;
}

const nextOf = (id) => { for (let i = 1; i < IDS.length; i++) { const other = IDS[(IDS.indexOf(id) + i) % IDS.length]; if (!marks.get(other)) return other; } return null; };

async function take(id) {
  if (!CARS[id]) return;
  saveNote();
  now = id;
  try { history.replaceState(null, '', `#${id}`); } catch { /* a frame may not allow it */ }
  showFacts();
  showMarks();
  const chip = $(`car-${id}`), strip = $('cars');
  strip.scrollLeft = chip.offsetLeft - (strip.clientWidth - chip.offsetWidth) / 2;
  if (!yard) return;
  $('wait').textContent = `Building the ${CARS[id].name}`;
  $('wait').hidden = false;
  const shape = await shapeOf(id);
  if (now !== id) return; // another one was chosen meanwhile
  yard.put(id, shape, paints(id)[CARS[id].first][1]);
  $('wait').hidden = true;
  showParts(shape);
  showPressed();
  if (!still) shapeOf(nextOf(id) ?? id); // then the next one is there at once
}

const mm = (v) => `${Math.round(v * 1000).toLocaleString('en')} mm`;
function showFacts() {
  const c = CARS[now], m = MODELS[now], [how, ...numbers] = c.made;
  pressed = pressed.filter(([b]) => $('views').contains(b));
  spot = null;
  const line = ([text, place]) => {
    if (!yard) return el('li', text);
    const b = button([el('span', text), icon('view', 20)], () => look(place, b));
    return el('li', keepDown(b, () => spot === b && yard.name === place));
  };
  const rows = [['Length', m.length], ['Width', m.width], ['Height', m.height], ['Between the axles', m.wheelbase]];
  const list = (links) => links.flatMap(([text, url], i) => [i ? ', ' : '', link('a', text, url)]);
  $('facts').replaceChildren(
    el('section.name', el('h2', full(now)), el('p', c.kind)),
    el('section', { id: 'why', hidden: true }),
    ...(yard ? [showPieces()] : []),
    el('section', el('h3', 'Compare with the real car'),
      el('div.row', ...(c.like ? [link('a.link', ...c.like)] : []), ...c.photos.map(([text, file]) => link('a.link', text, photoLink(file))), link('a.link', 'More photos', allPhotos(c))),
      el('p.soft', `${c.like ? 'The first link is an article with many photos. The others' : 'The photos'} open on Wikimedia Commons, in a new tab.`)),
    el('section', el('h3', 'Look here first'), el('p.soft', MADE[how] + (yard ? ' Tap a line to see the place.' : '')), el('ul.spots', ...guesses(now).map(line))),
    el('section', el('h3', 'Not a mistake'), el('ul.points', ...[...ALWAYS.meant, ...c.meant].map((text) => el('li', text)))),
    el('section', el('h3', 'Size'),
      el('table', el('thead', el('tr', el('th', { scope: 'col' }, 'Without mirrors'), el('th', { scope: 'col' }, 'Model'), el('th', { scope: 'col' }, 'Real car'))),
        el('tbody', ...rows.map(([text, v], i) => el('tr', el('th', { scope: 'row' }, text), el('td', { id: `size-${i}` }, mm(v)), el('td', mm(c.size[i])))))),
      el('p.soft', `Tyres: ${c.tyres}.`)),
    ...(c.real ? [el('section', { id: 'real' }, el('h3', 'About the real car'),
      el('table', el('tbody', ...c.real.map(([what, says, ...pages]) => el('tr', el('th', { scope: 'row' }, what), el('td', says, el('p.soft', ...list(pages))))))),
      el('p.soft', `Found on the web on ${c.found}. None of it is from Proton itself, and the lists differ a little.`))] : []),
    el('div', { id: 'parts' }),
    el('section', el('h3', 'Where it comes from'),
      el('p.soft', 'Sizes: ', ...list(c.from), '.'),
      numbers.length ? el('p.soft', 'Shape: measured on ', ...list(numbers.map((n) => [`Getoutlines ${n}`, drawingLink(n)])), ', licence ', link('a', 'CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0/'), '.') : el('p.soft', `Shape: measured on photos on Wikimedia Commons${c.like ? ' and in the article above' : ''}. They were only looked at.`),
      el('p.soft', 'The model is made in code for Klang Valley 3D. Drawn with three.js, MIT licence. Font: Signika, SIL Open Font License 1.1.')),
  );
  $('facts').scrollTop = 0;
}

// The real size of the model, its colours, and a button for everything that moves. All that needs the finished shape.
function showParts(shape) {
  sizeOf(shape).forEach((v, i) => { $(`size-${i}`).textContent = mm(v); });
  const { motion, car } = yard, { joints } = car, colors = paints(now), w = motion.want, s = motion.state;
  const sides = SIDES.slice(0, joints.doors.length * 2), panes = SIDES.slice(0, joints.glass.length * 2); // a car with three doors has none at the back
  const flip = (text, o, k) => flag(text, () => o[k] > 0.5, (on) => { o[k] = on ? 1 : 0; });
  const all = (text, list, n) => flag(text, () => { for (let i = 0; i < n; i++) if (list[i] < 0.5) return false; return true; }, (on) => list.fill(on ? 1 : 0, 0, n));
  const name = el('p.soft', colors.find(([, hex]) => hex === car.hex)?.[0]);
  const paint = ([title, hex]) => {
    const b = button('', () => { yard.paint(hex); name.textContent = title; }, { className: 'paint', title, style: `background: #${hex.toString(16).padStart(6, '0')}` });
    b.setAttribute('aria-label', title);
    return keepDown(b, () => car.hex === hex);
  };
  $('parts').replaceChildren(
    el('section', el('h3', 'Colours'), el('div.row', ...colors.map(paint)), name),
    ...(joints.levers ? [showGears()] : []),
    el('section', el('h3', 'Open and move'), el('div.row', flag('Show everything', () => yard.touring, yard.tour), flag('Drive a round', () => yard.driving && !yard.touring, yard.round), flag('Night', () => yard.dark, yard.night)),
    el('div.row', all('Doors', w.doors, sides.length), all('Windows', w.windows, panes.length), flip(joints.small ? 'Front lid' : 'Bonnet', w, 'bonnet'), flip(joints.hatch || joints.bed ? 'Tailgate' : 'Boot', w, 'lid'), flip('Petrol flap', w, 'flap'), flip('Fold mirrors', w, 'mirrors')),
    el('div.row', flip('Head lights', s, 'lights'), flag('Wipers', () => motion.wiping, (on) => { motion.wiping = on; }), flag('Left indicator', () => motion.signal === -1, (on) => { motion.signal = on ? -1 : 0; }), flag('Right indicator', () => motion.signal === 1, (on) => { motion.signal = on ? 1 : 0; }), flip('Driver', motion.pose, 'driver')),
    ...(joints.hooks ? [el('div.row', ...[['See the door hook', 'hook'], ['Rear door hook', 'rearhook'], ['Door lock', 'lock']].map(near))] : []),
    el('details', el('summary', 'Doors and windows one by one'), el('div.row', ...sides.map((side, i) => flip(`${side} door`, w.doors, i)), ...panes.map((side, i) => flip(`${side} window`, w.windows, i)))),
    el('p.soft.keyboard', 'Keys: W A S D drive the car. After a click on it, the arrow keys turn it.')),
  );
}

// A button that goes to look at something from near
const near = ([text, place]) => { const b = button(text, () => look(place, b)); return keepDown(b, () => yard.name === place && spot === b); };

// The engine, the gears and the hand brake of a car whose levers move, and from where one sees them. A gear stays down while it is in: on the way to the fifth one sees each of them.
const GEARS = [['R', -1, 'Reverse'], ['N', 0, 'Neutral'], ...[1, 2, 3, 4, 5].map((n) => [String(n), n, `Gear ${n}`])];
function showGears() {
  const { motion } = yard;
  const gear = ([text, n, title]) => { const b = button(text, () => yard.gear(n), { title }); b.setAttribute('aria-label', title); return keepDown(b, () => motion.engine && motion.hands.now === n); };
  return el('section', { id: 'gears' }, el('h3', 'Engine and gears'),
    el('div.row', flag('Engine', () => motion.engine, yard.start), flag('Hand brake', () => motion.pose.hand > 0.5, yard.hold), flag('Top speed', () => motion.flat && motion.wish > 0, yard.fast)),
    el('div.gears', ...GEARS.map(gear)),
    el('p.soft', 'Tap a gear. The car stays where it is: its front wheels turn on rollers, as at an inspection. Each gear shows an easy speed for it. “Top speed” goes through all gears to 166 km/h. With the key W the car drives off and gets as fast.'),
    el('div.row', ...[['See the instruments', 'dials'], ['Gear stick', 'stick'], ['Pedals', 'pedals']].map(near)));
}
// What the gear stick and the needles say, in words: on a small screen nobody can read them in the picture.
function showSpeed() {
  const { motion, car } = yard, box = $('speed'), on = !!car?.joints.levers && motion.engine;
  if (box.hidden === on) box.hidden = !on;
  if (!on) return;
  const { pose: p, hands: { now: n } } = motion, text = `${GEARS.find((g) => g[1] === n)[2]}${p.hand > 0.5 ? ', hand brake on' : ''} · ${Math.round(p.kmh)} km/h · ${(Math.round(p.revs * 20) * 50).toLocaleString('en')} r/min`;
  if (box.textContent !== text) box.textContent = text;
}

// ---------- taken apart ----------

let pieces = [], numbers = true, piecesOf = null; // the numbers in the picture, whether one wants to see them, and the list of apart.js that they are for
function showPieces() {
  const how = (text, mode) => flag(text, () => yard.parts.mode === mode && !yard.parts.home, (on) => { $('hint').hidden = true; if (on) yard.apart(mode); else yard.together(); });
  const far = el('input', { id: 'far', type: 'range', min: 0, max: 100, oninput: () => yard.far(far.value / 100) });
  piecesOf = null;
  return el('section', el('h3', 'Take it apart'),
    el('div.row', how('Whole car', 'car'), hasEngine(now) && how('Engine', 'engine')),
    el('div', { id: 'pieces', hidden: true },
      el('label', { htmlFor: 'far' }, 'How far apart'), far,
      el('div.row', flag('Numbers in the picture', () => numbers, (on) => { numbers = on; $('tags').hidden = !on; })),
      el('p.soft', 'Tap a number or a name: then the part turns yellow.'),
      el('ol', { id: 'names' })));
}
const pick = (i) => yard.pick(yard.parts.pick === i ? -1 : i);
// After every picture, because a view or the round also puts the car together.
function followPieces() {
  const { list, now: far, want, slow } = yard.parts;
  if (!$('pieces')) return;
  if (piecesOf !== list) {
    piecesOf = list;
    pressed = pressed.filter(([b]) => b.isConnected && !$('names').contains(b));
    $('pieces').hidden = !list.length;
    $('names').replaceChildren(...list.map(({ name }, i) => el('li', keepDown(button([el('b', String(i + 1)), name], () => pick(i)), () => yard.parts.pick === i))));
    $('tags').replaceChildren(...pieces = list.map((_, i) => el('span', String(i + 1))));
  }
  if (document.activeElement !== $('far') || slow) $('far').value = Math.round((slow ? far : want) * 100);
}
// The numbers go with their parts.
function placeTags() {
  if (!pieces.length || !numbers || piecesOf !== yard.parts.list) return;
  const { clientWidth: w, clientHeight: h } = $('view'), { list, pick: chosen } = yard.parts;
  for (let i = 0; i < pieces.length; i++) {
    const tag = pieces[i], { x, y, z } = yard.spotOf(i);
    if (tag.chosen !== (i === chosen)) { tag.chosen = i === chosen; tag.className = tag.chosen ? 'chosen' : ''; tag.textContent = tag.chosen ? `${i + 1} ${list[i].name}` : String(i + 1); }
    const half = tag.chosen ? tag.offsetWidth / 2 + 4 : 0, high = tag.chosen ? Math.max(18, y * h - 24) : y * h; // the name stands above the thing, all of it in the picture
    tag.at = [x * w, y * h];
    tag.style.visibility = z < 1 ? 'visible' : 'hidden';
    tag.style.transform = `translate(${Math.max(half, Math.min(w - half, x * w)).toFixed(1)}px, ${high.toFixed(1)}px) translate(-50%, -50%)`;
  }
}
// A short tap in the picture takes the number that is nearest to it.
function tapPieces(x, y) {
  if (!pieces.length || !numbers) return;
  const far = ({ at }) => Math.hypot(at[0] - x, at[1] - y), best = pieces.reduce((a, b) => (far(b) < far(a) ? b : a));
  if (far(best) < 26) pick(pieces.indexOf(best));
}

// ---------- right or wrong ----------

const drafts = {}; // what was written about a car that is not called wrong at the moment
let noteTimer = 0, noting = null; // noting: the car whose note can be written now

function seenFrom() {
  if (!yard?.car) return '';
  const { turn, up, inside } = yard.eye, { mode, list, pick: chosen } = yard.parts, angle = (v) => Math.round((v * 180) / Math.PI);
  const apart = mode ? `, ${mode} taken apart${list[chosen] ? `: ${list[chosen].name}` : ''}` : '';
  return `${yard.name || (inside ? 'inside' : 'by hand')}${apart}, turned ${((angle(turn) % 360) + 360) % 360}°, from above ${angle(up)}°`;
}
function say(verdict) {
  saveNote();
  const had = marks.get(now), again = had?.verdict === verdict; // a second tap takes it back
  if (had?.verdict === 'wrong') drafts[now] = had;
  marks.set(now, again ? null : verdict === 'wrong' ? { verdict, parts: drafts[now]?.parts ?? [], note: drafts[now]?.note ?? '', seen: seenFrom() } : { verdict });
  if (!again && verdict === 'wrong') $('facts').scrollTop = $('why').offsetTop - 12;
}
// Written a moment after the last letter, and before anything else happens to this car.
function saveNote() {
  clearTimeout(noteTimer);
  noteTimer = 0;
  const had = noting && marks.get(noting);
  if (had?.verdict === 'wrong' && $('note').value !== had.note) marks.set(noting, { ...had, note: $('note').value, seen: seenFrom() });
}
function choosePart(part) {
  saveNote();
  const had = marks.get(now), parts = had.parts.includes(part) ? had.parts.filter((p) => p !== part) : [...had.parts, part];
  marks.set(now, { ...had, parts, seen: seenFrom() });
}

const STATE = {
  here: 'Kept only in this browser.', waiting: 'Connecting.', saving: 'Saving.', saved: 'Saved. Claude can read it.',
  failed: 'Not saved online yet. It is safe in this browser.',
};
const stateOf = () => [STATE[marks.state], ...(marks.state === 'failed' ? [' ', button('Try again', () => marks.again())] : [])];
const signOf = (mark, size) => { const svg = icon(mark.verdict === 'right' ? 'check' : 'close', size); if (mark.verdict === 'wrong') svg.classList.add('no'); return svg; };

function showMarks() {
  if (!marks || !now) return;
  const mine = marks.get(now), done = IDS.filter((id) => marks.get(id)).length, wrong = mine?.verdict === 'wrong', to = nextOf(now);
  $('count').textContent = done ? `${done} of ${IDS.length} checked` : 'See the list';
  for (const id of IDS) {
    const chip = $(`car-${id}`), mark = marks.get(id), verdict = mark?.verdict ?? '';
    if (chip.verdict !== verdict) {
      chip.verdict = verdict;
      chip.replaceChildren(CARS[id].name, ...(mark ? [signOf(mark, 18)] : []));
      chip.setAttribute('aria-label', full(id) + (mark ? `, ${verdict}` : ''));
    }
    chip.setAttribute('aria-pressed', String(id === now));
  }
  showNote(wrong ? mine : null);
  $('right').setAttribute('aria-pressed', String(mine?.verdict === 'right'));
  $('wrong').setAttribute('aria-pressed', String(wrong));
  $('next').disabled = !to && !mine;
  $('next').classList.toggle('go', !!mine); // loud only when this car is done
  $('next').replaceChildren(to ? (mine ? CARS[to].name : 'Skip') : 'See my list', ...(to ? [icon('next', 18)] : []));
  $('next').setAttribute('aria-label', to ? `${mine ? 'Next car' : 'Skip to the next car'}: ${full(to)}` : 'See my list');
  $('state').hidden = !(marks.state === 'failed' || (marks.state === 'here' && done));
  $('state').replaceChildren(...stateOf());
  if ($('list').open) showList();
}
// Only a car that is wrong has a note. A field in which somebody writes is left alone.
function showNote(mark) {
  const box = $('why');
  box.hidden = !mark;
  if (!mark) { noting = null; box.replaceChildren(); return; }
  if (noting !== now) {
    noting = now;
    box.replaceChildren(el('h3', 'What is wrong?'), el('div.row', ...PARTS.map((part) => button(part, () => choosePart(part)))),
      el('label', { htmlFor: 'note' }, 'Your note'),
      el('textarea', { id: 'note', maxLength: 4000, placeholder: 'For example: the tail lamps are too small', oninput: () => { clearTimeout(noteTimer); noteTimer = setTimeout(saveNote, 700); }, onblur: saveNote }),
      el('p.soft', { id: 'note-state' }));
    $('note').value = mark.note;
  } else if (document.activeElement !== $('note') && !noteTimer && $('note').value !== mark.note) $('note').value = mark.note;
  for (const b of box.querySelectorAll('.row button')) b.setAttribute('aria-pressed', String(mark.parts.includes(b.textContent)));
  $('note-state').replaceChildren(...stateOf());
}

// ---------- the list ----------

function showList() {
  const done = IDS.filter((id) => marks.get(id)).length, { state } = marks;
  $('list-title').textContent = done ? `${done} of ${IDS.length} checked` : 'All cars';
  $('list-what').replaceChildren(...(!done ? ['Look at a car, then tap Right or Wrong.']
    : state === 'here' ? ['Your marks are only in this browser. Copy the list and paste it into the chat.']
      : state === 'failed' ? stateOf()
        : done < IDS.length ? ['Your marks are saved. You can go on later, also on another device.']
          : ['All cars are checked. Write “done” in the chat, then Claude reads this list.']));
  $('list-cars').replaceChildren(...IDS.map((id) => {
    const mark = marks.get(id), text = mark ? [mark.verdict === 'right' ? 'Right' : 'Wrong', mark.parts.join(', '), mark.note].filter(Boolean).join('. ') : 'Not checked';
    return el('li', button([mark ? signOf(mark, 20) : el('span'), el('span', full(id), el('small', text))], () => { $('list').close(); take(id); }));
  }));
  $('copy').hidden = !done;
}
function openList() {
  saveNote();
  $('copied').replaceChildren();
  showList();
  $('list').showModal();
}
async function copy() {
  const text = asText(IDS.map((id) => [id, full(id)]), marks.get);
  try {
    await navigator.clipboard.writeText(text);
    $('copied').replaceChildren('Copied.');
  } catch {
    // The page may not reach the clipboard: then the text can be marked and copied by hand
    const field = el('textarea', { readOnly: true, value: text });
    field.setAttribute('aria-label', 'My list');
    $('copied').replaceChildren('Mark this text and copy it:', field);
    field.focus();
    field.select();
  }
}

// ---------- the start ----------

function build() {
  for (const maker of ['Proton', 'Perodua']) $('cars').append(el('span', maker), ...IDS.filter((id) => CARS[id].maker === maker).map((id) => button(CARS[id].name, () => take(id), { id: `car-${id}` })));
  $('views').append(...VIEWS.map(([text, place]) => keepDown(button(text, () => look(place)), () => yard.name === place || (place === 'inside' && yard.eye.inside))));
  $('bar').append(
    el('div.keys', button([icon('check', 20), 'Right'], () => say('right'), { id: 'right' }), button([icon('close', 20), 'Wrong'], () => say('wrong'), { id: 'wrong' }),
      button('Skip', () => { const to = nextOf(now); if (to) take(to); else openList(); }, { id: 'next' })),
    el('p.soft', { id: 'state', hidden: true }));
  $('list').append(
    el('header', el('h2', { id: 'list-title' }), button([icon('close', 22)], () => $('list').close(), { id: 'shut' })),
    el('ul', { id: 'list-cars' }),
    el('footer', el('p', { id: 'list-what' }), button('Copy my list', copy, { id: 'copy' }), el('p.soft', { id: 'copied', role: 'status' })));
  $('shut').setAttribute('aria-label', 'Close');
  $('count').addEventListener('click', openList);
  $('list').addEventListener('click', (e) => { if (e.target === $('list')) $('list').close(); }); // beside it
}

function start(before) {
  // A browser may refuse to keep anything. And on claude.ai a new version of the page starts it anew: snapshot() carries over what was there.
  let latest = before?.kept ?? null;
  const shelf = {
    getItem(k) { try { return localStorage.getItem(k) ?? latest; } catch { return latest; } },
    setItem(k, v) { latest = v; try { localStorage.setItem(k, v); } catch { /* then until the page is closed */ } },
  };
  build();
  marks = openMarks({ ids: IDS, shelf, changed: showMarks });
  window.claude?.hot?.snapshot?.(() => { saveNote(); return { car: now, kept: latest }; });
  try {
    yard = openYard($('view'), { still, calm: matchMedia('(prefers-reduced-motion: reduce)').matches, each() { showPressed(); showSpeed(); }, drawn() { followPieces(); placeTags(); } });
    $('view').append(el('div', { id: 'tags', 'aria-hidden': 'true' }), el('p', { id: 'speed', hidden: true }));
    let tap = null;
    $('view').addEventListener('pointerdown', (e) => { $('hint').hidden = true; tap = e.isPrimary ? [e.clientX, e.clientY, e.timeStamp] : null; });
    $('view').addEventListener('pointerup', (e) => {
      if (tap && Math.hypot(e.clientX - tap[0], e.clientY - tap[1]) < 7 && e.timeStamp - tap[2] < 500) { const r = $('view').getBoundingClientRect(); tapPieces(e.clientX - r.left, e.clientY - r.top); }
      tap = null;
    });
    $('hint').hidden = false;
  } catch (err) {
    console.warn('garage: no 3D', err);
    $('wait').textContent = 'This browser cannot show the car in 3D. Please try another browser or device.';
    $('views').hidden = true;
  }
  if (still) document.body.classList.add('bare');
  const named = () => location.hash.slice(1);
  addEventListener('hashchange', () => { if (named() !== now) take(named()); });
  addEventListener('pagehide', saveNote);
  document.addEventListener('visibilitychange', saveNote);
  const shown = take([named(), asked.get('car'), before?.car].find((id) => CARS[id]) ?? nextOf(IDS.at(-1)) ?? IDS[0]);
  window.garage = Object.create(yard, Object.getOwnPropertyDescriptors({ take, say, look, marks, get now() { return now; } }));
  shown.then(() => { window.ready = true; });
}
const { hot } = window.claude ?? {};
if (hot?.ready) hot.ready(start); else start(hot?.data ?? {});
