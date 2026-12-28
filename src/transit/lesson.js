// Turns a route of the planner into the steps of a real trip with Rapid KL: which ticket, what it
// costs, which gate, which platform, how many stops. It only needs the network, not the 3D city.
// Where the facts come from is listed in docs/how-to-travel.md.

import { behind, doorName, mallDoors } from '../../shared/doors.js';
import { bridgeName } from '../../shared/footways.js';
import { RAPID, SHAH_ALAM } from './faretable.js';
import { passageBetween, passages, platformNo } from './passage.js';

// KLIA Transit, adult single fares in ringgit, from https://www.kliaekspres.com/products-fares/klia-transit
const KLIA = {
  codes: ['KT1', 'KT2', 'KT3', 'KT4', 'KT5', 'KT6'],
  fares: [[6.5, 14, 18.3, 55, 55], [8, 12.4, 38.4, 38.4], [4.7, 9.4, 9.4], [4.9, 4.9], [2]],
};
export const FARES_FROM = '6 June 2026';
export const LEAST = 5; // ringgit that must be on a Touch 'n Go card to pass a Rapid KL gate
const SAME_PLACE = 0.8; // in and out again at one station

// Stations where the platforms of different lines lie behind the same gates. Everywhere else you go
// out through a gate, walk, and pay again.
const JOINED = ['Masjid Jamek', 'Putra Heights', 'Maluri', 'Plaza Rakyat', 'Merdeka', 'Titiwangsa', 'Hang Tuah', 'Pasar Seni',
  'Tun Razak Exchange', 'Chan Sow Lin', 'Sungai Besi', 'Kwasa Damansara'];

// The coach for women only.
const WOMEN = {
  KG: 'The middle coach is for women only. Pink stickers mark it.',
  PY: 'The middle coach is for women only. Pink stickers mark it.',
  AG: 'Coaches 3 and 4 are for women only. Pink stickers mark them.',
  SP: 'Coaches 3 and 4 are for women only. Pink stickers mark them.',
};
const MANNERS = [
  'Leave the marked seats to older people, pregnant women and people with a disability.',
  'Take your backpack off and move to the middle of the coach.',
  'Keep the doorway free, and keep phone calls short and quiet.',
];

export const ringgit = (n) => `RM${n.toFixed(2)}`;
export const systemOf = (line) => (line.id === 'KT' ? 'klia' : line.id === 'SA' ? 'shah' : 'rapid');
const many = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const minutes = (s) => (s < 45 ? 'less than a minute' : `about ${many(Math.max(1, Math.round(s / 60)), 'minute')}`);
const metres = (m) => (m < 950 ? `${Math.max(10, Math.round(m / 10) * 10)} m` : `${(m / 1000).toFixed(1)} km`);

// ---------- fares ----------

const official = (code) => code.replace(/^SA(\d)$/, 'SA0$1');
const codeIn = (st, codes) => Object.values(st.codes).map(official).find((c) => codes.includes(c));

// The price from one gate to another: { cash: with a token, card: with Touch 'n Go }, in ringgit.
export function fare(system, a, b) {
  const table = { rapid: RAPID, shah: SHAH_ALAM, klia: KLIA }[system];
  const [i, j] = [a, b].map((st) => table.codes.indexOf(codeIn(st, table.codes))).sort((p, q) => p - q);
  if (i < 0) return null;
  if (system === 'klia') return i === j ? null : { cash: KLIA.fares[i][j - i - 1], card: KLIA.fares[i][j - i - 1] };
  if (i === j) return { cash: SAME_PLACE, card: SAME_PLACE };
  const n = table.codes.length;
  const at = i * n - (i * (i + 1)) / 2 + j - i - 1;
  const of = (row) => (row.charCodeAt(at) - 35) / 10;
  return { cash: of(table.cash), card: of(table.card) };
}

// Can you walk from one platform to the other without passing a gate?
export const inside = (a, b) => a === b || (a.hub === b.hub && JOINED.includes(a.name) && JOINED.includes(b.name));

