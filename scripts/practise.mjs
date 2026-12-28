// Plays a practice trip in the real game, the way a person does: types From and To, reads the lesson, presses "Practise it in 3D", buys the
// token and follows the arrow with the keys, through the trains and out to the street. It prints what the guide, the lesson and the keys
// say, and takes a picture whenever there is something new to see. It does not judge: read what it prints, and look at the pictures.
//
//   node scripts/practise.mjs Bangsar "KL Sentral"
//   node scripts/practise.mjs "Taman Jaya" "Asia Jaya" --card --level=lowest --size=320x568 --seconds=200
//   node scripts/practise.mjs Bangsar "KL Sentral" --touch --size=390x780      with the buttons of a phone
//
// The pictures are in check-results/practise/, a folder for each trip. It ends with 0 when the trip is done and the page had no problem.

import fs from 'node:fs';
import path from 'node:path';
import { openGame } from './lib/hidden.mjs';

const words = process.argv.slice(2), options = Object.fromEntries(words.filter((w) => w.startsWith('--')).map((w) => w.slice(2).split('=')));
const [from, to] = words.filter((w) => !w.startsWith('--')), [w, h] = (options.size ?? '1280x760').split('x').map(Number), limit = +(options.seconds ?? 150);
if (!from || !to) {
  console.error('Say where from and where to: node scripts/practise.mjs Bangsar "KL Sentral"');
  process.exit(1);
}
const out = path.join('check-results/practise', `${from} ${to}`.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Runs in the page, at every picture. It knows what a person knows: the arrow, the words on the screen and the keys that are offered.
function player() {
  const { game } = window, { ui } = game, { coach } = ui, held = new Set(), last = {}, began = performance.now();
  const trip = (window.trip = { said: [], done: false });
  let pressed = 0, boarded = 0, waiting = 0, there = 0, next = 0, line = -1, menu, sheet, tried, want, goal;
  let spot = { x: 0, z: 0, at: 0 }, aside = 0, side = 1;

  const send = (type, code) => dispatchEvent(new KeyboardEvent(type, { code, key: code, bubbles: true }));
  const hold = (code, on) => {
    if (on === held.has(code)) return;
    on ? held.add(code) : held.delete(code);
    send(on ? 'keydown' : 'keyup', code);
  };
  const stand = () => ['KeyW', 'ShiftLeft'].forEach((code) => hold(code, false));
  const press = (code, now) => {
    pressed = now;
    send('keydown', code);
    setTimeout(() => send('keyup', code), 60);
  };
  const read = (node) => (node?.innerText ?? '').replace(/\s+/g, ' ').trim();
  const offered = (what) => (game.hints ?? []).find((q) => what.test(q.text));
  // Only what is new, and not where only a number has changed.
  const tell = (who, text, picture = false) => {
    const plain = text.replace(/\d+/g, '#');
    if (plain === last[who]) return;
    last[who] = plain;
    if (text) trip.said.push({ at: Math.round((performance.now() - began) / 1000), text: `${who.padEnd(7)} ${text}`, picture });
  };

  // "Which train?", "Change to": what the guide wants. A slow computer is asked whether it wants to stay in the city: yes.
  const choose = (now) => {
    stand();
    const rows = ui.chooser.rows.map(read), { guide } = game, { leg } = guide, train = guide.coming();
    if (menu !== ui.chooser) [menu, next] = [ui.chooser, now + 1100];
    tell('menu', rows.join(' | '), true);
    if (now < next) return;
    const right = leg?.part === 'out' ? guide.exitName(leg.to).replace('exit', 'Exit') : train ? guide.towards(train) : '', i = rows.findIndex((r) => right && r.includes(right));
    ui.chooser.done(Math.max(0, i < 0 ? rows.findIndex((r) => /^Change to|^Stay in the 3D city/.test(r)) : i));
  };

  // A picture to try out: the machine, the card, the gates, the signs. Presses what the words ask for.
  const attempt = (now) => {
    stand();
    const head = read(coach.heading), said = read(coach.said), one = (s) => coach.stage.querySelector(s), all = (s) => [...coach.stage.querySelectorAll(s)];
    tell('picture', `${head} | ${said}`, head !== sheet);
    if (head !== sheet) return void ([sheet, want, next] = [head, null, now + 900]);
    if (now < next) return;
    next = now + 260;
    if (coach.close.classList.contains('kv-btn--main')) {
      sheet = null;
      return coach.close.click();
    }
    goal = said.match(/(?:go to|find) (.+?)(?:, the one on|\.(?: Which|$))/)?.[1] ?? goal;
    want = said.match(/Go back and take the (.+?)(?:,| or |\.$)/)?.[1] ?? want;
    const slot = !/only for tokens/i.test(said) && (/slot/i.test(said) || coach.step?.leaving || /out through/i.test(head));
    const near = one('.kv-gates--near') && ((slot && one('.kv-slot')) || one('.kv-reader')), stops = all('.kv-tm-stop'), lines = all('.kv-tm-line');
    let node = near ?? one('.kv-gate--good') ?? one('.kv-tm-tray .kv-pass') ?? one('.kv-tm-card') ?? one('.kv-cardbox .kv-btn') ?? all('.kv-pr-choice')[1];
    if (!node && stops.length) node = (/Go back and take/.test(said) ? null : stops.find((b) => read(b).endsWith(goal))) ?? one('.kv-tm-back');
    if (!node && lines.length) node = lines.find((b) => want && read(b).includes(want)) ?? lines[(line = (line + 1) % lines.length)];
    (node ?? one('button.kv-sign--pick'))?.click();
  };

  // In the train: sit, skip the way to the next stop, get off where the guide says so.
  const ride = (now) => {
    stand();
    boarded ||= now;
    waiting = there = 0;
    const mine = /Get off at/.test(game.guide.text);
    if (mine && offered(/^Get off at/) && now - pressed > 900) press('KeyE', now);
    else if (!mine && offered(/^Skip to/) && now - boarded > 3500 && now - pressed > 2500) press('KeyN', now);
  };

  const walk = (now) => {
    boarded = 0;
    const { guide, player: me, travel, follow } = game, { target, leg } = guide, waits = leg?.kind === 'wait', train = offered(/^Get on/);
    const away = target ? Math.hypot(target.x - me.x, target.z - me.z) : Infinity, button = coach.button.hidden ? '' : read(coach.button);
    if (leg?.kind === 'change' && away < 0.6 && offered(/^Change to/) && now - pressed > 1500) return stand(), press('KeyE', now);
    if (waits && train && !/wrong/.test(train.text) && now - pressed > 900) return press('KeyE', now);
    if (waits && offered(/^Skip the wait/)) {
      waiting ||= now;
      if (now - waiting > 1500 && now - pressed > 2500) press('KeyN', now);
    }
    // At the machine they read for a moment before they try it. So one sees whether the arrow waits there.
    if (/^Buy/.test(guide.text) && away < 0.4) {
      there ||= now;
      tell('player', 'stands at the ticket machine', true);
    }
    const ready = /^Buy/.test(button) ? there && now - there > 2500 : /^Try the gate/.test(button);
    if (ready && coach.step !== tried && travel.at && !travel.at.on) {
      tried = coach.step;
      return stand(), press('KeyT', now);
    }
    if (!target) return stand();
    // Something stands between them and the arrow: a step to one side, next time to the other. It is said, because that is a fault of the way.
    if (!held.has('KeyW') || Math.hypot(me.x - spot.x, me.z - spot.z) > 0.3) spot = { x: me.x, z: me.z, at: now };
    else if (now - spot.at > 1200) {
      tell('player', `stands against something ${away.toFixed(1)} m before the point of the arrow, and steps aside`, true);
      [spot.at, aside, side] = [now, now + 700, -side];
    }
    if (away > 0.6) follow.yaw = Math.atan2(me.x - target.x, me.z - target.z) + (now < aside ? (side * Math.PI) / 2 : 0);
    hold('KeyW', away > (waits && travel.at?.on ? 0.9 : 0.3));
    hold('ShiftLeft', guide.metres > 5 && now > aside);
  };

  const frame = () => {
    requestAnimationFrame(frame);
    const now = performance.now(), { guide } = game;
    tell('guide', guide.text, true);
    if (!ui.current) tell('lesson', coach.node.hidden ? '' : `${read(coach.title)}: ${read(coach.text)}${coach.button.hidden ? '' : ` [${read(coach.button)}]`}`);
    tell('keys', game.busy ? '' : (game.hints ?? []).map((q) => `${q.key} = ${q.text}`).join(', '));
    if (ui.chooser) return choose(now);
    if (ui.current === 'try') return attempt(now);
    if (guide.done) trip.done = true;
    if (guide.done || !guide.route || game.busy) return stand();
    if (game.travel.ride) return ride(now);
    walk(now);
  };
  frame();
}

const start = Date.now(), page = await openGame({ level: options.level, w, h }), { run, send } = page;
let pictures = 0, done = false;
const picture = async () => {
  const { data } = await send('Page.captureScreenshot', { format: 'jpeg', quality: 75 }), name = `${String(++pictures).padStart(2, '0')}.jpg`;
  fs.writeFileSync(path.join(out, name), Buffer.from(data, 'base64'));
  return name;
};
// Presses the first of these buttons that can be seen. False: there is none.
const click = (texts) => run((texts) => {
  const seen = [...document.querySelectorAll('button')].filter((b) => b.getClientRects().length), node = texts.map((t) => seen.find((b) => b.innerText.includes(t))).find(Boolean);
  node?.click();
  return !!node;
}, texts);
const enter = async (text) => {
  await send('Input.insertText', { text });
  await wait(400);
  for (const type of ['keyDown', 'keyUp']) await send('Input.dispatchKeyEvent', { type, code: 'Enter', key: 'Enter', windowsVirtualKeyCode: 13, ...(type === 'keyDown' ? { text: '\r' } : {}) });
  await wait(400);
};

try {
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
  const [x, y] = await run(() => {
    const { left, top, height } = [...document.querySelectorAll('.kv-start-field')].find((e) => e.getClientRects().length).getBoundingClientRect();
    return [left + 80, top + height / 2];
  });
  for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
  await enter(from);
  await enter(to);
  await click(['Show me how']);
  await wait(500);
  if ('card' in options) await click(['Touch \'n Go card']);
  // Through all steps of the lesson. On a small screen it begins with a button of its own.
  let ready = false;
  for (let i = 0; i < 60 && !ready; i++) {
    ready = await click(['Practise it in 3D']);
    if (!ready) await click(['Start the lesson', 'Next']);
    await wait(80);
  }
  if (!ready) throw new Error(`The lesson from ${from} to ${to} did not come to its end. Are both names right?`);
  for (let i = 0; i < 400 && !(await run(() => !game.busy && !!game.guide.route)); i++) await wait(100);
  console.log(`The walk begins after ${Math.round((Date.now() - start) / 1000)} s${page.software ? ', drawn by the processor' : ''}.`);
  if ('touch' in options) await run(() => game.ui.useTouch());
  await run(player);
  for (const began = Date.now(); !done && Date.now() - began < limit * 1000; await wait(120)) {
    const now = await run(() => ({ said: trip.said.splice(0), done: trip.done }));
    for (const { at, text, picture: wanted } of now.said) console.log(`${String(at).padStart(4)} s  ${text}${wanted ? `  <${await picture()}>` : ''}`);
    done = now.done;
  }
} finally {
  await picture().catch(() => {});
  console.log(`\n${done ? 'Arrived' : `NOT arrived, it had ${limit} s`}. ${pictures} pictures in ${out}. ${page.problems.size ? `PROBLEMS:\n${[...page.problems].join('\n')}` : 'No errors.'}`);
  await page.close();
}
process.exit(done && !page.problems.size ? 0 : 1);
