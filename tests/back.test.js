// The button "back" of a phone, or the swipe from the edge: in the 3D city it opens the guide instead of leaving the page, and it closes what is
// open. With the real screens, on a page and in a browser that are only made up. Run: node --test tests/back.test.js

import assert from 'node:assert/strict';
import fs from 'node:fs';
import test, { mock } from 'node:test';
import { Tab, load } from './screens.js';
import { goFlat, startAgain, tryCity } from '../src/core/device.js';

mock.timers.enable({ apis: ['setTimeout'] });

// Lets everything happen that waits for a moment.
async function rest(ms = 400) {
  for (let t = 0; t < ms; t += 10) {
    await new Promise((r) => setImmediate(r)); // promises come before timers, as in a browser
    mock.timers.tick(10);
  }
}

// Somebody with a phone. walks: they are in the city already. says: what they see. tap: a finger on a button, or on whatever does this.
async function phone({ tab, walks = true, ...how } = {}) {
  const page = load(tab, how), { ui } = page;
  tab = page.tab;
  const me = {
    ...page,
    says: () => (tab.left ? 'another site' : [ui.intro.open ? 'guide' : 'city', ui.current, ui.check.running && 'checking', ui.chooser && 'list'].filter(Boolean).join(' + ')),
    tap: async (what) => {
      tab.tap();
      if (what.click) what.click();
      else what();
      await rest();
      return me.says();
    },
    back: async () => {
      tab.back();
      await rest();
      return me.says();
    },
    forward: async () => {
      tab.forward();
      await rest();
      return me.says();
    },
    // Presses until they have left the page.
    out: async () => {
      const seen = [];
      while (!tab.left && seen.length < 9) seen.push(await me.back());
      return seen;
    },
  };
  await rest();
  if (walks) await me.tap(ui.intro.go);
  return me;
}

test('in the city "back" opens the guide like the button "Guide", and nobody is moved. On the guide it leaves the page', async () => {
  const { back, game, says, tab, tap, ui } = await phone();
  assert.equal(says(), 'city');
  assert.equal(await back(), 'guide');
  assert.deepEqual([game.input.free, ui.intro.go.textContent, game.went], [false, 'Back to the 3D city', []]);
  assert.equal(await tap(ui.intro.go), 'city', 'and on again');
  assert.equal(await back(), 'guide');
  assert.equal(await back(), 'another site');
  assert.deepEqual([tab.entries.length, game.went], [2, []]);
});

test('a screen is closed first, one press for each step', async () => {
  for (const name of ['map', 'learn', 'settings', 'help', 'check', 'try', 'warning']) {
    const { out, tap, ui } = await phone();
    assert.equal(await tap(() => ui.open(name)), `city + ${name}`);
    assert.deepEqual(await out(), ['city', 'guide', 'another site'], name);
  }
  for (const how of [{ ready: true }, { ready: false }, { lite: true }]) {
    for (const name of ['map', 'learn']) {
      const { out, tap, ui } = await phone({ walks: false, ...how });
      assert.equal(await tap(() => ui.open(name)), `guide + ${name}`);
      assert.deepEqual(await out(), ['guide', 'another site'], `${name} on the guide, ${JSON.stringify(how)}`);
    }
  }
});

test('to a list it says "none", like Escape', async () => {
  for (const must of [false, true]) {
    const { back, out, tap, ui } = await phone();
    let said = null;
    assert.equal(await tap(() => void ui.choose('Which train?', [{ text: 'To Gombak' }, { text: 'To Putra Heights' }], must).then((i) => (said = i))), 'city + list');
    assert.deepEqual([await back(), said], ['city', -1]);
    assert.deepEqual(await out(), ['guide', 'another site']);
  }
});

test('two quick presses are two steps', async () => {
  const { says, tab, tap, ui } = await phone();
  await tap(ui.touch.map.node);
  tab.back();
  tab.back();
  await rest();
  assert.equal(says(), 'guide');
});