// The route cut into parts that are paid for one by one: from the gate you go in at to the gate you
// leave by. from, to: stations. rides: numbers of the legs.
export function sections(network, route) {
  const { lines, stations } = network;
  const { legs } = route;
  const parts = [];
  let part = null;
  legs.forEach((g, i) => {
    if (g.kind !== 'ride') return;
    const system = systemOf(lines[g.line]);
    const from = stations[g.stations[0]], to = stations[g.stations.at(-1)];
    if (part && part.system === system && inside(part.to, from)) {
      part.to = to;
      part.rides.push(i);
    } else parts.push((part = { system, from, to, rides: [i] }));
  });
  if (!parts.length) return parts;
  // They may go in at another station than the one the first train stops at, behind the same gates.
  const first = legs.find((g) => g.part === 'in'), last = legs.findLast((g) => g.part === 'out');
  const enter = first && stations[first.to.station], leave = last && stations[last.from.station];
  if (enter && parts[0].system === 'rapid' && inside(enter, parts[0].from)) parts[0].from = enter;
  if (leave && parts.at(-1).system === 'rapid' && inside(parts.at(-1).to, leave)) parts.at(-1).to = leave;
  for (const p of parts) p.fare = fare(p.system, p.from, p.to);
  return parts;
}

// What the whole way costs. Null when a fare is not known.
export function price(parts) {
  if (!parts.length || parts.some((p) => !p.fare)) return null;
  const sum = (kind) => Math.round(parts.reduce((s, p) => s + p.fare[kind], 0) * 100) / 100;
  return { cash: sum('cash'), card: sum('card') };
}

// ---------- the steps ----------

