// The settings and help screens.

import './map.css';
import { startAgain } from '../core/device.js';
import { DRIVING, nextLevel, save, settings } from '../core/settings.js';
import { el, key, setText, show, tap } from './dom.js';
import { reportLink } from './notices.js';
import { controlList } from './start.js';

const MOUSE = 0.0024; // radians the view turns for each pixel of mouse movement, at speed 1
const LEVELS = [['auto', 'Automatic'], ['lowest', 'Lowest'], ['low', 'Low'], ['medium', 'Medium'], ['high', 'High']];
const TIMES = [['Morning', 7.5], ['Noon', 12.5], ['Afternoon', 16.5], ['Evening', 19], ['Night', 22]];

const two = (n) => String(n).padStart(2, '0');
const clockText = (minutes) => `${two(Math.floor(minutes / 60) % 24)}:${two(Math.floor(minutes % 60))}`;
const button = (spec, props, run, ...kids) => tap(el(spec, { type: 'button', ...props }, ...kids), run);

// ---------- settings ----------

// A row of chips of which one is pressed. Gives the node and a way to mark another one.
function choice(label, options, value, run) {
  const chips = options.map(([v, name]) => button('button.kv-chip', {}, () => {
    mark(v);
    run(v);
  }, name));
  const mark = (now) => chips.forEach((chip, i) => chip.setAttribute('aria-pressed', String(options[i][0] === now)));
  mark(value);
  return { node: el('div.kv-chips', { role: 'group', 'aria-label': label }, ...chips), mark };
}

function slider(label, { min, max, step, value, words }, run) {
  const out = el('output.kv-slider-value', words(value));
  const input = el('input.kv-slider', { type: 'range', min, max, step, value, 'aria-label': label });
  input.addEventListener('input', () => {
    setText(out, words(Number(input.value)));
    run(Number(input.value));
  });
  return { node: el('div.kv-slider-row', input, out), input, out };
}

const group = (title, ...content) => el('section.kv-set', el('h3.kv-head', title), ...content);

export function settingsScreen(ui) {
  const { game } = ui;
  const turning = (speed) => {
    game.turning = MOUSE * speed; // the city takes it over when it opens
    if (game.follow) game.follow.speed = game.turning;
  };
  turning(settings.mouse ?? 1); // the saved speed applies from the start

  // Picture quality only takes effect in a freshly loaded page. "Automatic" may have found another level for the next visit by itself.
  const before = settings.level;
  const reload = button('button.kv-btn.kv-btn--main', { hidden: true }, () => startAgain(), 'Reload now');
  const quality = choice('Picture quality', LEVELS, before, (level) => {
    save({ level });
    tellLevel();
  });
  const using = el('p.kv-credit');
  const tellLevel = () => {
    const { level } = game, next = nextLevel(), other = !!level && next !== level;
    setText(using, level ? `In use now: ${level}.${other ? ` From the next visit on: ${next}.` : ''}` : '');
    show(using, !!level);
    show(reload, other || settings.level !== before);
  };
  const check = button('button.kv-btn', {}, () => ui.check.start(), 'Check how smooth it is here');
  const calm = choice('Save battery', [[false, 'Off'], [true, 'On']], !!settings.calm, (on) => {
    save({ calm: on });
    game.pace?.limit(game.enough());
  });

  const sounds = choice('Sounds', [[true, 'On'], [false, 'Off']], settings.sound, (on) => ui.setSound(on));
  const volume = slider('Sound volume', { min: 0, max: 100, step: 5, value: Math.round((settings.volume ?? 0.8) * 100), words: (v) => `${v} %` }, (v) => {
    save({ volume: v / 100 });
    game.sound?.set?.({ volume: v / 100 });
  });
  const voice = choice('Announcements', [[true, 'On'], [false, 'Off']], settings.voice !== false, (on) => {
    save({ voice: on });
    game.sound?.set?.({ voice: on });
  });
  const mouse = slider('Mouse speed', { min: 0.3, max: 2.5, step: 0.1, value: settings.mouse ?? 1, words: (v) => `${Math.round(v * 100)} %` }, (v) => {
    save({ mouse: v });
    turning(v);
  });
  const time = slider('Time of day', { min: 0, max: 1435, step: 5, value: Math.floor(game.time ?? 0), words: clockText }, (v) => (game.time = v));
  const times = el('div.kv-chips', ...TIMES.map(([name, hour]) => button('button.kv-chip', {}, () => (game.time = hour * 60), name)));

  const sheet = ui.sheet('Settings',
    group('Time of day', time.node, times),
    group('Picture quality', quality.node, el('p.kv-credit', 'Changing this reloads the page. Automatic also adjusts itself on the way, so that it stays smooth.'), using, reload, check,
      el('div.kv-set-line', el('span', 'Save battery (30 pictures a second)'), calm.node)),
    group('Sound', el('div.kv-set-line', el('span', 'Sounds'), sounds.node), el('div.kv-set-line', el('span', 'Volume'), volume.node),
      el('div.kv-set-line', el('span', 'Announcements'), voice.node)),
    group('Mouse speed', mouse.node));
  sheet.classList.add('kv-side-screen');

  let shownTime = -1;
  const update = () => {
    const minute = Math.floor(game.time ?? 0);
    if (minute !== shownTime) {
      shownTime = minute;
      time.input.value = minute;
      setText(time.out, clockText(minute));
    }
    sounds.mark(settings.sound);
  };

  return {
    node: sheet,
    update,
    open() {
      shownTime = -1;
      update();
      quality.mark(settings.level);
      tellLevel();
    },
  };
}