test('what a button has closed needs no press any more: not the guide, not a screen, not a list', async () => {
  const { out, tab, tap, ui } = await phone();
  for (let i = 0; i < 20; i++) {
    assert.equal(await tap(ui.touch.map.node), 'city + map');
    assert.equal(await tap(() => ui.close()), 'city');
    await tap(() => void ui.choose('Change to', [{ text: 'MRT Kajang Line' }]));
    assert.equal(await tap(ui.chooser.rows[0]), 'city');
    assert.equal(await tap(ui.touch.guide), 'guide');
    assert.equal(tab.at, 0);
    assert.equal(await tap(i % 2 ? ui.intro.go : ui.intro.shut), 'city');
  }
  await tap(ui.touch.guide);
  assert.ok(tab.entries.length <= 3, `${tab.entries.length} entries`);
  // Safari passes over an entry that was added without a finger, also later. So whatever a finger opens gets a new one.
  assert.equal(tab.made, 61);
  assert.deepEqual(await out(), ['another site']);
});

// The round button "Map" acts when the finger lands. For the browsers it is a tap only when the finger is gone, and Safari looks at that.
test('a new entry waits until the finger is gone', async () => {
  const { says, tab, ui } = await phone();
  ui.touch.map.node.click();
  await rest(200);
  assert.deepEqual([says(), tab.at], ['city + map', 1]);
  tab.tap();
  await rest(200);
  assert.equal(tab.at, 2);
});

test('from the lesson and from the map into the city: "back" leads to the guide, not to the screen before', async () => {
  for (const walks of [false, true]) {
    const learn = await phone({ walks });
    learn.ui.finder.prepare();
    await learn.tap(() => learn.ui.open('learn'));
    learn.ui.screens.get('learn').example('KL Sentral', 'KLCC');
    assert.equal(await learn.tap(() => void learn.ui.screens.get('learn').walk()), 'city');
    assert.ok(learn.game.guide.route, 'they are led');
    assert.deepEqual(await learn.out(), ['guide', 'another site'], `lesson, ${walks}`);
    const map = await phone({ walks });
    await map.tap(() => map.ui.open('map'));
    assert.equal(await map.tap(() => map.ui.screens.get('map').goThere({ station: 3 })), 'city');
    assert.deepEqual([map.game.went, await map.out()], [[{ station: 3 }], ['guide', 'another site']], `map, ${walks}`);
  }
});

test('the camera leads back to the lesson or the map where it was opened, like its cross', async () => {
  for (const from of ['learn', 'map']) {
    const { out, says, tap, ui } = await phone({ walks: false });
    ui.finder.prepare();
    await tap(() => ui.open(from));
    const camera = () => ui.open('camera', { ids: [3], name: 'KLCC', back: from });
    assert.equal(await tap(camera), 'guide + camera');
    assert.equal(await tap(() => ui.screens.get('camera').leave()), `guide + ${from}`);
    await tap(camera);
    assert.deepEqual([says(), await out()], ['guide + camera', [`guide + ${from}`, 'guide', 'another site']]);
  }
});

test('it stops a check that is running, and that leads back to where they were', async () => {
  const { back, game, out, says, tab, tap, ui } = await phone({ walks: false });
  Object.assign(game, { programs: { hurry() {} }, completeAt: 0 }); // it waits for the last details
  for (const stop of [back, () => tap(() => ui.check.stop())]) {
    assert.deepEqual([await tap(ui.intro.test), tab.at], ['city + checking', 2]);
    await stop();
    await rest(1000);
    assert.deepEqual([ui.check.running, says(), tab.at, game.went.length], [false, 'city', 1, 1]);
    await tap(ui.touch.guide);
    game.went.length = 0;
  }
  await tap(ui.intro.go);
  assert.deepEqual(await out(), ['guide', 'another site']);
});

// Chrome passes over all entries of a page that adds one without a tap since the last press. The next press would leave the page.
test('what comes up by itself right after a press is closed by the next one', async () => {
  const guide = await phone({ walks: false });
  await guide.tap(() => guide.ui.open('learn'));
  guide.ui.trips.look = () => { // news about a saved trip has come while the lesson was open
    guide.ui.trips.look = () => {};
    guide.ui.open('warning');
  };
  assert.deepEqual(await guide.out(), ['guide + warning', 'guide', 'another site']);
  const city = await phone();
  await city.tap(() => city.ui.open('try'));
  city.ui.coach.passed = () => city.ui.choose('Change to', [{ text: 'LRT Ampang Line' }]);
  assert.deepEqual(await city.out(), ['city + list', 'city', 'guide', 'another site']);
});