// One step: { kind, title, text: [sentences], tip, leg: number of the leg of the route, seconds, ... }
// kinds: walk, ticket, in, platform, ride, change, out.
export function lesson(network, route, pay = 'token') {
  const { lines, stations } = network;
  const { legs } = route;
  const parts = sections(network, route);
  const steps = [];
  const add = (kind, leg, title, text, more = {}) => steps.push({ kind, leg, title, text: text.filter(Boolean), ...more });
  const gate = (spot) => {
    if (spot.bridge) return `${bridgeName(spot)}, it leads right into the ticket hall`;
    const name = stations[spot.station]?.exits?.[spot.exit ?? 0]?.name;
    return name ? `entrance ${name}` : 'the entrance';
  };
  const lineName = (g) => (g.any ? 'Ampang or Sri Petaling Line' : lines[g.line].name);
  const towards = (g) => [...new Set((g.any ?? [g]).map((c) => c.towards))].join(' or ');

  if (!parts.length) {
    const metresAll = route.metres;
    add('walk', 0, `Walk to ${route.end.name}`, [`It is ${metres(metresAll)}, ${minutes(route.total)} on foot. No train is quicker.`], { seconds: route.total });
    return { parts, steps, price: null };
  }

  let ride = -1; // the leg of the last ride
  parts.forEach((part, n) => {
    const before = legs.slice(ride + 1, part.rides[0]);
    const at = ride + 1;
    if (n) leaveGate(parts[n - 1], at);
    walkIn(part, before, at, n);
    ticket(part, at, n);
    goIn(part, at);
    part.rides.forEach((r, k) => {
      if (k) changeInside(part, legs.slice(ride + 1, r), ride + 1, legs[r]);
      platform(legs[r], Math.max(0, r - 1), part);
      rideTo(legs[r], r, steps.length);
      ride = r;
    });
  });
  leaveGate(parts.at(-1), ride + 1);
  walkOut();
  return { parts, steps, price: price(parts) };

  // To the station where the next train goes from.
  function walkIn(part, before, leg, n) {
    const { from } = part;
    const street = before.find((g) => g.part === 'street'), change = before.find((g) => g.kind === 'change');
    const seconds = before.reduce((s, g) => s + (g.kind === 'wait' ? 0 : g.seconds), 0);
    const no = lines[legs[part.rides[0]].line];
    const look = `Look for the sign of the ${no.name}, number ${no.no}.`, way = change && n ? outside(onFoot(legs[ride], legs[part.rides[0]])) : [];
    if (street) {
      add('walk', leg, `Walk to ${from.name} station`, [`It is ${metres(street.metres)}, ${minutes(street.seconds)} on foot. Go in at ${gate(street.to)}.`, look], { seconds, station: from.id });
    } else if (change && change.from.name !== from.name) {
      add('walk', leg, `Walk to ${from.name} station`, [
        `${from.name} is ${metres(change.metres)} from ${change.from.name}, ${minutes(change.seconds)} on foot. Follow the signs${way.length ? ` for number ${no.no}` : ''}.`, ...(way.length ? way : [look]),
      ], { seconds, station: from.id });
    } else if (change && n) {
      add('walk', leg, `Go to the ${no.name}`, [`It has its own gates at ${from.name}, ${metres(change.metres)} away. Follow the signs for number ${no.no}.`, ...way], { seconds, station: from.id });
    } else add('walk', leg, `Go into ${from.name} station`, [look, 'The ticket machines are in the hall before the gates.'], { seconds, station: from.id });
  }

  function ticket(part, leg, n) {
    const { system, fare: cost, from, to } = part;
    const last = lines[legs[part.rides.at(-1)].line];
    const more = { system, cost, from: from.id, to: to.id, line: last.index, practice: 'machine' };
    const again = n ? 'This is a new trip with its own fare, so you pay again. ' : '';
    if (system === 'klia') {
      add('ticket', leg, `Pay for KLIA Transit${cost ? `, ${ringgit(cost.cash)}` : ''}`, [
        `${again}This train belongs to another company, so a Rapid KL token does not work here.`,
        'Tap a contactless bank card or a Touch \'n Go card at the gate, or buy a ticket at the machine.',
      ], { ...more, tip: 'Tickets bought in the KLIA Ekspres app are 10 % cheaper.' });
    } else if (pay === 'card') {
      add('ticket', leg, `Have your Touch 'n Go card ready`, [
        `${again}This trip takes ${ringgit(cost.card)} from the card. At least ${ringgit(LEAST)} must be on it, or the gate stays shut.`,
        'Too little on it? Reload it at a ticket machine or at the Customer Service Counter.',
      ], { ...more, tip: 'Every person needs a card of their own.' });
    } else if (system === 'shah') {
      add('ticket', leg, `Buy a ticket, ${ringgit(cost.cash)}`, [
        `${again}The Shah Alam Line has its own ticket. The gate scans it.`,
        `At the machine: choose ${to.name}, pay ${ringgit(cost.cash)}, take the ticket.`,
      ], more);
    } else {
      add('ticket', leg, `Buy a token, ${ringgit(cost.cash)}`, [
        `${again}At the ticket machine: choose the ${last.name}, then ${to.name}. Pay ${ringgit(cost.cash)} and take the token and your change.`,
        part.rides.length > 1 ? 'One token is enough for the whole way, also when you change trains.' : 'The token is good for one trip, today only.',
      ], { ...more, tip: 'Small notes and coins are best. The machines also take bank cards.' });
    }
  }

  function goIn(part, leg) {
    const thing = passOf(part.system, pay);
    add('in', leg, 'Go in through the gate', [
      'Take a gate that shows a green tick. A red cross means you cannot use it.',
      part.system === 'shah' && pay === 'token' ? 'Hold the ticket to the scanner and walk through when the gate opens.' : `Touch the reader with your ${thing} until it beeps, then walk through.`,
    ], {
      system: part.system, practice: 'gate', station: part.from.id,
      tip: pay === 'token' && part.system === 'rapid' ? 'Keep the token. You need it to get out again.' : 'With a big bag, a pram or a wheelchair, use the wide gate.',
    });
  }

  function platform(g, leg, part) {
    const line = lines[g.line];
    add('platform', leg, `Find the platform to ${towards(g)}`, [
      `The signs show where the train ends, not your stop. Yours goes to ${towards(g)}${place(g)}.${g.any ? ' Both stop where you want to go, so take the first one.' : ''}`,
      'Wait behind the yellow line. Let people get off first, then get on.',
    ], {
      line: g.line, d: g.d, any: g.any, towards: towards(g), station: g.stations[0], system: part.system,
      every: Math.round(line.headway / (g.any ? 2 : 1) / 60),
      tip: WOMEN[line.id] ?? 'On escalators stand on the left and leave the right side free.',
    });
  }

  // ', platform 2, Ampang Line' where the platform is known and trains of two lines stop at it.
  function place(g) {
    const st = stations[g.stations[0]];
    return passages(stations).has(st.id) ? `: platform ${platformNo(st, g.d)}, ${lineName(g).replace(/^LRT /, '')}` : '';
  }

  function rideTo(g, leg, n) {
    const count = g.stations.length - 1;
    const goal = stations[g.stations[count]].name;
    const prior = count > 1 ? stations[g.stations[count - 1]].name : null;
    add('ride', leg, `Ride ${many(count, 'stop')} to ${goal}`, [
      `The ride takes ${minutes(g.seconds)}. ${prior ? `When the train leaves ${prior}, yours is next.` : `${goal} is the next stop.`}`,
      'The display above the doors and the voice tell you the next station.',
    ], { line: g.line, stations: g.stations, seconds: g.seconds, tip: MANNERS[n % MANNERS.length] });
  }

  function changeInside(part, between, leg, next) {
    const change = between.find((g) => g.kind === 'change');
    const line = lines[next.line];
    const name = stations[next.stations[0]].name;
    const thing = passOf(part.system, pay);
    const steps = change?.same ? [] : onFoot(legs[ride], next);
    if (steps.length) {
      add('change', leg, `Change to the ${lineName(next)}`, [
        `Follow the signs for number ${line.no}. It is ${minutes(change?.seconds ?? 60)} on foot.`, ...steps,
        `Do not go out through a gate. Your ${thing} is still good.`,
      ], { line: next.line, seconds: change?.seconds ?? 0, station: next.stations[0], same: false });
      return;
    }
    add('change', leg, `Change to the ${lineName(next)}`, [
      change?.same ? 'Stay on this platform. Your next train stops here too.' : `Follow the signs for number ${line.no}${change && change.from.name !== name ? ` to ${name}` : ''}. It is ${minutes(change?.seconds ?? 60)} on foot.`,
      change?.same ? null : `Do not go out through a gate. Your ${thing} is still good.`,
    ], { line: next.line, seconds: change?.seconds ?? 0, station: next.stations[0], same: !!change?.same });
  }

  // The way from one train to the next in single steps, where it is known.
  function onFoot(last, next) {
    const from = stations[last.stations.at(-1)], to = stations[next.stations[0]], passage = passageBetween(passages(stations), from.id, to.id);
    if (!passage) return [];
    const stop = (g, st) => lines[g.line].stops[g.d].find((q) => q.station === st);
    return passage.tell(stop(last, from), stop(next, to), `${lineName(next).replace(/^LRT /, '')} to ${towards(next)}`).map((s) => `${s}.`);
  }

  // Of such a way what lies between the gates one goes out by and those one goes in by.
  function outside(steps) {
    const gates = (s) => /through the gates/.test(s);
    return steps.slice(steps.findIndex(gates) + 1, Math.max(0, steps.findLastIndex(gates)));
  }

  function leaveGate(part, leg) {
    const { system, fare: cost, to } = part;
    const token = pay === 'token';
    add('out', leg, 'Go out through the gate', [
      system === 'klia' ? 'Touch the reader with the same card, or scan your ticket again.'
        : token && system === 'shah' ? 'Scan your ticket again. The gate opens.'
          : token ? 'Put the token into the slot of the gate. The gate keeps it and opens.'
            : `Touch the reader with the same card again. Now ${cost ? ringgit(cost.card) : 'the fare'} is taken from it.`,
      token && system === 'rapid' ? 'If the gate stays shut, you went further than you paid for. The Customer Service Counter helps you.' : null,
    ], {
      system, cost, practice: 'gate', station: to.id, leaving: true,
      tip: token ? null : 'Always tap out, also when a gate stands open. Otherwise the card makes trouble next time.',
    });
  }

  function walkOut() {
    const rest = legs.slice(ride + 1);
    const change = rest.find((g) => g.kind === 'change'), out = rest.find((g) => g.part === 'out'), street = rest.find((g) => g.part === 'street');
    const seconds = rest.reduce((s, g) => s + g.seconds, 0);
    const leg = legs.length - 1;
    const name = out && stations[out.to.station]?.exits?.[out.to.exit ?? 0]?.name;
    if (out?.to.door !== undefined) {
      const door = mallDoors(stations[out.to.station])[out.to.door], place = behind(door, route.end), where = door.by === 'door' ? 'in the ticket hall, right behind the gates' : `in the ticket hall and is ${metres(door.metres)} long`;
      add('walk', leg, `Walk to ${route.end.name}`, [
        `Do not go out to the street. Take ${doorName(door)}: it ${door.by === 'door' ? 'is' : 'begins'} ${where}. From the platform you walk ${minutes(seconds)}.`,
        place?.on ? `Then go on through ${place.on}${place.more ? `, ${metres(place.more)} more` : ''}.` : null,
      ], { seconds, exits: out.to.station, door: door.i });
    } else if (change && !street) {
      add('walk', leg, `Walk to ${route.end.name}`, [`${route.end.name} is ${metres(change.metres)} from here, ${minutes(change.seconds)} on foot. Follow the signs.`], { seconds });
    } else if (street) {
      add('walk', leg, `Walk to ${route.end.name}`, [`${out?.to.bridge ? out.to.through ? `Go to exit ${out.to.through} (Keluar means exit), but not down its stairs: go on over the footbridge.` : 'Follow the sign Jejantas, that means footbridge. Its door is in the ticket hall.' : name ? `Leave by exit ${name} (Keluar means exit).` : 'Follow the signs Keluar, that means exit.'} Then it is ${metres(street.metres)}, ${minutes(street.seconds)} on foot.`], { seconds, exits: out?.to.station, exit: name ? out.to.exit ?? 0 : undefined });
    } else add('walk', leg, `You are at ${route.end.name}`, ['Follow the signs Keluar, that means exit. Look which exit letter is close to the place you want.'], { seconds, exits: out?.to.station ?? parts.at(-1).to.id });
  }
}