// ---------- help ----------

const KEYS = [
  ['Walking', [[['W', 'A', 'S', 'D'], 'walk'], [['Mouse'], 'look around'], [['Wheel'], 'camera nearer or further'], [['Shift'], 'run'], [['Space'], 'jump'], [['V'], 'eyes or behind']]],
  ['Trains', [[['E'], 'get on, get off, sit down'], [['N'], 'skip the wait, the walk or the ride'], [['V'], 'change the view']]],
  DRIVING && ['Car', [[['F'], 'get in or out'], [['W', 'S'], 'drive, brake, reverse'], [['A', 'D'], 'steer'], [['Space'], 'hand brake'], [['Q'], 'horn'], [['V'], 'change the view']]],
  ['Map and screens', [[['M'], 'map, route planner, traffic'], [['+', '-'], 'zoom the map'], [['G'], 'back to the guide'], [['H'], 'this help'], [['Esc'], 'close']]],
].filter(Boolean);
const FINGERS = [
  ['Walking', null],
  ['Trains', [[['Big button'], 'get on, get off, sit down'], [['Small buttons'], 'above it: skip the wait, the walk or the ride'], [['View'], 'change the view']]],
  DRIVING && ['Car', [[['Car'], 'get in or out'], [['Left thumb'], 'drive and steer'], [['Brake'], 'stop']]],
  ['Map', [[['Drag'], 'move the map'], [['Pinch'], 'zoom'], [['Tap'], 'choose where to go'], [['Traffic'], 'roads with jams and accidents']]],
  ['Guide', [[['Guide'], 'back to the first page: trips, places, sound']]],
].filter(Boolean);
const STEPS = {
  keys: [
    'Open the map (M), choose where you want to go and press Guide me. It leads you all the way.',
    'Walk into a station by one of its exits and go to the platform. A list shows the next trains.',
    'When the doors are open, press E to get on. N skips the wait.',
    'Watch the line of stations. Press E to get off when the doors open at yours.',
  ],
  touch: [
    'Tap Map, choose where you want to go and tap Guide me. It leads you all the way.',
    'Walk into a station by one of its exits and go to the platform. A list shows the next trains.',
    'When the doors are open, tap the big button to get on.',
    'Watch the line of stations. Tap the big button to get off when the doors open at yours.',
  ],
};

const caps = (list) => el('ul.kv-keys', ...list.map(([keys, what]) => el('li', el('span.kv-caps', ...keys.map(key)), el('span', what))));
const link = (href, text) => el('a', { href, target: '_blank', rel: 'noopener' }, text);

// The texts of all licences, loaded when somebody wants to read them.
function licences() {
  const text = el('pre.kv-licences', 'Loading'), box = el('details', el('summary', 'All licences'), text);
  box.addEventListener('toggle', () => {
    if (!box.open || text.done) return;
    text.done = true;
    fetch(new URL('licences.txt', document.baseURI)).then((res) => (res.ok ? res.text() : Promise.reject(new Error(res.status))))
      .then((all) => (text.textContent = all))
      .catch(() => {
        text.done = false;
        text.textContent = 'The texts could not be loaded. Close this and try again.';
      });
  });
  return box;
}

function helpPage(touch) {
  const groups = (touch ? FINGERS : KEYS).map(([title, list]) => el('section.kv-set', el('h3.kv-head', title), list ? caps(list) : controlList(true)));
  return [
    el('section.kv-set', el('h3.kv-head', 'How to take a train'), el('ol.kv-howto', ...STEPS[touch ? 'touch' : 'keys'].map((text) => el('li', text)))),
    el('div.kv-help-groups', ...groups),
    el('section.kv-set.kv-credits', el('h3.kv-head', 'Credits'),
      el('p', 'Map data © OpenStreetMap contributors, ODbL. ', link('https://www.openstreetmap.org/copyright', 'openstreetmap.org/copyright')),
      el('p', 'Heights: Terrain Tiles on AWS (SRTM and others), buildings: Open Buildings by Google Research, ODbL. 3D drawing: three.js. Font: Signika.'),
      el('p', 'This is not an app of Rapid KL. Fares and times can change, so check ', link('https://myrapid.com.my', 'myrapid.com.my'), ' before you travel. ', reportLink(), '.'),
      licences()),
  ];
}

export function helpScreen(ui) {
  const page = el('div.kv-help', { tabindex: 0 });
  const sheet = ui.sheet('Help', page);
  sheet.classList.add('kv-help-screen');
  return {
    node: sheet,
    open() {
      page.replaceChildren(...helpPage(!!ui.touch));
    },
  };
}