test('an entry of another page is left alone, such as that of the light version', async () => {
  const tab = new Tab();
  tab.entries.push('another page'); // they were there and have come back
  const { out, says, ui } = await phone({ tab, walks: false });
  ui.open('warning');
  await rest();
  assert.deepEqual([says(), tab.at, tab.state], ['guide + warning', 1, { over: ['warning'] }]);
  tab.tap();
  assert.deepEqual(await out(), ['guide', 'another site']);
});

test('Escape on the guide right after a press leads to the city, and the next press back to the guide', async () => {
  const { back, game, out, says, ui } = await phone();
  await back();
  game.input.pressed.add('back');
  ui.update(0);
  await rest();
  assert.equal(says(), 'city');
  assert.deepEqual(await out(), ['guide', 'another site']);
});

test('"forward" undoes it: into the city again, and to the map, the lesson, the settings and the help', async () => {
  for (const name of ['map', 'learn', 'settings', 'help']) {
    const { back, forward, out, tap, ui } = await phone();
    await tap(() => ui.open(name));
    assert.deepEqual([await back(), await back(), await forward(), await forward(), await forward()], ['city', 'guide', 'city', `city + ${name}`, `city + ${name}`]);
    assert.deepEqual(await out(), ['city', 'guide', 'another site']);
  }
});

test('"forward" opens nothing that cannot be opened again: no list, and no city where nobody was', async () => {
  const { back, forward, out, tab, tap, ui } = await phone();
  await tap(() => void ui.choose('Which train?', [{ text: 'To Gombak' }]));
  assert.deepEqual([await back(), await forward()], ['city', 'city']);
  assert.equal(tab.at, 1);
  await back();
  const anew = await phone({ tab, walks: false });
  assert.equal(await anew.forward(), 'guide');
  assert.deepEqual(await out(), ['another site']);
});

test('after the page was loaded anew they are on the guide, and one press leaves it', async () => {
  for (const open of [() => {}, (ui) => ui.open('settings'), (ui) => void ui.choose('The picture stopped', [{ text: 'Go on where you were' }], true)]) {
    const before = await phone();
    await before.tap(() => open(before.ui));
    const { out, says, tab, tap, ui } = await phone({ tab: before.tab, walks: false });
    assert.deepEqual([says(), tab.at], ['guide', 0]);
    assert.equal(await tap(ui.intro.go), 'city');
    assert.deepEqual(await out(), ['guide', 'another site']);
    const again = await phone({ tab: Object.assign(before.tab, { left: false }), walks: false });
    assert.deepEqual(await again.out(), ['another site']);
  }
});

test('the result of a check lies over the city, and in the light version over the guide', async () => {
  const { game, out, says, tap, ui } = await phone({ walks: false });
  Object.assign(game, { programs: { hurry() {} }, completeAt: 1 });
  ui.check.visit = async () => ({ name: 'KLCC park', rate: 60, even: 1, longest: 17, pictures: 480 });
  ui.check.report = async () => 'fine';
  await tap(ui.intro.test);
  assert.equal(says(), 'city + check');
  assert.deepEqual(await out(), ['city', 'guide', 'another site']);
  const light = await phone({ walks: false, lite: true });
  light.ui.check.map = async () => light.ui.open('map');
  light.ui.check.report = async () => 'fine';
  await light.tap(light.ui.intro.test);
  assert.equal(light.says(), 'guide + check');
  assert.deepEqual(await light.out(), ['guide', 'another site']);
});