// What you hold in your hand at the gate.
export const passOf = (system, pay) => (system === 'klia' ? 'card' : pay === 'card' ? 'card' : system === 'shah' ? 'ticket' : 'token');

// Words on signs and in announcements.
export const WORDS = [
  ['Keluar', 'exit'], ['Masuk', 'entrance'], ['Laluan', 'line'], ['Stesen', 'station'], ['Ke arah', 'towards'],
  ['Tiket', 'ticket'], ['Kaunter', 'counter'], ['Koc Wanita', 'women\'s coach'], ['Tandas', 'toilet'], ['Stesen berikutnya', 'next station'],
];

// The number of the step somebody is at on the way. index: the leg the guide is at. at: where they are,
// as the guide sees it: { ride }, { station, platform } or { street }. On a way on foot also gates: on which side of them they are,
// see Passage.gates(), and way: are they between the two stations, not in the rooms of one? done(step): was it done already?
export function stepAt(network, steps, route, index, at, done = () => false) {
  const { stations } = network;
  const next = route.legs.findIndex((g, i) => i >= index && g.kind === 'ride');
  const ride = next < 0 ? steps.length : steps.findIndex((s) => s.kind === 'ride' && s.leg === next);
  if (at.ride) return Math.min(ride, steps.length - 1);
  // The steps between two rides: out, walk, ticket, in, platform, or only change and platform.
  const from = steps.findLastIndex((s, i) => i < ride && s.kind === 'ride') + 1;
  const find = (kind) => {
    const i = steps.findIndex((s, k) => k >= from && k < ride && s.kind === kind);
    return i < 0 ? null : i;
  };
  const todo = (kind) => {
    const i = find(kind);
    return i !== null && !done(steps[i]) ? i : null;
  };
  const here = at.station === undefined ? null : stations[at.station];
  const { gates, way = false } = at;
  if (next < 0) {
    // Out through the gates of the station where that has to be. On the way there one walks first, but whoever has gone another way has to
    // go out there, too.
    const there = !way && here?.id === steps[find('out')]?.station;
    const must = gates ? gates === 'behind' && (there || route.legs[index]?.part === 'out') : here;
    return (must ? todo('out') : null) ?? steps.length - 1;
  }
  const goal = stations[route.legs[next].stations[0]];
  if (!here) return find('walk') ?? find('change') ?? find('ticket') ?? from;
  // same: are both stations behind the same gates? paid: did they go in through those here already?
  const same = inside(here, goal), paid = gates ? gates === 'behind' : at.platform;
  if (gates === 'far' || (gates === 'before' && !same)) return find('walk') ?? from;
  if (!same) return todo('out') ?? find('walk') ?? from;
  return (paid ? null : todo('ticket') ?? todo('in')) ?? (here === goal && !way ? null : find('change')) ?? find('platform') ?? from;
}
