// Starts everything: first the screens with the lesson and the map, then the 3D city behind them.

import './core/old.js';
import './core/troubles.js';
import { cityFiles } from './cityfiles.js';
import { rest } from './core/chores.js';
import { FLAT, lastPlace, whyFlat } from './core/device.js';
import { Game } from './game.js';
import { loadData } from './load.js';
import { keepLight } from './offline/keep.js';
import { Network } from './transit/network.js';
import { waysOneByOne } from './transit/passage.js';
import { PLACES } from './ui/start.js';
import { UI } from './ui/ui.js';

const game = (window.game = new Game(document.querySelector('#view')));
const ui = (game.ui = new UI(game));

const lines = loadData('transit.bin').then(async (data) => {
  const network = new Network(data);
  for (const _ of waysOneByOne(network.stations)) await rest(); // somebody may already tap on something
  game.network = network;
  ui.finder.prepare();
});

// ?2d leaves the city out, ?3d shows it even where it would be slow, ?check tests how smooth it is.
const wish = new URLSearchParams(location.search);
const started = whyFlat({ asked: wish.has('2d'), force: wish.has('3d') }).then(async (flat) => {
  if (flat) {
    ui.intro.flat(flat);
    return lines;
  }
  const back = (ui.intro.back = lastPlace()), from = back ?? PLACES[0];
  try {
    const files = cityFiles(from), { openCity } = await import('./city.js');
    await openCity(game, { lines, files, from, back, loading: ui.loading });
  } catch (err) {
    console.error(err);
    game.still = true;
    ui.intro.flat(navigator.onLine === false ? FLAT.offline : FLAT.load);
    return lines;
  }
});
ui.start(started);
if (wish.has('check')) ui.intro.checkNow(); // nothing else may load during the check
else started.then(() => keepLight(game), () => {}); // ui says what is wrong