// Chrome forgets about the loading when the page goes back an entry at the same moment. Whoever wants to go on after a lost graphics chip would
// sit before a picture that stands still.
test('no step back stops a page that is loading anew', async () => {
  for (const [run, address] of [[() => startAgain(), ''], [goFlat, '?2d'], [tryCity, '?3d']]) {
    const { says, tab, tap, ui } = await phone();
    await tap(() => void ui.choose('The picture stopped', [{ text: 'Go on where you were' }], true).then(run));
    assert.equal(tab.at, 2);
    await tap(ui.chooser.rows[0]);
    assert.deepEqual([says(), tab.at, tab.loading], ['city', 2, address]);
    const anew = await phone({ tab, walks: false });
    assert.deepEqual([anew.says(), tab.at, await anew.out()], ['guide', 0, ['another site']]);
  }
  const { back, out, tab, tap, ui } = await phone();
  await tap(() => void ui.choose('The picture stopped', [{ text: 'Go on where you were' }], true).then(() => startAgain()));
  assert.deepEqual([await back(), tab.loading], ['city', ''], 'also when they press "back" instead of the only answer');
  await tap(ui.touch.map.node);
  assert.deepEqual([await back(), tab.loading], ['city', null], 'but the next press stops it, as on every page');
  await tap(ui.touch.map.node);
  assert.deepEqual(await out(), ['city', 'guide', 'another site'], 'and then all is as before');
});

test('a page that the browser has kept goes on as before', async () => {
  const { out, says, tab, tap, ui } = await phone();
  await tap(() => void ui.choose('The 3D city is not smooth on this device', [{ text: 'Go to the lesson and the map' }]).then(goFlat));
  await tap(ui.chooser.rows[0]);
  assert.deepEqual([tab.at, tab.loading], [2, '?2d']);
  tab.kept(); // "back" from the light version
  await rest();
  assert.deepEqual([says(), tab.at], ['city', 1]);
  await tap(ui.touch.guide);
  assert.deepEqual([tab.at, await out()], [0, ['another site']]);
});

test('nor does a kept page forget that they have pressed "back" to leave it', async () => {
  const { out, says, tab, tap, ui } = await phone();
  await tap(ui.touch.guide);
  assert.deepEqual(await out(), ['another site']);
  tab.left = false; // "forward" from the other site
  tab.kept();
  await rest();
  assert.equal(says(), 'guide');
  ui.open('warning'); // news, by itself
  await rest();
  assert.deepEqual(await out(), ['guide', 'another site']);
});

