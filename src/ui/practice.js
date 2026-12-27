// Things to try out in the lesson: a ticket machine, a travel card, ticket gates, platform signs, a
// ride where you must get off at the right stop, and signs to follow. They are ordinary page
// elements, so they work on every device, also without the 3D city.

import { doorName } from '../../shared/doors.js';
import { LEAST, inside, passOf, ringgit, systemOf } from '../transit/lesson.js';
import { badge, el, show, tap, textOn } from './dom.js';
import { icon } from './icons.js';

const TRAVEL = 1300, STAND = 2300; // milliseconds between two stations and at a station
const SHOWN = 5; // stations of the ride that are played
// Notes and coins in their real colours: value, words, kind, colour, edge and writing.
const MONEY = [
  [10, 'RM10', 'note', '#d9695f', '#7d231c'], [5, 'RM5', 'note', '#6fae7f', '#1d4a2b'], [1, 'RM1', 'note', '#77a3d4', '#173a63'],
  [0.5, '50', 'coin', '#dcc06a', '#5b4712'], [0.2, '20', 'coin', '#dcc06a', '#5b4712'], [0.1, '10', 'coin', '#c9ced2', '#3e474d'],
];

const button = (spec, props, run, ...kids) => tap(el(spec, { type: 'button', ...props }, ...kids), run);
const list = (names) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} or ${names.at(-1)}`);

// The number of a line in its colour, as on the real signs.
export const number = (line) => el('span.kv-no', { style: `background:${line.color};color:${textOn(line.color)}`, title: line.name }, String(line.no));

// A step of the lesson as something to do. about: { network, finder, pay, say(text, good), done(text),
// play(sound) }. Gives { node, stop? } or null when there is nothing to do.
export function practice(step, about) {
  if (step.kind === 'ticket') {
    if (step.system === 'klia') return kliaPay(step, about);
    return about.pay === 'card' ? travelCard(step, about) : machine(step, about);
  }
  if (step.kind === 'in' || step.kind === 'out') return gates(step, about);
  if (step.kind === 'platform') return platforms(step, about);
  if (step.kind === 'ride') return ride(step, about);
  if (step.kind === 'change') return changeSigns(step, about);
  return step.exits === undefined ? stationSign(step, about) : exitSigns(step, about);
}

// ---------- paying ----------

function machine(step, { network, say, done, play }) {
  const from = network.stations[step.from], to = network.stations[step.to];
  const sold = network.lines.filter((l) => systemOf(l) === step.system);
  // Two stations can have one name. Behind the same gates one is as good as the other. Else there is only one right one (to), and its name
  // is not enough to tell which: then they hear its line, too.
  const named = (l) => l.stops[0].find((q) => q.station.name === to.name)?.station, right = (st) => st.name === to.name && inside(st, to);
  const serves = (l) => l.stops[0].some((q) => right(q.station)), other = sold.some((l) => named(l) && !serves(l));
  const those = list(sold.filter(serves).map((l) => l.name));
  const thing = step.system === 'shah' ? 'ticket' : 'token';
  const cost = step.cost.cash;
  const title = el('div.kv-tm-title');
  const body = el('div.kv-tm-body');
  const node = el('div.kv-pr.kv-tm', el('div.kv-tm-head', el('b', 'Ticket machine'), el('span', from.name)), title, body);
  const page = (text, back, list, ...kids) => {
    title.replaceChildren(...[back && button('button.kv-tm-back', { 'aria-label': 'Go back' }, back, icon('back', 20)), el('span', text)].filter(Boolean));
    body.replaceChildren(...kids);
    body.classList.toggle('kv-tm-list', list);
    body.scrollTop = 0;
  };

  function lines() {
    page('Choose the line', null, true, el('div.kv-tm-lines', ...sold.map((l) => button('button.kv-tm-line', {}, () => {
      play('tap');
      stations(l);
    }, number(l), el('span', l.name)))));
    say(other ? `You want to go to ${to.name}, the one on the ${those}. Which line do you take?` : `You want to go to ${to.name}. Which line is it on?`);
  }

  function stations(line) {
    const back = sold.length > 1 && lines;
    const code = (q) => q.station.codes[line.id];
    const order = [...line.stops[0]].sort((a, b) => parseInt(code(a).slice(2), 10) - parseInt(code(b).slice(2), 10));
    page(`${line.name}: choose your stop`, back, true, el('div.kv-tm-stops', ...order.map((q) => button('button.kv-tm-stop', {}, () => {
      play('tap');
      if (right(q.station)) pay(line);
      else if (q.station.name === to.name) say(`This ${to.name} has gates of its own. Go back and take the ${those}.`);
      else if (q.station.name === from.name && inside(q.station, from)) say(`You are at ${from.name} now. Choose where you want to get off.`);
      else say(`That is ${q.station.name}. Look for ${to.name}.`);
    }, el('span.kv-tm-code', { style: `background:${line.color};color:${textOn(line.color)}` }, code(q)), el('span', q.station.name)))));
    if (serves(line)) say(`Now find ${to.name}.`);
    else say(`${named(line) ? `This line stops at another ${to.name}, with gates of its own` : `${to.name} is not on this line`}. Go back and take the ${those}.`);
  }

  function pay(line) {
    let paid = 0;
    const sum = el('b', ringgit(0));
    const put = (value) => {
      play('tap');
      paid = Math.round((paid + value) * 100) / 100;
      sum.textContent = ringgit(paid);
      if (paid >= cost) take(paid - cost);
      else say(`Still ${ringgit(cost - paid)} to pay.`);
    };
    const money = MONEY.map(([value, text, kind, color, edge]) => button(`button.kv-money.kv-money--${kind}`, { style: `background:${color};border-color:${edge};color:${edge}`, 'aria-label': value < 1 ? `Put in ${text} sen` : `Put in ${text}` }, () => put(value), text));
    page(`${from.name} to ${to.name}`, () => stations(line), false,
      el('div.kv-tm-due', el('span', '1 adult'), el('b', ringgit(cost))),
      el('div.kv-tm-due', el('span', 'Paid'), sum),
      el('div.kv-tm-money', ...money),
      button('button.kv-btn.kv-tm-card', {}, () => {
        play('gate');
        take(0);
      }, 'Pay by bank card'));
    say(`The machine shows the fare, ${ringgit(cost)}. Put in the money.`);
  }

  function take(change) {
    const back = change > 0.001;
    page('Thank you', null, false, el('div.kv-tm-tray',
      button(`button.kv-pass.kv-pass--${thing}`, { 'aria-label': `Take the ${thing}` }, () => {
        play('gate');
        done(step.system === 'shah' ? 'Keep the ticket. You scan it to get in and out.' : 'Keep the token until the end of the trip.');
        body.querySelector('.kv-tm-tray').classList.add('kv-taken');
      }, el('span', thing === 'token' ? 'Token' : 'QR')),
      back && el('span.kv-tm-change', `Change ${ringgit(change)}`)));
    say(`Take the ${thing}${back ? ' and your change' : ''}.`);
  }

  if (sold.length > 1) lines();
  else stations(sold[0]);
  return { node };
}

function travelCard(step, { say, done, play }) {
  let left = 3.4;
  const need = Math.max(LEAST, step.cost?.card ?? 0);
  const balance = el('b', ringgit(left));
  const reload = [10, 20].map((n) => button('button.kv-btn', {}, () => {
    play('gate');
    left = Math.round((left + n) * 100) / 100;
    balance.textContent = ringgit(left);
    if (left >= need) done(`${ringgit(left)} on the card is enough.`);
  }, `Reload RM${n}`));
  say(`Only ${ringgit(left)} is on this card. The gate wants at least ${ringgit(need)}.`);
  return {
    node: el('div.kv-pr.kv-cardbox',
      el('div.kv-pass.kv-pass--card', el('span', 'Touch \'n Go card'), balance),
      el('div.kv-pr-row', ...reload)),
  };
}

function kliaPay(step, { say, done, play }) {
  const right = (text) => () => {
    play('gate');
    done(text);
  };
  const choice = (name, note, run) => button('button.kv-pr-choice', {}, run, el('b', name), el('span', note));
  say('What can you use at the gates of KLIA Transit?');
  return {
    node: el('div.kv-pr.kv-pr-choices',
      choice('Rapid KL token', 'From the LRT or MRT machine', () => {
        play('tap');
        say('No. The token only works at Rapid KL gates.');
      }),
      choice('Contactless bank card', 'Or a Touch \'n Go card with enough money', right('Right. Tap it at the gate, and tap the same card to get out.')),
      choice('Ticket from the KLIA machine', 'It stands beside the KLIA Transit gates', right('Right. Scan the ticket at the gate and keep it for the way out.'))),
  };
}

// ---------- the gates ----------

function gates(step, { pay, say, done, play }) {
  const node = el('div.kv-pr.kv-gates');
  const thing = passOf(step.system, pay);
  const slot = step.system === 'rapid';
  const open = 1 + (step.leg % 2); // which of the three gates has the green tick
  const lanes = [0, 1, 2].map((i) => {
    const good = i === open;
    const gate = button(`button.kv-gate${good ? '.kv-gate--good' : ''}`, { 'aria-label': good ? 'Gate with a green tick' : 'Gate with a red cross' }, () => {
      play('tap');
      if (good) reader();
      else say('A red cross: this gate does not let you through. Take the one with the green tick.');
    }, el('span.kv-gate-light', icon(good ? 'check' : 'close', 28)), el('span.kv-gate-flaps', el('i'), el('i')));
    return gate;
  });

  function reader() {
    const wave = button('button.kv-reader', {}, () => (thing === 'token' && step.leaving ? wrong('The token goes into the slot now. The gate keeps it.') : through()), el('span.kv-reader-ring'), el('span', 'Touch here'));
    const hole = slot && button('button.kv-slot', {}, () => (thing === 'token' && step.leaving ? through() : wrong(thing === 'token' ? 'Not yet. The slot is for the way out.' : 'The slot is only for tokens. Touch the reader with your card.')), el('span.kv-slot-hole'), el('span', 'Token'));
    const pass = el(`div.kv-pass.kv-pass--${thing}.kv-pass--small`, el('span', thing === 'token' ? 'Token' : thing === 'ticket' ? 'QR' : 'Card'));
    node.classList.add('kv-gates--near');
    node.replaceChildren(...[pass, wave, hole].filter(Boolean));
    say(`This is the top of the gate. Where does your ${thing} go?`);
    wave.focus({ preventScroll: true });
  }

  function wrong(text) {
    play('tap');
    say(text);
  }

  function through() {
    play('gate');
    node.classList.remove('kv-gates--near');
    node.classList.add('kv-gates--open');
    node.replaceChildren(...lanes);
    lanes.forEach((gate) => (gate.disabled = true));
    const cost = step.leaving && thing === 'card' && step.cost ? ` ${ringgit(step.cost.card)} is taken from the card.` : '';
    done(`Beep, the gate opens.${cost} Walk through, one person at a time.`);
  }

  node.append(...lanes);
  say('Which gate can you use?');
  return { node };
}

// ---------- signs ----------

const sign = (spec, ...kids) => el(`div.kv-sign${spec}`, ...kids);

function platforms(step, { network, say, done, play }) {
  const line = network.lines[step.line];
  const ends = (d) => (step.any ? [...new Set(step.any.map((c) => network.lines[c.line].ends[d]))].join(' or ') : line.ends[d]);
  const face = (d, arrow) => button('button.kv-sign.kv-sign--pick', {}, () => {
    play('tap');
    if (d !== step.d) return say(`That train goes the other way, to ${ends(d)}. You want the one to ${ends(step.d)}.`);
    node.querySelectorAll('.kv-sign').forEach((s) => s.classList.toggle('kv-off-sign', s !== signs[d]));
    return done(`Right. Stand behind the yellow line. A train comes every ${step.every} minutes at busy times.`);
  }, el('span.kv-sign-top', ...(step.any ?? [step]).map((c) => number(network.lines[c.line])), icon(arrow, 26)), el('span.kv-sign-small', 'Ke / To'), el('span.kv-sign-big', ends(d)));
  const signs = [face(0, 'left'), face(1, 'right')];
  const node = el('div.kv-pr.kv-signs', ...signs, el('div.kv-edge'));
  const at = line.stops[step.d].findIndex((q) => q.station.id === step.station);
  const next = line.stops[step.d][at + 1]?.station.name;
  say(`Which platform is yours? ${next ? `Your next stop is ${next}.` : ''}`);
  return { node };
}

function changeSigns(step, { network, say, done, play }) {
  const line = network.lines[step.line];
  if (step.same) {
    done('Stay where you are. The next train comes to the same platform.');
    return { node: el('div.kv-pr.kv-signs', sign('', el('span.kv-sign-top', number(line)), el('span.kv-sign-big', line.name))) };
  }
  const out = button('button.kv-sign.kv-sign--exit', {}, () => {
    play('tap');
    say(`Keluar means exit. Outside you would have to pay again. Follow number ${line.no}.`);
  }, el('span.kv-sign-top', icon('up', 26)), el('span.kv-sign-small', 'Exit'), el('span.kv-sign-big', 'Keluar'));
  const go = button('button.kv-sign.kv-sign--pick', {}, () => {
    play('tap');
    out.classList.add('kv-off-sign');
    done(`Right. Follow number ${line.no} until you are on the platform.`);
  }, el('span.kv-sign-top', number(line), icon('right', 26)), el('span.kv-sign-small', 'Laluan / Line'), el('span.kv-sign-big', line.name));
  say('You got off the train. Which sign do you follow?');
  return { node: el('div.kv-pr.kv-signs', out, go) };
}

// What to look for in the street.
function stationSign(step, { network }) {
  const st = network.stations[step.station];
  if (!st) return null;
  const lines = [...new Set(st.stops.map((q) => q.l))].map((l) => network.lines[l]);
  return {
    node: el('div.kv-pr.kv-signs', sign('.kv-sign--station',
      el('span.kv-sign-top', ...lines.map(number)),
      el('span.kv-sign-small', 'Stesen / Station'),
      el('span.kv-sign-big', st.name),
      el('span.kv-badges', ...lines.map((l) => {
        const tag = badge(l);
        tag.textContent = st.codes[l.id];
        return tag;
      })))),
  };
}

function exitSigns(step, { finder, network, say, done, play }) {
  const st = network.stations[step.exits];
  const exits = finder.exitsOf(st.id);
  if (!exits.length) return null;
  // Where the way leads over a bridge or through a tunnel, those stand on the sign too.
  const { exit: right = exits.length + step.door } = step;
  if (step.door !== undefined) exits.push(...finder.planner.doors[st.id].map((door) => ({ door, name: '' })));
  const quiz = (step.exit !== undefined || step.door !== undefined) && exits.length > 1;
  // Two exits near the same place are told apart by the side they are on.
  const words = (e) => (e.door ? doorName(e.door) : e.near ? `near ${e.near}${exits.some((o) => o !== e && o.near === e.near) ? `, ${e.side} side` : ''}` : `${e.side} side`);
  const rows = exits.map((e, i) => {
    const row = [el('span.kv-exit', e.door ? icon('right', 18) : e.name), el('span', words(e))];
    if (!quiz) return el('li', ...row);
    return el('li', button('button.kv-exit-row', {}, () => {
      play('tap');
      const good = exits[right];
      if (i !== right && good.door) return say(e.door ? `That is ${words(e)}. Look for ${words(good)}.` : `Exit ${e.name} leads to the street. Take ${words(good)}.`);
      if (i !== right) return say(`Exit ${e.name} is further away. Take exit ${good.name}.`);
      rows[i].classList.add('kv-found');
      return done(e.door ? `Right, ${words(e)} is in the ticket hall.` : `Right, exit ${e.name} is the closest one.`);
    }, ...row));
  });
  const order = exits.map((_, i) => i).sort((a, b) => !!exits[a].door - !!exits[b].door || exits[a].name.localeCompare(exits[b].name, 'en', { numeric: true }));
  if (quiz) say('Which exit is the best one for you?');
  return { node: el('div.kv-pr.kv-exitsign', el('div.kv-exitsign-head', icon('out', 26), el('b', 'Keluar'), el('span', 'Exit')), el('ul', ...order.map((i) => rows[i]))) };
}

// ---------- the ride ----------

function ride(step, { network, say, done, play }) {
  const { stations, lines } = network;
  const line = lines[step.line];
  const ids = step.stations;
  const from = Math.max(0, ids.length - SHOWN);
  const goal = ids.length - 1;
  const name = (i) => stations[ids[i]].name;
  // One more stop, for people who miss theirs.
  const list = line.stops.find((s) => s.findIndex((q) => q.station.id === ids[0]) < s.findIndex((q) => q.station.id === ids[goal]));
  const beyond = list?.[list.findIndex((q) => q.station.id === ids[goal]) + 1]?.station.name;
  let at = from, moving = false, on = false, timer = 0;

  const display = el('div.kv-ride-display', { role: 'status' });
  const dots = ids.slice(from).map((id, k) => el(`li${from + k === goal ? '.kv-goal' : ''}`, el('i'), el('span', stations[id].name)));
  const train = el('div.kv-ride-train');
  const track = el('ol.kv-ride-track', { style: `--line-color:${line.color}` }, ...dots);
  const go = button('button.kv-btn.kv-btn--main', {}, () => (on ? leave() : board()), 'Get on');
  const node = el('div.kv-pr.kv-ride', display, el('div.kv-ride-line', { style: `--n:${dots.length}` }, track, train), go);
  const place = (i) => node.style.setProperty('--at', String(i - from));
  const later = (ms, run) => {
    clearTimeout(timer);
    timer = setTimeout(run, ms);
  };

  function stand() {
    moving = false;
    display.textContent = `${name(at)}. Doors open.`;
    dots.forEach((d, k) => d.classList.toggle('kv-now', from + k === at));
    if (on) later(STAND, move);
  }

  function move() {
    if (at === goal) {
      on = false;
      moving = true;
      display.textContent = beyond ? `Next station: ${beyond}` : 'End of the line';
      say(beyond ? `You missed ${name(goal)}. No problem: get off at ${beyond}, go to the other platform and ride one stop back.` : 'This was the last stop.');
      go.textContent = 'Try again';
      return;
    }
    moving = true;
    display.textContent = `Next station: ${name(at + 1)}`;
    at++;
    place(at);
    later(TRAVEL, stand);
  }

  function board() {
    play('gate');
    at = from;
    on = true;
    go.textContent = 'Get off here';
    place(at);
    dots.forEach((d) => d.classList.remove('kv-now'));
    say(from ? `${from} stops later. Get off at ${name(goal)}.` : `Listen for the next station. Get off at ${name(goal)}.`);
    move();
  }

  function leave() {
    if (moving) return say('The train is still moving. Wait until it stops and the doors open.');
    if (at !== goal) return say(`This is ${name(at)}. Stay on, yours is ${name(goal)}.`);
    clearTimeout(timer);
    on = false;
    play('arrive');
    show(go, false);
    return done(`Right, this is ${name(goal)}. Step out and to the side, then follow the signs.`);
  }

  place(at);
  display.textContent = `${line.name} to ${line.ends[list === line.stops[1] ? 1 : 0]}`;
  say(`Get on, and get off again at ${name(goal)}.`);
  return { node, stop: () => clearTimeout(timer) };
}