test('every place that loads the page anew does it with startAgain()', () => {
  const src = new URL('../src/', import.meta.url), direct = /\blocation(\.(reload|assign|replace)\(|(\.href)? = )/g;
  const found = fs.readdirSync(src, { recursive: true }).filter((f) => f.endsWith('.js')).flatMap((f) => (fs.readFileSync(new URL(f.replaceAll('\\', '/'), src), 'utf8').match(direct) ?? []).map((what) => `${f.replaceAll('\\', '/')}: ${what}`));
  assert.deepEqual(found, ['core/device.js: location.assign(', 'core/device.js: location.reload(']);
});

test('what is opened or closed while the browser is still on its way back gets its place', async () => {
  for (const [change, seen] of [[(ui) => ui.open('settings'), 'city + settings'], [(ui) => ui.touch.guide.click(), 'guide']]) {
    const { out, says, tab, tap, ui } = await phone();
    await tap(ui.touch.map.node);
    tab.takes = 1000;
    await tap(() => ui.close());
    assert.deepEqual([says(), tab.at], ['city', 2], 'it has been sent, but it has not arrived');
    await tap(() => change(ui));
    await rest(3000);
    assert.deepEqual([says(), tab.at], [seen, ui.back.over.length]);
    const places = ['city', 'guide', 'another site'];
    assert.deepEqual(await out(), seen === 'guide' ? places.slice(2) : places);
  }
});

test('a browser that allows no new entries leaves the page as before, until it allows them again', async () => {
  const tab = new Tab();
  tab.refuses = true;
  const { out, says, tap, ui } = await phone({ tab });
  assert.equal(says(), 'city');
  assert.deepEqual(await out(), ['another site']);
  Object.assign(tab, { refuses: false, left: false });
  assert.equal(await tap(ui.touch.map.node), 'city + map');
  assert.deepEqual(await out(), ['city', 'guide', 'another site']);
});

test('a browser that does not go where it is sent holds nobody', async () => {
  const { out, says, tab, tap, ui } = await phone();
  await tap(ui.touch.map.node);
  tab.deaf = true;
  await tap(() => ui.close());
  assert.equal(tab.at, 2);
  const now = performance.now.bind(performance);
  mock.method(performance, 'now', () => now() + 6000); // some seconds later
  tab.deaf = false;
  await tap(() => ui.open('settings'));
  assert.equal(says(), 'city + settings');
  assert.deepEqual(await out(), ['city', 'guide', 'another site']);
  performance.now.mock.restore();
});

// Whatever they do, and also when they do it quickly: every thing that is open has one entry, and one press is one step.
test('a long walk through everything', async () => {
  let seed = 1;
  const any = (list) => list[(seed = (seed * 48271) % 2147483647) % list.length];
  let me = await phone(), presses = 0;
  const names = ['map', 'learn', 'settings', 'help', 'check', 'try', 'warning'];
  for (let i = 0; i < 1500; i++) {
    const { game, tab, ui } = me, before = ui.back.over;
    const what = any(['back', 'back', 'forward', 'open', 'open', 'camera', 'list', 'answer', 'close', 'guide', 'go', 'twice', 'itself', 'Escape', 'anew']);
    if (what === 'anew') me = await phone({ tab, walks: false });
    else if (what === 'open') await me.tap(() => ui.open(any(names)));
    else if (what === 'camera') await me.tap(() => ['map', 'learn'].includes(ui.current) && ui.open('camera', { ids: [3], name: 'KLCC', back: ui.current }));
    else if (what === 'list') await me.tap(() => void ui.choose('Which train?', [{ text: 'To Gombak' }], any([true, false])));
    else if (what === 'answer') await me.tap(ui.chooser?.rows[0] ?? (() => {}));
    else if (what === 'close') await me.tap(() => ui.close());
    else if (what === 'guide') await me.tap(ui.touch.guide);
    else if (what === 'go') await me.tap(() => !ui.current && !ui.chooser && ui.intro.begin());
    else if (what === 'forward') await me.forward();
    else if (what === 'twice') {
      tab.back();
      if (!tab.left) tab.back();
      await rest();
    } else if (what === 'back') {
      await me.back();
      presses++;
      assert.deepEqual([tab.left, ui.back.over], [!before.length, before.slice(0, -1)], `step ${i}: ${before}`);
    } else if (tab.tapped || tab.entries[tab.at + 1]) { // Without a tap. Where neither is true, no page can prevent that the next press leaves it.
      if (what === 'itself') ui.open('warning');
      else {
        game.input.pressed.add('back');
        if (!ui.chooser) ui.update(0);
      }
      await rest();
    }
    if (tab.left) me = await phone({ tab: any([new Tab(), Object.assign(tab, { left: false })]), walks: any([true, false]) });
    const { over } = me.ui.back;
    assert.deepEqual([me.tab.at, me.tab.state?.over ?? []], [over.length, over], `step ${i}, ${what}`);
    assert.ok(me.tab.entries.length <= 6, `${me.tab.entries.length} entries`);
  }
  assert.ok(presses > 100, `${presses} presses`);
});

test('the made-up browser does what Chrome 159 did', () => {
  // push: the page adds an entry. go: the page itself goes there. back: somebody presses the button.
  const played = (steps) => {
    const tab = new Tab(), said = [];
    tab.go = (n) => tab.move(tab.at + n);
    for (const step of steps.split(', ')) {
      const [what, n] = step.split(' ');
      if (what === 'push') tab.pushState({});
      else tab[what](+n);
      if (what === 'back') said.push(tab.left ? 'left' : tab.at);
    }
    return said;
  };
  assert.deepEqual(played('push, back'), ['left']);
  assert.deepEqual(played('push, tap, back'), [0]);
  assert.deepEqual(played('tap, push, push, back, back, back'), [1, 0, 'left']);
  assert.deepEqual(played('tap, push, go -1, push, back'), [0]);
  assert.deepEqual(played('tap, push, back, push, back'), [0, 'left']);
  assert.deepEqual(played('tap, push, back, go 1, back, go 1, back'), [0, 0, 0]);
  const tab = new Tab();
  tab.pushState({});
  tab.loading = '';
  tab.pushState({});
  assert.equal(tab.loading, '', 'a new entry lets a page load on');
  tab.move(0);
  assert.equal(tab.loading, null, 'a step back does not');
});
