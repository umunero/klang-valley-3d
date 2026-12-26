// The ticket hall of the MRT station Bukit Bintang (KG18A), with the escalators, the stairs and the lift down to both platforms and the
// ways up to the street. The sizes that others need too are in plan.js; what stands where comes from films and photos, see
// docs/places/bukitbintang-mrt.md. The names on the signs are the real ones. Nothing here needs three.js.

import { KIND } from '../../world/build.js';
import { UP, flat } from '../../world/fronts.js';
import { JOINT, PITCH, column, counter, doors, fence, frame, gateRow, hanging, kiosk, machines, overGates, parcels, posts, standee, vending } from '../hall/fittings.js';
import { LIFT_WIDE, STEEL_FRAME, banner, cafe, darkPane, escape, exitLamp, fares, flag, gadget, hatch, leaf, ledge, maps, note, sheets, shutter, steelFrame, streetLift, totem } from '../hall/wallside.js';
import { SHOP_OPENING, TEA_OPENING, shop, teaShop } from '../hall/shops.js';
import { escalator, stairs } from '../hall/flights.js';
import { open } from '../hall/open.js';
import { clip, edges, within } from '../hall/outline.js';
import { FITTINGS, nearby, notice, plate } from '../hall/plates.js';
import { strips } from '../hall/strips.js';
import { wayUp } from '../hall/ways.js';
import { BESIDE, END as UNDER, stairSide, through } from './pintuc.js';
import { GLASS, board, standing } from '../parts.js';
import { BLACK, BOX, CEILINGS, COLUMNS, EDGE, ESCALATOR, ESCALATORS, EXITS, FLOORS, GATES, GUIDE, HALL, HALL_RED, HALL_WALL, LIFT, OPENINGS, RED, SHOP, SIDE_OPENING, SIDE_STAIR, STAIRS, STAIR_C, STREET } from './plan.js';
import { railing } from './shaft.js';
import { LISTS as STATIONS } from './signs.js';
import { sideStair } from './sidestair.js';
import { widthAt } from './under.js';

const LIT = 0.84, F = FLOORS.hall, R = F + CEILINGS.hall;
const WEST = 0, EAST = Math.PI, NORTH = Math.PI / 2, SOUTH = -Math.PI / 2; // which way somebody walks, or something looks
const DARK_RED = 0x5b1d21, STEEL = 0xb4b8bb;

// ---------- what is written on the signs ----------

const DOTS = 110, SHARP = 150; // of a board for every metre; the letters of the signs are small
const ROW = 0.2; // so high is a row of a sign. In the films it is 0.15 m, as all of the sign is a quarter smaller: there the ceiling is lower
const ALSO = { A: 'Jln Alor' }; // it stands on a row of its own
const PLACES = { A: 'Changkat Bukit Bintang', C: 'Monorail Bukit Bintang', D: 'Monorail Bukit Bintang', E: 'Jln Bukit Bintang', F: 'Jln Sultan Ismail' };
const out = { way: 'up', text: 'Keluar', sub: 'Way Out' };
const pintu = (letter, way) => ({ way, text: `Pintu ${letter}`, at: PLACES[letter], end: PLACES[letter].startsWith('Mono') ? 'train' : null });
const platform = (n, way) => ({ way, text: `Platform ${n}`, at: n === 1 ? 'Kajang' : 'Kwasa Damansara', end: 'KG' });
const trains = (way) => [platform(1, way), platform(2, way)];
const exits = (letters, way) => ({ way, text: `Pintu ${letters}` }), EMPTY = {};
const size = (w, h, dots = DOTS) => ({ w: Math.round(w * dots), h: Math.round(h * dots) });

// Signs that hang from the ceiling, w wide. front: the rows that somebody reads who walks to that side, back: who comes the other way. on: the
// floor below them, where that is not the hall. rows: how many each side has, else three as in the films; the others stay empty.
export const SIGNS = [
  // At the openings: for who comes up, and back for who goes down. On the real ones is only "Keluar". Here the empty rows say which way each Pintu
  // is, so that nobody has to walk to the gates to find out.
  { at: [21.4, -6.7], walks: WEST, w: 2.6, front: [out, exits('A, C', 'up'), exits('D, E, F', 'backright')], back: trains('up') },
  { at: [6.3, -9.2], walks: WEST, w: 2.6, front: [platform(1, 'down')], back: [out, exits('D, E, F', 'up'), exits('A, C', 'backleft')] },
  { at: [-5.6, -7.7], walks: WEST, w: 2.6, front: [out, exits('A, C', 'up'), exits('D, E, F', 'backright')], back: [platform(2, 'up')] },
  { at: [-19.4, -9.2], walks: WEST, w: 2.6, front: [platform(2, 'down')], back: [out, exits('D, E, F', 'up'), exits('A, C', 'backleft')] },
  // Over the long way beside them.
  { at: [9.3, 0.9], walks: EAST, w: 2.6, front: [platform(1, 'right'), platform(2, 'aheadright')], back: [out, exits('A, C', 'up'), exits('D, E, F', 'backleft')] },
  { at: [-17.2, 0.3], walks: EAST, w: 2.6, front: [{ ...out, at: 'Pintu D, E, F' }, exits('A, C', 'backleft'), platform(2, 'right')], back: [platform(1, 'up'), platform(2, 'left')] },
  // At the stair behind the gates: over its first step in the hall, and before its foot on platform 1. [M]
  { at: [-36.78, -8.1], walks: SOUTH, w: 1.7, rows: 2, front: [platform(1, 'down')], back: [out] },
  { at: [-37.6, -9.35], on: 'upper', walks: WEST, w: 1.7, rows: 2, front: [platform(1)], back: [out, exits('D, E, F', 'up')] },
  // Behind the gates. [M]
  { at: [40, -4.9], walks: WEST, w: 2.6, front: [pintu('A', 'upright'), { at: ALSO.A }, pintu('C', 'left')], back: trains('up') },
  { at: [-58.6, -0.4], walks: EAST, w: 2.6, front: [pintu('D', 'upright'), pintu('E', 'up'), pintu('F', 'aheadleft')], back: trains('up') },
  { at: [-84, 1.2], walks: EAST, w: 2.6, front: [pintu('D', 'upright'), pintu('E', 'up')], back: [pintu('F', 'upright'), ...trains('up')] },
  // Before each way up.
  { at: [67.6, 3.9], walks: NORTH, w: 2.2, front: [pintu('A', 'up'), { at: ALSO.A }], back: trains('left') }, // [M]
  { at: [37.5, -15.2], walks: EAST, w: 2.6, front: [pintu('C', 'up')], back: trains('right') },
  { at: [-108.7, -12.5], walks: EAST, w: 2.6, front: [pintu('D', 'up')], back: trains('up') },
  { at: [-120.5, 4.9], walks: EAST, w: 2.4, front: [pintu('E', 'up')], back: trains('up') },
  { at: [-71.3, 7.8], walks: Math.atan2(0.923, -0.385), w: 2.6, front: [pintu('F', 'up')], back: trains('aheadright') },
];
const high = ({ front }) => ROW * front.length;
// Their boards. Signs that say the same share one.
const plates = {}, named = new Map();
for (const sign of SIGNS) for (const side of ['front', 'back']) while (sign[side].length < (sign.rows ?? 3)) sign[side].push(EMPTY);
for (const sign of SIGNS) [sign.ahead, sign.behind] = [sign.front, sign.back].map((rows) => {
  const dots = size(sign.w, high(sign), SHARP), key = JSON.stringify([rows, dots]);
  if (!named.has(key)) { named.set(key, `hall${named.size}`); plates[named.get(key)] = plate(rows, dots); }
  return named.get(key);
});

const LISTS = {
  A: ['Changkat Bukit Bintang', 'Jalan Alor', 'Tengkat Tong Shin'], C: ['Monorail Bukit Bintang', 'Plaza Low Yat', 'Sungei Wang Plaza', 'Berjaya Times Square'],
  D: ['Jalan Bukit Bintang', 'Pavilion KL', 'JW Marriott', 'Fahrenheit 88', 'Lot 10', 'The Westin'], E: ['Jalan Bukit Bintang', 'Pavilion KL', 'WOLO Bukit Bintang', 'Grand Millennium'], F: ['Jalan Sultan Ismail'],
};

// A column of such lists at x, from y on: the Pintu, and below it what lies there. ink: of the Pintu.
function lists(g, letters, x, y, small, most, ink) {
  for (const letter of letters) {
    words(g, `Pintu ${letter}`, x, y, small * 1.15, ink, most, 'left');
    for (const place of LISTS[letter]) words(g, place, x, y += small * 1.32, small, '#4b4e52', most, 'left');
    y += small * 2.1;
  }
}

const words = (g, text, x, y, px, ink, max, align = 'center') => { g.fillStyle = ink; g.font = `700 ${px}px system-ui, 'Segoe UI', Roboto, sans-serif`; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(text, x, y, max); };
const ground = (g, w, h, color, rim) => { g.fillStyle = rim; g.fillRect(0, 0, w, h); g.fillStyle = color; g.fillRect(2, 2, w - 4, h - 4); };
// Somebody standing, or with a skirt, and somebody in a wheelchair: x, y is their middle, h their height.
const figure = (g, x, y, h, ink, skirt = false) => {
  g.fillStyle = ink;
  g.beginPath(); g.arc(x, y - h * 0.4, h * 0.1, 0, Math.PI * 2); g.fill();
  g.beginPath();
  for (const [k, l] of skirt ? [[-0.1, -0.27], [0.1, -0.27], [0.23, 0.2], [0.08, 0.2], [0.08, 0.5], [-0.08, 0.5], [-0.08, 0.2], [-0.23, 0.2]] : [[-0.17, -0.27], [0.17, -0.27], [0.17, 0.08], [0.1, 0.08], [0.1, 0.5], [-0.1, 0.5], [-0.1, 0.08], [-0.17, 0.08]]) g.lineTo(x + h * k, y + h * l);
  g.fill();
};
const chair = (g, x, y, h, ink) => {
  g.fillStyle = g.strokeStyle = ink; g.lineWidth = h * 0.11;
  g.beginPath(); g.arc(x - h * 0.08, y - h * 0.4, h * 0.09, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.moveTo(x - h * 0.08, y - h * 0.28); g.lineTo(x - h * 0.06, y + h * 0.08); g.lineTo(x + h * 0.2, y + h * 0.08); g.lineTo(x + h * 0.32, y + h * 0.42); g.stroke();
  g.lineWidth = h * 0.08;
  g.beginPath(); g.arc(x - h * 0.04, y + h * 0.2, h * 0.24, -Math.PI * 0.75, Math.PI * 0.25, true); g.stroke();
};
// An arrow to the right from x0 to x1.
const pointer = (g, x0, x1, y, h, ink) => { g.fillStyle = ink; g.fillRect(x0, y - h * 0.4, x1 - x0 - h, h * 0.8); g.beginPath(); g.moveTo(x1, y); g.lineTo(x1 - h * 1.3, y - h); g.lineTo(x1 - h * 1.3, y + h); g.fill(); };

// The head of both maps: a pale strip, and a green one with the name of the station.
const mapHead = (g, w, h) => {
  g.fillStyle = '#c4c6c3'; g.fillRect(0, 0, w, h * 0.09);
  g.fillStyle = '#0b8a43'; g.fillRect(0, h * 0.09, w, h * 0.07);
  words(g, 'Bukit Bintang', w * 0.04, h * 0.127, h * 0.045, '#ffffff', w * 0.6, 'left'); words(g, 'KG18A', w * 0.96, h * 0.127, h * 0.045, '#ffffff', w * 0.3, 'right');
};

// Somebody standing, a wheelchair, somebody who prays and somebody with a child, behind a dark cap with an arrow.
const toilets = (way) => ({ ...size(1, 0.5), paint(g, w, h) {
  const ink = '#15181d', ahead = way === 'ahead', cap = ahead ? 0 : w * 0.8, x0 = ahead ? w * 0.2 : 0, at = (k) => x0 + w * 0.8 * k;
  ground(g, w, h, '#dfe1de', '#dfe1de');
  g.fillStyle = '#4b4e52'; g.fillRect(cap, 0, w * 0.2, h);
  g.save(); if (!ahead) { g.translate(cap * 2 + w * 0.2, 0); g.scale(-1, 1); } pointer(g, cap + w * 0.04, cap + w * 0.17, h / 2, h * 0.13, '#ffffff'); g.restore();
  figure(g, at(0.13), h / 2, h * 0.66, ink); figure(g, at(0.29), h / 2, h * 0.66, ink, true); chair(g, at(0.5), h / 2, h * 0.62, ink);
  g.fillStyle = g.strokeStyle = ink; g.lineWidth = h * 0.09; g.lineCap = g.lineJoin = 'round';
  g.beginPath(); g.arc(at(0.66), h * 0.36, h * 0.075, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.moveTo(at(0.67), h * 0.5); g.lineTo(at(0.7), h * 0.72); g.lineTo(at(0.77), h * 0.76); g.moveTo(at(0.67), h * 0.76); g.lineTo(at(0.77), h * 0.76); g.stroke();
  figure(g, at(0.88), h * 0.56, h * 0.5, ink);
} });

export const boards = {
  ...FITTINGS,
  ...plates,
  // Behind the gates and before the ways up hang two maps in one case: a dark one of the city around the station, the lines as they run through it,
  // and a pale one of the streets with every Pintu.
  cityMap: { ...size(1.1, 1.4), paint(g, w, h) {
    const line = (color, wide, points) => { g.strokeStyle = color; g.lineWidth = wide; g.beginPath(); points.forEach(([x, y], i) => (i ? g.lineTo(x * w, y * h) : g.moveTo(x * w, y * h))); g.stroke(); };
    ground(g, w, h, '#23272d', '#23272d');
    g.lineCap = g.lineJoin = 'round';
    for (let i = 0; i < 9; i++) line('#343a42', w * 0.02, [[0.04, 0.2 + i * 0.09], [0.96, 0.13 + i * 0.105]]);
    for (let i = 0; i < 7; i++) line('#343a42', w * 0.02, [[0.08 + i * 0.14, 0.17], [0.02 + i * 0.16, 0.96]]);
    g.fillStyle = '#2d4a3a'; g.fillRect(w * 0.62, h * 0.24, w * 0.2, h * 0.09);
    line('#1f7a45', w * 0.028, [[0.05, 0.36], [0.4, 0.5], [0.6, 0.66], [0.95, 0.74]]);
    line('#7dba00', w * 0.02, [[0.3, 0.16], [0.34, 0.42], [0.52, 0.6], [0.44, 0.95]]);
    line('#d2224a', w * 0.02, [[0.94, 0.2], [0.6, 0.34], [0.2, 0.62], [0.05, 0.9]]);
    for (const [x, y] of [[0.22, 0.43], [0.4, 0.5], [0.8, 0.705], [0.335, 0.36], [0.485, 0.8], [0.72, 0.29], [0.3, 0.55]]) { g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x * w, y * h, w * 0.022, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = '#f2c417'; g.beginPath(); g.arc(w * 0.53, h * 0.605, w * 0.045, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#8f9490'; g.lineWidth = 1.5; g.strokeRect(w * 0.03, h * 0.19, w * 0.94, h * 0.78);
    mapHead(g, w, h);
  } },
  streetMap: { ...size(1.1, 1.4), paint(g, w, h) {
    const area = notice('area', { w, h: Math.round(h * 0.75) });
    ground(g, w, h, '#c4c6c3', '#c4c6c3');
    g.save(); g.translate(0, h * 0.165); area.paint(g, w, area.h); g.restore();
    mapHead(g, w, h);
    g.fillStyle = '#0b8a43'; g.fillRect(0, h * 0.915, w, h * 0.02);
  } },
  areaMap: notice('area', size(1.1, 1.5)),
  liftSign: plate([{ icon: 'lift', text: 'Lif', sub: 'Lift' }], size(0.9, 0.3)),
  // The lift to the street: over its door, and beside it how far below the street one is.
  liftUp: plate([{ way: 'up', icon: 'lift', text: 'Aras Jalan', sub: 'Street Level' }], size(1.28, 0.33)),
  // On the last column before the Low Yat gates: two people in a lift, behind a dark cap with an arrow.
  liftFlag: { ...size(0.5, 0.31), paint(g, w, h) {
    const ink = '#15181d', cap = w * 0.7, x = w * 0.16, y = h * 0.2, right = w * 0.58, foot = h * 0.82;
    ground(g, w, h, '#dfe1de', '#dfe1de');
    g.fillStyle = '#23262b'; g.fillRect(cap, 0, w - cap, h);
    g.save(); g.translate((cap + w) / 2, h / 2); g.rotate(-Math.PI / 2); pointer(g, -h * 0.16, h * 0.16, 0, h * 0.09, '#ffffff'); g.restore();
    g.fillStyle = ink; g.fillRect(x, y, right - x, h * 0.05); g.fillRect(x, y, w * 0.02, h * 0.2); g.fillRect(right - w * 0.11, y, w * 0.11, foot - y);
    figure(g, w * 0.225, h * 0.6, h * 0.46, ink); figure(g, w * 0.375, h * 0.6, h * 0.46, ink);
    g.fillStyle = '#dfe1de';
    for (const k of [-1, 1]) { g.beginPath(); g.moveTo(right - w * 0.055, h * (0.51 + k * 0.1)); g.lineTo(right - w * 0.09, h * (0.51 + k * 0.03)); g.lineTo(right - w * 0.02, h * (0.51 + k * 0.03)); g.fill(); }
  } },
  b1: { ...size(0.44, 0.34), paint(g, w, h) { ground(g, w, h, '#dfe1de', '#2b2e32'); words(g, 'B1', w / 2, h * 0.53, h * 0.66, '#15181d', w * 0.8); } },
  // On the wall beside the ways up: what one finds there.
  nearA: nearby('Pintu A', LISTS.A), nearD: nearby('Pintu D', LISTS.D), nearE: nearby('Pintu E', LISTS.E),
  // To the toilets: a light sign, a notice on a column, a dark sign on their wall.
  toiletSign: { ...size(0.75, 0.3), paint(g, w, h) {
    ground(g, w, h, '#eef0ec', '#2b2e32');
    figure(g, w * 0.2, h / 2, h * 0.68, '#15181d'); figure(g, w * 0.36, h / 2, h * 0.68, '#15181d', true);
    chair(g, w * 0.58, h / 2, h * 0.68, '#15181d'); figure(g, w * 0.8, h * 0.62, h * 0.44, '#15181d');
  } },
  toiletNote: { ...size(0.4, 0.56), paint(g, w, h) {
    ground(g, w, h, '#f4f5f3', '#c9ccc8');
    g.fillStyle = '#15181d'; g.fillRect(w * 0.1, h * 0.07, w * 0.38, h * 0.34); g.fillRect(w * 0.52, h * 0.07, w * 0.38, h * 0.34);
    figure(g, w * 0.29, h * 0.24, h * 0.27, '#ffffff'); chair(g, w * 0.71, h * 0.24, h * 0.27, '#ffffff');
    words(g, 'TANDAS/', w / 2, h * 0.51, h * 0.115, '#15181d', w * 0.84); words(g, 'TOILET', w / 2, h * 0.63, h * 0.115, '#15181d', w * 0.84);
    pointer(g, w * 0.14, w * 0.86, h * 0.83, h * 0.1, '#d62a22');
  } },
  // On the sign that sticks out of the long wall: to the right for who walks towards Pintu D, to the left for the others.
  toiletsRight: toilets('ahead'), toiletsLeft: toilets('back'),
  // On the long wall, for who comes up from the trains: which Pintu are to the right, and what lies at each one.
  exitBoard: { ...size(1.75, 2.2), paint(g, w, h) {
    const head = h * 0.27, ink = '#26282c', line = head / 3.3, small = h * 0.037;
    ground(g, w, h, '#cfd1cd', '#8f9490');
    g.fillStyle = '#a7a9a8'; g.fillRect(2, 2, w - 4, head); g.fillStyle = '#4b4e52'; g.fillRect(w * 0.95, 2, w * 0.05 - 2, head);
    ['D', 'E', 'F'].forEach((letter, i) => { const y = line * (i + 0.65) + 2; words(g, `Pintu ${letter}`, w * 0.76, y, line * 0.72, ink, w * 0.5, 'right'); pointer(g, w * 0.8, w * 0.92, y, line * 0.24, ink); });
    lists(g, ['A', 'C'], w * 0.05, head + small * 1.3, small, w * 0.42, ink);
    lists(g, ['D', 'E', 'F'], w * 0.53, head + small * 1.3, small, w * 0.42, ink);
  } },
  // On the column at the end of the gates towards Low Yat: what lies at each Pintu, those on this side first.
  directory: { ...size(1.25, 1.57), paint(g, w, h) {
    const ink = '#c2571a', small = h * 0.039;
    ground(g, w, h, '#f4f5f3', '#8f9490');
    words(g, 'Tempat menarik', w * 0.05, h * 0.055, h * 0.055, '#15181d', w * 0.9, 'left'); words(g, 'Places near here', w * 0.05, h * 0.115, h * 0.043, ink, w * 0.9, 'left');
    lists(g, ['C', 'A'], w * 0.05, h * 0.21, small, w * 0.43, ink);
    lists(g, ['D', 'E', 'F'], w * 0.52, h * 0.21, small, w * 0.43, ink);
  } },
  toiletDark: { ...size(0.5, 0.25), paint(g, w, h) {
    ground(g, w, h, '#1b1d20', '#1b1d20');
    figure(g, w * 0.16, h / 2, h * 0.7, '#ffffff'); figure(g, w * 0.32, h / 2, h * 0.7, '#ffffff', true);
    pointer(g, w * 0.5, w * 0.92, h / 2, h * 0.16, '#ffffff');
  } },
  // On a stand at the railing before the escalator down, for who comes from Pintu A and C.
  stand: { ...size(0.7, 0.45), paint(g, w, h) {
    ground(g, w, h, '#f4f5f3', '#c9ccc8');
    pointer(g, w * 0.16, w * 0.84, h * 0.32, h * 0.2, '#d62a22');
    words(g, 'PLATFORM 1', w / 2, h * 0.66, h * 0.17, '#15181d', w * 0.9); words(g, 'KAJANG', w / 2, h * 0.85, h * 0.11, '#15181d', w * 0.9);
  } },
  // On the stand in the empty bay beside the ticket machines: how one buys a ticket.
  howTo: { w: 116, h: 100, paint(g, w, h) {
    ground(g, w, h, '#f7f8f6', '#c9ccc8');
    g.fillStyle = '#0b8a43'; g.fillRect(2, 2, w - 4, h * 0.17);
    words(g, 'Beli tiket / Buy a ticket', w / 2, h * 0.1, h * 0.1, '#ffffff', w * 0.92);
    ['Select your station', 'Pay with notes or coins', 'Take your token', 'Tap it at the gate'].forEach((text, i) => {
      const y = h * (0.3 + i * 0.185);
      g.fillStyle = '#15181d'; g.beginPath(); g.arc(w * 0.1, y, h * 0.07, 0, Math.PI * 2); g.fill();
      words(g, `${i + 1}`, w * 0.1, y, h * 0.1, '#ffffff', w * 0.1); words(g, text, w * 0.2, y, h * 0.09, '#15181d', w * 0.76, 'left');
    });
  } },
  // On the column before them.
  keepToken: { ...size(0.42, 0.7), paint(g, w, h) {
    ground(g, w, h, '#f4f5f3', '#c9ccc8');
    g.fillStyle = '#0b8a43'; g.fillRect(2, h * 0.86, w - 4, h * 0.14 - 2);
    g.fillStyle = '#1d5fb4'; g.beginPath(); g.arc(w / 2, h * 0.27, w * 0.24, 0, Math.PI * 2); g.fill();
    words(g, 'Simpan token', w / 2, h * 0.57, h * 0.085, '#15181d', w * 0.88); words(g, 'Keep your token', w / 2, h * 0.69, h * 0.07, '#c25a1c', w * 0.88);
  } },
  lockers: { w: 200, h: 20, paint(g, w, h) { g.fillStyle = '#b51a17'; g.fillRect(0, 0, w, h); words(g, 'LOKER / LOCKERS', w / 2, h * 0.54, h * 0.74, '#ffffff', w * 0.8); } },
  // On the slim pillar before the stairs of Pintu C: which platform lies below, and where its trains go. No times in the two small lists, they would be wrong.
  pillar2: { ...size(0.38, 1.59), paint(g, w, h) {
    ground(g, w, h, '#f4f5f3', '#f4f5f3');
    words(g, 'Platform', w / 2, h * 0.062, h * 0.032, '#15181d', w * 0.6); words(g, '2', w / 2, h * 0.142, h * 0.105, '#15181d', w);
    g.fillStyle = '#0b8a43'; g.fillRect(0, h * 0.2, w, h * 0.013);
    STATIONS.north.forEach((text, i) => words(g, text, w * 0.1, h * (0.275 + i * 0.037), h * 0.024, '#15181d', w * 0.8, 'left'));
    g.fillStyle = '#8d9290';
    for (let i = 0; i < 13; i++) g.fillRect(w * 0.1, h * (0.293 + i * 0.037), w * 0.8, 1);
    for (const x of [0.1, 0.55]) for (let i = 0; i < 7; i++) g.fillRect(w * x, h * (0.875 + i * 0.015), w * (i % 3 ? 0.35 : 0.27), 1);
  } },
  // On the blue screens: which train leaves from which platform. No times, they would be wrong.
  screen: { ...size(0.89, 0.56, SHARP), paint(g, w, h) {
    ground(g, w, h, '#0f66d0', '#101318');
    g.fillStyle = '#0b2f66'; g.fillRect(2, 2, w - 4, h * 0.19);
    words(g, 'Tren / Trains', w * 0.05, h * 0.115, h * 0.12, '#ffffff', w * 0.6, 'left'); words(g, 'KG18A', w * 0.95, h * 0.115, h * 0.1, '#bcd6ff', w * 0.3, 'right');
    ['KAJANG', 'KWASA DAMANSARA'].forEach((to, i) => {
      const y = h * (0.21 + i * 0.39);
      if (i) { g.fillStyle = '#5f9be6'; g.fillRect(w * 0.04, y, w * 0.92, 1); }
      words(g, `Platform ${i + 1}`, w * 0.05, y + h * 0.1, h * 0.115, '#cfe2ff', w * 0.9, 'left');
      words(g, to, w * 0.05, y + h * 0.26, h * 0.155, '#ffffff', w * 0.9, 'left');
    });
  } },
  // Beside the desk at the Lot 10 gates: a banner that says whom one can ask, and a list for who rides for the first time.
  askUs: { ...size(0.85, 2, 70), paint(g, w, h) {
    ground(g, w, h, '#a3182a', '#a3182a');
    for (const [y, r, ink] of [[1.02, 0.52, '#1d4fa6'], [1.05, 0.42, '#f4c21b'], [1.08, 0.32, '#0b8a43']]) { g.fillStyle = ink; g.beginPath(); g.arc(w * 0.3, h * y, w * r, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = '#a3182a'; g.fillRect(0, h * 0.62, w, h * 0.17);
    figure(g, w * 0.5, h * 0.24, h * 0.24, '#ffffff');
    g.fillStyle = '#f4c21b'; g.fillRect(w * 0.1, h * 0.42, w * 0.8, h * 0.27);
    ['Perlu bantuan?', 'Tanya kami', 'Need help?', 'Ask us'].forEach((text, i) => words(g, text, w / 2, h * (0.465 + i * 0.06), h * 0.042, i < 2 ? '#15181d' : '#8f1512', w * 0.72));
  } },
  // Five shelves full of goods, for the sides of the kiosk
  goods: { ...size(1.24, 2.09, 80), paint(g, w, h) {
    const colors = ['#c9302c', '#f0b51c', '#1d5fb4', '#2f9a4c', '#e8e4da', '#7b3f98', '#e2701b', '#1aa3a8', '#d9337f'], row = h / 5;
    for (let i = 0, n = 5; i < 5; i++) {
      g.fillStyle = '#5a4632'; g.fillRect(0, row * i, w, row); g.fillStyle = '#f6e3bd'; g.fillRect(0, row * i, w, row * 0.3);
      for (let x = 1; x < w - 4;) {
        n = (n * 75 + 74) % 257; // always the same goods, but no two shelves alike
        const wide = Math.min(w - x - 1, 6 + (n % 5) * 1.6), high = row * (0.52 + (n % 7) * 0.05), y = row * (i + 1) - high;
        g.fillStyle = colors[n % colors.length]; g.fillRect(x, y, wide - 1, high);
        g.fillStyle = n % 4 ? '#f4f1e8' : '#26282c'; g.fillRect(x + wide * 0.18, y + high * 0.34, wide * 0.5, high * 0.22);
        x += wide;
      }
    }
  } },
  firstTime: { ...size(0.78, 1.95), paint(g, w, h) {
    ground(g, w, h, '#f7f8f6', '#c9ccc8');
    g.fillStyle = '#1d4fa6'; g.fillRect(2, 2, w - 4, h * 0.15);
    words(g, 'Kali pertama?', w / 2, h * 0.052, h * 0.042, '#ffffff', w * 0.88); words(g, 'First time here?', w / 2, h * 0.108, h * 0.034, '#cfe2ff', w * 0.88);
    [['Buy a token', 'or tap your card'], ['Walk through', 'the open gate'], ['Look for your', 'platform'], ['Let people', 'get off first'], ['Keep the token', 'until you leave']].forEach(([a, c], i) => {
      const y = h * (0.225 + i * 0.158);
      g.fillStyle = '#1d4fa6'; g.beginPath(); g.arc(w * 0.17, y + h * 0.018, w * 0.105, 0, Math.PI * 2); g.fill();
      words(g, `${i + 1}`, w * 0.17, y + h * 0.02, h * 0.042, '#ffffff', w * 0.2);
      words(g, a, w * 0.34, y, h * 0.032, '#15181d', w * 0.6, 'left'); words(g, c, w * 0.34, y + h * 0.04, h * 0.032, '#15181d', w * 0.6, 'left');
    });
  } },
  // No smoking, and a yellow strip below it.
  rules: { ...size(0.5, 0.7), paint(g, w, h) {
    g.fillStyle = '#f4f5f3'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#f2c417'; g.fillRect(3, h * 0.78, w - 6, h * 0.17);
    g.fillStyle = '#15181d'; g.fillRect(w * 0.24, h * 0.36, w * 0.46, h * 0.07);
    g.strokeStyle = '#d62a22'; g.lineWidth = w * 0.08;
    g.beginPath(); g.arc(w / 2, h * 0.4, w * 0.36, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.moveTo(w * 0.25, h * 0.22); g.lineTo(w * 0.75, h * 0.58); g.stroke();
  } },
  // On the sides of every escalator.
  careful: { w: 48, h: 66, paint(g, w, h) {
    g.fillStyle = '#f2c417'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#c4201c'; g.fillRect(0, 0, w, 17);
    words(g, 'AWAS', w / 2, 9, 13, '#ffffff', w - 6);
    for (const [i, text] of ['Pegang', 'pemegang', 'tangan'].entries()) words(g, text, w / 2, 27 + i * 11, 10, '#15181d', w - 6);
    g.fillStyle = '#15181d'; g.fillRect(6, 58, w - 12, 2);
  } },
  keepLeft: { w: 56, h: 34, paint(g, w, h) {
    g.fillStyle = '#f4f5f3'; g.fillRect(0, 0, w, h);
    words(g, 'Berdiri di kiri', w / 2, 11, 9, '#15181d', w - 6); words(g, 'Stand on the left', w / 2, 23, 7.5, '#c25a1c', w - 6);
  } },
};
const NOTES = ['careful', 'keepLeft'];

// ---------- the ways up ----------

// Which side lies what on, seen by somebody who goes up, comes from the places in plan.js.
const HALF = { A: 1.85, C: 1.75, D: 1.85, E: 1.4, F: 1.7 };
const ALONE = { half: STAIR_C.wide / 2, flights: [STAIR_C.first, 16, 16, 15], bar: 0x8a8f8d, glass: -1 }; // the stairs of Pintu C, no more than 16 steps in one go
// The far end: the corner beside the stairs of Pintu E, and the wall behind it with the lift to the street. In its bay is the shop with the tea.
export const END = { u: -120.9, v: -3.2 }, FAR = -135.2;
const BAY = HALL.filter(([u]) => u < FAR - 1).map(([, v]) => v); // from v to v

// The mouth lies exactly in the wall of the hall, or one looks in between them: at Pintu F the places are a few centimetres off.
function fitted(at, dir) {
  for (const { a, b, n } of edges([HALL])) {
    const off = (at[0] - a[0]) * n[0] + (at[1] - a[1]) * n[1], t = ((at[0] - a[0]) * (b[0] - a[0]) + (at[1] - a[1]) * (b[1] - a[1])) / Math.hypot(b[0] - a[0], b[1] - a[1]) ** 2;
    if (Math.abs(off) < 0.1 && t > 0 && t < 1) return { at: [at[0] - n[0] * off, at[1] - n[1] * off], dir: [-n[0], -n[1]] };
  }
  return { at, dir };
}
export const WAYS = EXITS.map(({ name, dir, foot, landing, ...lanes }) => {
  const all = Object.entries(lanes), at = [0, 1].map((k) => all.reduce((sum, [, p]) => sum + p[k], 0) / all.length), right = ([u, v]) => (u - at[0]) * -dir[1] + (v - at[1]) * dir[0];
  return { name, ...fitted(at, dir), half: HALF[name], lanes: all.sort((a, b) => right(a[1]) - right(b[1])).map(([lane]) => lane), rise: STREET - F, notes: NOTES, foot, ...(name !== 'C' ? {} : landing ? { ...ALONE, rest: landing[1] } : { plate: 4.6 }) };
});
const way = (name, lane) => WAYS.find((w) => w.name === name && (!lane || w.lanes.includes(lane)));

// The way up to Pintu D stands in the hall as a plain white box. Its back lies exactly on the wall of the hall, or one looks in between them.
const behind = (u) => { const a = HALL.findIndex(([p, q]) => p === FAR && q < -14), [[u0, v0], [u1, v1]] = [HALL[a], HALL[a + 1]]; return v0 + ((v1 - v0) * (u - u0)) / (u1 - u0); };
const box = BOX.map(([u, v]) => [u, v < -14 ? behind(u) : v]), [, , BEFORE, BACK] = box; // the two corners in the hall

// ---------- the hall ----------

// Between the two openings stands a white wall before the red one, with the toilets behind it: from right behind one to right before the other.
const [[, [ENDS]], [[BEGINS]]] = OPENINGS.hall;
export const TOILETS = { u0: ENDS + 0.1, u1: BEGINS - 0.13, v: RED + 0.5, door: 6.3 };
const white = [[TOILETS.u0, RED], [TOILETS.u1, RED], [TOILETS.u1, TOILETS.v], [TOILETS.u0, TOILETS.v]];
// The stairs of Pintu C go up through the ceiling: beside them it ends, `off` metres from their side. At the red wall it ends there too: further on the
// wall stands under the stairs, and the edge of the ceiling would lie on their steps.
const ceiled = (off) => HALL.filter(([u, v]) => u !== HALL_RED[1] || v !== RED).map(([u, v]) => [u === UNDER ? through(CEILINGS.hall) : u, v === STAIR_C.side ? v + off : v]);
// Over the openings the ceiling has brown slats from the columns to the red wall, with round lamps between them. Everywhere else it is flat, with
// lines of light across the way, three between two columns, and a dark joint between two lines. Along the long wall lies a dark flat strip.
// From the slats to the ticket machines behind the Low Yat gates a field without lamps runs between two thin dark joints, over the way through the gates;
// beyond it the lines of light reach to the beam before Pintu C. All this was measured in eight pictures of the films, see docs/places/bukitbintang-mrt.md.
export const SLATS = { u0: -24.5, u1: 22.95, v0: -12, v1: COLUMNS.v - 0.44, color: 0xa69888, side: 0x4b4540, slats: 0.25, wide: 0.1, deep: 0.16 };
const slats = clip(ceiled(BESIDE), SLATS); // between them and the glass over the stairs lies a smooth strip
const LINE = { at: -0.77, every: COLUMNS.every / 3 }, STRIP = 1.3;
const stretch = (u0, u1, v0, v1, joint = 0.03) => { const at = (k) => LINE.at + LINE.every * k; return { u0: at(Math.ceil((u0 - LINE.at) / LINE.every) - 0.5), u1: at(Math.floor((u1 - LINE.at) / LINE.every) + 0.5), v0, v1, every: LINE.every, joint }; };
const BEAM = [COLUMNS.v - 0.45, COLUMNS.v + 0.45], SECOND = [-8.7, -7.5], BEAM_C = [-13.02, -12.12]; // over the columns, before the box of Pintu D, and over those before Pintu C
const FIELD = [-7.95, -6.4], THIN = 0.1; // the one without lamps, and how wide its joints are
// The small lamps between the slats hang in rows along the hall, in step with the columns: six steps from one to the next. Beside the columns hangs
// one at every step, in the next three rows one at every second step, in turn. [M] The row before the red wall shows in no picture: as the first one.
// The last two rows end before the stairs of Pintu C.
const STEP = COLUMNS.every / 6;
export const SPOTS = [[-3.3, -12, 1, 25], [-6.13, -12, 2, 13], [-7.65, -11, 2, 12], [-9.27, -12, 2, 11], [-11, -12, 1, 22]].map(([v, from, steps, many]) => ({ v, first: from * STEP, every: steps * STEP, many }));
const lamps = SPOTS.flatMap(({ v, first, every, many }) => Array.from({ length: many }, (_, i) => ({ at: [first + i * every, v] })));

// Escalators arrive here, and the stair behind the gates: the railings are open.
const last = SIDE_STAIR.flights.at(-1);
const heads = [...ESCALATORS.map(({ v, foot, top }) => ({ at: [top + Math.sign(top - foot) * ESCALATOR.comb, v], half: 0.86 })), { at: [last.at, last.top], half: last.wide / 2 }];

const STONE = { color: 0xa5a5a0, kind: KIND.tile, long: 2 };

// The railings around the openings are those of the platforms below: glass between flat posts, and a round bar to hold on to on the side n of the people.
const rail = (t, y, a, c, n, turn) => railing({ ...t, lit: LIT }, a, c, y, (c[0] - a[0]) * n[1] - (c[1] - a[1]) * n[0] > 0 ? 1 : -1, { turn });

export const hall = {
  y: F, high: CEILINGS.hall, railing: rail,
  outline: HALL, openings: [...OPENINGS.hall, SIDE_OPENING.hall], blocks: [box, white], heads, // the sides of the openings belong to the platform below, or to the stair
  floor: { color: 0xbeb6aa, kind: KIND.panel, tile: 0.6, shine: 0.4, parts: [ // no tile is darker than the one beside it: only thin joints show
    { u0: BLACK.hall[0], u1: BLACK.hall[1], v0: BLACK.hall[2], v1: BLACK.hall[3], color: 0x464544, kind: KIND.stone, shine: 0.6 }, // dark polished stone round the openings
    { u0: GATES[1].u, ...STONE }, { u1: SIDE_OPENING.hall[0][0], ...STONE }, // before the gates polished grey stone, every tile a little different. It ends where the opening of the stair begins
  ] },
  ceiling: {
    color: 0x8c7e73, kind: KIND.panel, lamps, outline: ceiled(0),
    parts: [{ ...SLATS, ring: slats }, { u0: -127.7, u1: BACK[0], v0: -14.7, v1: -11, color: 0x8c7e73, up: -0.16 }], // behind the box of Pintu D the walls of its stairs up in the street hang a little lower than the ceiling
    lines: [stretch(-66, 57, BEAM[1] + 0.02, HALL_WALL - STRIP - 0.02), stretch(SLATS.u1, 50, FIELD[1] + THIN, -3.2, 0.06), stretch(-66, SLATS.u0, -10.6, -3.2), stretch(57, 71, -1, 8.6),
      stretch(-121, -67, BEAM[1] + 0.02, 4.6), stretch(FAR, -67, SECOND[1] + 0.05, BEAM[0] - 0.05), stretch(FAR, -96, -14.6, SECOND[0] - 0.05), // outside the gates towards Pavilion
      stretch(SLATS.u1, 50, BEAM_C[1] + 0.05, FIELD[0], 0.06), stretch(36, 51, -18.4 + STRIP + 0.02, BEAM_C[0] - 0.05, 0.06)], // towards Pintu C
    beams: [
      [END.u, 50.9, ...BEAM, 0.2], [FAR, -93.5, ...SECOND, 0.2], [STAIR_C.mouth, 51.05, ...BEAM_C, 0.2], [-66.7, 57, HALL_WALL - STRIP, HALL_WALL, 0.012], [-120.9, -75, 4.8, 6.5, 0.012], [way('C').at[0], 52.6, -18.4, -18.4 + STRIP, 0.012], [34.66, 34.95, -18.4 + STRIP, BEAM_C[0], 0.01],
      ...FIELD.map((v) => [SLATS.u1 + 0.02, 51.1, v, v + THIN, 0.01]),
      ...[16.55, -9.7, -21.05].map((u) => [u - 0.13, u + 0.13, BEAM[1], HALL_WALL - STRIP, 0.01]), // slots between two fields of the ceiling
      ...Array.from({ length: 13 }, (_, i) => (i * 2 - 12) * STEP).map((u) => [u - 0.135, u + 0.135, -5, -3.7, 0.01]), // grilles for the air between the slats [M]
    ],
  },
  wall: { color: 0xffffff, lit: 0.78, skirting: 0x17171a, joint: JOINT, smooth: [ // the long walls have no joints but beside their doors
    [-67, 57.2, HALL_WALL - 0.1, HALL_WALL + 0.1], [-89.7, -68.7, -4.5, -3.8], [-99.5, -74.9, 5.8, 6.3], [-123.1, -110.1, -10.7, -8.7],
    [56.9, 67.2, 2.9, 5.7], [53.9, 66, -1.5, -1.2], [65.8, 71.2, -1.5, 3.8], [51, 51.4, -11.9, -3.5], // on the way to Pintu A, and round the ticket machines
  ] },
  // The red wall belongs to whoever draws the platforms: it goes from below up to this ceiling. The bay with the donuts is all drawn by the shop, the
  // side of the stairs of Pintu C by pintuc.js.
  leave: [[HALL_RED[0], UNDER, RED - 0.1, RED + 0.1], [UNDER - 0.1, STAIR_C.mouth - 0.1, RED + 0.1, STAIR_C.side + 0.1], [-65.7, -57.9, -16, SHOP.v + 0.1]],
  gaps: WAYS.map(({ at, half }) => ({ at, half })),
};

const PILLARS = COLUMNS.hall.map((p) => (Array.isArray(p) ? p : [p, COLUMNS.v]));
// The one before the escalators of Pintu C has the list of what lies at each Pintu. [M]
const LISTED = COLUMNS.hall.find((p) => Array.isArray(p) && p[0] < 40);
// Blue screens with the trains: where they hang, and which way somebody walks who reads them. Those at the gates towards Low Yat hang before a column
// on either side of the lanes, turned to who comes through them; the third over the wall beside the other desk. [M]
export const SCREENS = [[33, -3.15, NORTH - 0.19], [32.3, -11.5, SOUTH + 0.26], [-53.6, -8.5, SOUTH]];

// All that leads up from the platforms, for `above` in the room of the station. Its boards hang in the picture of the rooms below ground.
export function* concourse(tools) {
  const t = { ...tools, signs: tools.rooms };
  yield* open(t, hall);
  yield* flights(t);
  for (const w of WAYS) yield* wayUp(t, hall, w);
  stairSide(t, F, R, way('C', 'stairs'));
  for (const [i, [u, v]] of PILLARS.entries()) {
    if (i === 6) yield;
    column({ ...t, b: t.own ?? t.b }, F, R, { u, v, long: COLUMNS.long, wide: COLUMNS.wide, under: v === COLUMNS.v && u > SLATS.u0 && u < SLATS.u1 ? -1 : 0 });
  }
  yield;
  yield* gates(t);
  yield* things(t);
  yield* onWalls(t);
  signs(t);
  smoke(t);
  guiding(t);
}

// ---------- the escalators, the stairs and the lift ----------

function* flights(t) {
  const { comb, rail, plate, deep: body } = ESCALATOR;
  for (const { foot, top, v, low, high, runs } of ESCALATORS) {
    // Their sides, their undersides and the closed spaces below them: under.js
    yield* escalator(t, { foot: [foot, v], top: [top, v], y0: FLOORS[low], y1: FLOORS[high], comb, rail, plate, wide: widthAt(v), runs, through: low === 'lower' ? [FLOORS.upper] : [], bare: true, body, notes: NOTES });
  }
  // Of the stairs between the platforms only the steps. All that is round them: stairs.js
  for (const h of STAIRS.halves) {
    yield* stairs(t, { foot: [h.foot, h.v], top: [h.top, h.v], y0: FLOORS[h.low], y1: FLOORS[h.high], wide: h.wide, steps: h.steps, flights: h.flights, rest: STAIRS.rest, rails: [false, false], front: 0xa5a29b, line: 0x2f2e2d, nose: 0x2f2e2d, shut: false });
  }
  yield;
  yield* sideStair(t, hall.wall);
  liftDoor(t, F, CEILINGS.hall); // on the platforms: ends.js
}

// The door of the lift in the hall.
function liftDoor(t, y, high) {
  const half = (LIFT.u1 - LIFT.u0) / 2, deep = 0.05;
  standing(t, (LIFT.u0 + LIFT.u1) / 2, y, RED, NORTH, (o) => {
    const { b } = o, top = high + 0.05, w = 0.6, h = 2.15;
    b.use(0xf0f0ed, KIND.panel, { lit: LIT });
    b.box(0, deep, 0, top, -half, -w - 0.12, 'XzZ').box(0, deep, 0, top, w + 0.12, half, 'XzZ').box(0, deep, h + 0.12, top, -w - 0.12, w + 0.12, 'Xy');
    b.use(STEEL, KIND.steel, { lit: LIT });
    b.box(deep - 0.04, deep + 0.03, 0, h + 0.12, -w - 0.12, -w, 'XzZ').box(deep - 0.04, deep + 0.03, 0, h + 0.12, w, w + 0.12, 'XzZ').box(deep - 0.04, deep + 0.03, h, h + 0.12, -w, w, 'Xy');
    b.use(0xc4c9cc, KIND.steel, { lit: LIT });
    b.box(deep - 0.05, deep - 0.03, 0, h, -w, -0.005, 'XZ').box(deep - 0.05, deep - 0.03, 0, h, 0.005, w, 'Xz');
    b.use(0x101215, KIND.paint, { lit: 0.5 }).box(deep - 0.06, deep - 0.055, 0, h, -0.02, 0.02, 'X').box(deep, deep + 0.012, h + 0.3, h + 0.46, -0.3, 0.3, 'XyYzZ');
    b.use(0xff5a26, 0, { glow: 0.85 }).box(deep, deep + 0.016, h + 0.35, h + 0.41, -0.04, 0.04, 'X');
    b.use(STEEL, KIND.steel, { lit: LIT }).box(deep, deep + 0.02, 0.95, 1.3, w + 0.35, w + 0.5, 'XyYzZ');
    b.use(0x2fd3ff, 0, { glow: 0.8 }).box(deep + 0.02, deep + 0.026, 1.1, 1.15, w + 0.4, w + 0.45, 'X');
    const z = -w - 0.62, x = deep + 0.012;
    board(o, 'liftSign', [[x, 1.75, z + 0.45], [x, 1.75, z - 0.45], [x, 2.05, z - 0.45], [x, 2.05, z + 0.45]]);
    o.wall(deep, -half, deep, half, -0.3, high);
    for (const k of [-half, half]) o.wall(0, k, deep, k, -0.3, high);
  });
}

// ---------- what stands and hangs in the hall ----------

function* gates(t) {
  for (const row of GATES) yield* gateRow(t, F, row);
  // The yellow signs over the two long rows, for both sides.
  for (const { u, v0, v1 } of GATES.slice(0, 2)) for (const turn of [WEST, EAST]) overGates(t, F, R, { u: u + (turn === WEST ? -0.045 : 0.045), v0, v1, turn });
  yield;
  for (const { fences } of GATES) for (const line of fences) fence(t, F, line);
  yield;
}

// At the far end, on the wall beside the stairs of Pintu E and on the one behind it: what is there, the place of its middle, and how wide it is. [M]
export const ENDING = [
  { name: 'shutter', u: END.u, v: 1.86, w: 2.15 }, { name: 'steel', u: END.u, v: -1.29, w: STEEL_FRAME.w },
  { name: 'door', u: FAR, v: -4.1, w: 0.96 }, { name: 'tea', u: FAR, v: (BAY[0] + BAY[1]) / 2, w: BAY[0] - BAY[1] }, { name: 'lift', u: FAR, v: -13, w: LIFT_WIDE },
].map((e) => ({ ...e, turn: WEST }));
const TEA = ENDING.find((e) => e.name === 'tea');

// The shop with the donuts closes a bay of the hall, from its corner to the slanted wall on the other side.
export const DONUTS = (() => { const u0 = -65.7, [[a, c], [p, q]] = HALL.slice(HALL.findIndex(([u]) => u === -57.9)), u1 = a + ((p - a) * (SHOP.v - c)) / (q - c) + 0.01; return { u: (u0 + u1) / 2, v: SHOP.v, turn: NORTH, w: u1 - u0 }; })();
const KIOSK = { ...onWall(-94, 6), w: 4.4, deep: 2, side: 'goods' };

// The ticket machines: at the Lot 10 gates in a white block that ends in the corner at the shop, behind the Low Yat gates in the wall. [M]
export const TICKETS = [
  { u: -65.7, v: -8.45, turn: WEST, kinds: ['ticket', 'ticket', 'ticket', 'ticket', 'ticket', 'slim'], deep: 2.2, left: 0.46, right: 0.81 },
  { ...onWall(51.2, -7.69), kinds: ['slim', 'panel', 'ticket', 'ticket', 'ticket'], left: 0.785 },
];
// Their blue screens: the middle of those bays, and from the first to the last one.
const screens = ({ kinds, ...row }) => { const n = kinds.filter((kind) => kind === 'ticket').length; return { ...before(row, 0.2, (kinds.length / 2 - kinds.indexOf('ticket') - n / 2) * PITCH), wide: n * PITCH - 0.7, y0: 1.04, y1: 1.4, light: [0.13, 0.29, 0.4] }; };

// What shines in the walls of the hall, for the mirrors in it: the middle of its front, which way it looks, how wide it is, its lower and its upper
// edge over the floor, and its light in red, green and blue. A white wall has about 0.5. [Seen in the film; how bright they are: tried out.]
const before = ({ u, v, turn }, out, along = 0) => ({ u: u + out * Math.cos(turn) - along * Math.sin(turn), v: v + out * Math.sin(turn) + along * Math.cos(turn), turn });
const inShop = (SHOP_OPENING[0] + SHOP_OPENING[1]) / 2;
export const SHINES = [
  { ...before(DONUTS, 0, inShop), wide: SHOP_OPENING[0] - SHOP_OPENING[1], y0: 0.02, y1: 2.12, light: [2.2, 1.6, 0.9] },
  { ...before(DONUTS, 0.15, inShop), wide: 2.6, y0: 2.18, y1: 2.76, light: [2.6, 1.15, 0.1] },
  ...TICKETS.map(screens),
  { u: 7.12, v: HALL_WALL - 0.86, turn: SOUTH, wide: 3.3, y0: 0.5, y1: 1.85, light: [0.9, 1.1, 1.5] },
  { ...before(KIOSK, KIOSK.deep), wide: 4.2, y0: 1, y1: 2.75, light: [1.1, 0.8, 0.55] },
  { ...before(TEA, 0, (TEA_OPENING[0] + TEA_OPENING[1]) / 2), wide: TEA_OPENING[0] - TEA_OPENING[1], y0: 0.1, y1: 2.4, light: [1.2, 1.25, 1.1] },
  { ...before(TEA, 0.15, -0.65), wide: 4.1, y0: 2.45, y1: 3.1, light: [0.8, 0.35, 1.5] },
];

function* things(t) {
  const { b } = t, [{ counter: desk }, { counter: other }] = GATES, long = { v: HALL_WALL, turn: SOUTH }; // the long wall, what stands there looks across the hall
  // The two round desks for questions, and the ticket machines.
  yield* counter(t, F, R, { ...desk, turn: NORTH, name: 'desk' });
  yield* counter(t, F, R, { ...other, turn: SOUTH, name: 'desk' });
  yield* besideDesk(t);
  for (const row of TICKETS) yield* machines(t, F, R, { ...row, signs: true });
  // The white block of those towards Pavilion reaches back to the wall. On its side hangs all that one reads before one buys a ticket.
  fares(t, F, R, { u: TICKETS[0].u + 0.004 - 1.8, v: -4.42, turn: NORTH, w: 3.6, deep: 0.435, rules: 'rules' });
  // In the empty bay of the others stands how one buys one.
  stand(t, { ...before(TICKETS[1], 0.32, PITCH), name: 'howTo', w: 0.8, h: 0.69, y: 1.08, legs: 0.3 });
  yield;
  // Behind them the donuts, with high tables beside the shop.
  yield* shop(t, F, R, DONUTS);
  ledge(t, F, onWall(-57.2, -11.3));
  // Along the long wall inside the gates.
  for (const [name, u, w] of INSIDE) {
    if (name === 'machines') yield* vending(t, F, { u, ...long, kinds: ['ice', 'photo', 'white'] });
    if (name === 'robot') cafe(t, F, R, { u, ...long, w });
    if (name === 'doors') hatch(t, F, R, { u: u + 0.05, ...long });
    if (name === 'totem') totem(t, F, { u, v: HALL_WALL - 0.4, turn: SOUTH, name: 'areaMap', w });
  }
  flag(t, F, { u: -1.05, ...long, names: ['toiletsRight', 'toiletsLeft'] });
  // Before the railing beside the escalator down, for who comes from the other end.
  stand(t, { u: BEGINS - 0.33, v: EDGE - 0.95, turn: WEST, name: 'stand' });
  // Outside the gates: lockers for parcels, a second kiosk, and a blue carpet behind red ropes for whoever wants to show something.
  yield* parcels(t, F, { u: 47.45, ...long, n: 4, name: 'lockers' });
  yield* kiosk(t, F, R, KIOSK);
  yield* ending(t);
  b.use(0x1d4fa6, KIND.cloth, { lit: LIT });
  flat(b, [[-86.4, 3.2], [-81, 3.2], [-81, 5.8], [-86.4, 5.8]].map(([u, v]) => [u, F + 0.012, v]), UP);
  posts(t, F, [[-80.8, 5.6], [-80.8, 3], [-83.7, 3], [-86.6, 3], [-86.6, 5.6]], 0xb3202c, 0x26282c);
  pillar(t, { u: 22.35, v: -8.78, turn: NORTH, name: 'pillar2' });
  for (const i of [0, -2]) { const [u, v] = PILLARS.at(i); bin(t, u - COLUMNS.long / 2 - 0.3, v); }
}

// Before the wall beside the desk at the Lot 10 gates. [M]
function* besideDesk(t) {
  const { b, plain } = t;
  banner(t, F, { u: -53.65, v: -9.08, turn: NORTH, name: 'askUs' });
  banner(t, F, { u: -54.75, v: -9.05, turn: NORTH, w: 0.78, h: 1.95, name: 'firstTime' });
  stand(t, { u: -55.75, v: -8.95, turn: NORTH, name: 'keepToken', w: 0.42, h: 0.64, y: 1.22 });
  // A steel cabinet at the corner, and two posts with a red belt before the door.
  const u0 = -57.15, u1 = -56.15, v0 = -9.35, v1 = -8.85;
  b.use(0x9ba0a4, KIND.steel, { lit: LIT }).box(u0, u1, F, F + 1.15, v0, v1, plain ? 'XYZ' : 'xXYzZ');
  for (const [p, q] of [[[u0, v0], [u0, v1]], [[u1, v0], [u1, v1]], [[u0, v1], [u1, v1]], [[u0, v0], [u1, v0]]]) t.wall(...p, ...q, F - 0.2, F + 1.2);
  posts(t, F, [[-51.05, -7.75], [-50, -7.55]], 0xb3202c);
  yield;
}

// The far end: a closed shop and doors of steel beside the stairs of Pintu E, behind them the shop with the tea and the lift to the street.
function* ending(t) {
  for (const { name, ...place } of ENDING) {
    if (name === 'shutter') shutter(t, F, R, place);
    if (name === 'steel') steelFrame(t, F, R, { ...place, machine: true });
    if (name === 'door') doors(t, F, { ...place, n: 1, color: 0xb9bec2 });
    if (name === 'tea') yield* teaShop(t, F, R, place);
    if (name === 'lift') streetLift(t, F, R, { ...place, sign: 'liftUp', level: 'b1' });
  }
  standee(t, F, { u: END.u - 0.9, v: END.v - 0.62, turn: WEST });
  // The sign for the lift sticks out of the box of Pintu D.
  const u = BACK[0] + 0.6, slope = (BEFORE[1] - BACK[1]) / (BEFORE[0] - BACK[0]);
  flag(t, F, { u, v: BACK[1] + slope * (u - BACK[0]), turn: NORTH + Math.atan(slope), names: ['liftSign', 'liftSign'], y: 2.92, long: 0.94, h: 0.34 });
  yield;
}

// A board on a post, so high that one reads it over the railing, or on two thin legs so far beside its middle. w, h, y: its size and lower edge.
function stand(t, { u, v, turn, name, w = 0.72, h = 0.52, y = 1.08, legs = 0 }) {
  standing(t, u, F, v, turn, (o) => {
    const { b } = o, c = w / 2, e = 0.03, r = legs ? 0.018 : 0.03;
    b.use(legs ? 0xf0f0ed : 0xdfe2e2, legs ? KIND.paint : KIND.steel, { lit: LIT });
    for (const z of legs ? [-legs, legs] : [0]) b.box(-r, r, 0.02, y, z - r, z + r, 'xXzZ');
    b.box(-0.2, 0.2, 0, 0.02, -0.2 - legs, 0.2 + legs, 'xXYzZ').box(-0.02, 0.02, y, y + h, -c, c, 'xXyYzZ');
    board(o, name, [[0.03, y + e, c - e], [0.03, y + e, e - c], [0.03, y + h - e, e - c], [0.03, y + h - e, c - e]]);
    o.wall(0, -0.04 - legs, 0, 0.04 + legs, -0.2, y + h);
    o.wall(0, -c, 0, c, y, y + h);
  });
}

// A slim white pillar with a black head and a black foot that stands out a little.
function pillar(t, { u, v, turn, name }) {
  standing(t, u, F, v, turn, (o) => {
    const { b } = o, d = 0.16, w = 0.2, foot = 0.03, x = d + 0.008;
    b.use(0x17171a, KIND.paint, { lit: LIT }).box(-d - foot, d + foot, 0, 0.21, -w - foot, w + foot, 'xXYzZ').box(-d, d, 2.4, 2.54, -w, w, 'xXYzZ');
    b.use(0xf4f4f1, KIND.paint, { lit: LIT }).box(-d, d, 0.21, 2.4, -w, w, 'xXzZ');
    board(o, name, [[x, 0.81, 0.19], [x, 0.81, -0.19], [x, 2.4, -0.19], [x, 2.4, 0.19]]);
    for (const k of [-1, 1]) { o.wall(k * d, -w, k * d, w, -0.2, 2.54); o.wall(-d, k * w, d, k * w, -0.2, 2.54); }
  });
}

function bin(t, u, v) {
  const { b, plain } = t, r = 0.2, n = plain ? 6 : 12;
  b.use(0xaeb3b6, KIND.steel, { lit: LIT }).tube([u, F, v], [u, F + 0.72, v], r, r, n, false);
  b.use(0x1b1d20, KIND.paint, { lit: LIT }).tube([u, F + 0.72, v], [u, F + 0.78, v], r + 0.01, r + 0.01, n);
  t.wall(u - r, v, u + r, v, F - 0.2, F + 0.8);
  t.wall(u, v - r, u, v + r, F - 0.2, F + 0.8);
}

// ---------- on the walls ----------

// What hangs in frames on the walls of the hall: how wide and high, and its lower edge above the floor.
const FRAMES = { areaMap: [1.1, 1.5, 0.95], rules: [0.5, 0.7, 1.3], exitBoard: [1.25, 1.57, 0.95] };
// Along the long wall inside the gates: [what, where its middle is, how wide it is], all measured in the film. The rest of that wall is empty.
export const INSIDE = [['doors', 25, 3.2], ['machines', 7.12, 3.5], ['robot', 4.4, 1.9], ['areaMap', 2.85, 1.16], ['exitBoard', 1.62, 1.28], ['doors', -0.67, 3.2], ['totem', -16.5, 1.1], ['doors', -23.2, 3.2]];
// Each hangs on the wall that is nearest to its place [u, v].
const HANGS = { rules: [[0.6, 3.8]], ...Object.fromEntries(INSIDE.filter(([name]) => name in FRAMES).map(([name, u]) => [name, [[u, HALL_WALL]]])) };
// Outside the gates it is as in the films: two maps in one case, then smooth empty walls, and flat in them the doors of the staff. What PIECES says
// about a name is drawn there, every other name is a board in a frame.
export const OUTSIDE = [
  // towards Low Yat and Jalan Alor: the long wall, the way to Pintu C, the way to Pintu A and the slanted wall at its end
  ['maps', 41.65, HALL_WALL], ['nearA', 43.12, HALL_WALL], ['rules', 43.85, HALL_WALL], ['plain', 44.99, HALL_WALL],
  ['maps', 40.25, -18.4], ['note', 42.08, -18.4], ['hose', 44.2, -18.4], ['plain', 51.4, -18.4],
  ['escape', 59.8, -1.35], ['call', 60.95, -1.36], ['reader', 61.1, -1.36], ['cream', 62.65, -1.37], ['reader', 63.62, -1.38],
  ['reader', 66.12, -1.18], ['twin', 66.9, -0.42], ['creams', 66.91, -0.41], ['button', 67.82, 0.48], ['hoses', 68.26, 0.91], ['sheets', 69.61, 2.24],
  // towards Lot 10 and Pavilion
  ['staff', -49.35, -9.5], ['window', -51.95, -9.5], ['window', -55.1, -9.45], // beside the desk
  ['maps', -60.6, HALL_WALL], ['doors', -64.7, HALL_WALL], ['leaf', -98.3, -12.75],
  ['maps', -108.9, 6.3], ['sheets', -111.05, 6.3], ['nearE', -112.4, 6.3], ['hose', -113.65, 6.3], ['note', -115.6, 6.3], ['nearD', -109.4, -15],
];
const RED_PAINT = 0xc4201a, near = (name) => (t, place) => plateOn(t, { ...place, y: 1.68, w: 0.54, h: 0.6, name });
const PIECES = {
  doors: (t, place) => hatch(t, F, R, place), hose: (t, place) => hatch(t, F, R, { ...place, w: 1.6, h: 1.65, button: 1 }),
  leaf: (t, place) => leaf(t, F, place), plain: (t, place) => leaf(t, F, { ...place, w: 1.27, h: 2.49, plates: [[0, 0.6, 1.6, 1.72]], locks: true }),
  cream: (t, place) => leaf(t, F, { ...place, w: 1.04, h: 2.49, color: 0xe9e3d2, plates: [[0.14, 0.34, 1.55, 1.67]] }),
  creams: (t, place) => leaf(t, F, { ...place, w: 1.86, h: 2.49, n: 2, color: 0xe9e3d2, plates: [[-0.45, 0.5, 1.49, 1.59], [-0.45, 0.32, 1.35, 1.45]] }),
  staff: (t, place) => leaf(t, F, { ...place, w: 0.95, h: 2.7, color: 0xe9e3d2, plates: [[0.08, 0.34, 1.52, 1.62]] }), window: (t, place) => darkPane(t, F, place),
  escape: (t, place) => escape(t, F, R, place), maps: (t, place) => maps(t, F, R, { ...place, names: ['cityMap', 'streetMap'] }),
  sheets: (t, place) => sheets(t, F, { ...place, w: 1.77, h: 1.55, y: 0.9 }), note: (t, place) => note(t, F, place), nearA: near('nearA'), nearD: near('nearD'), nearE: near('nearE'),
  button: (t, place) => gadget(t, F, { ...place, y: 1.32, w: 0.24, h: 0.23, color: RED_PAINT, mark: 0xf4f4f1 }),
  call: (t, place) => gadget(t, F, { ...place, y: 1.65, w: 0.15, h: 0.12, color: 0x1f9a55, mark: 0xf4f4f1 }),
  reader: (t, place) => gadget(t, F, { ...place, y: 1.38, w: 0.09, h: 0.13, color: 0x1b1d20, mark: 0x4a4e54 }),
  // Two red cabinets that stick out, and a bell over them.
  hoses(t, place) {
    gadget(t, F, { ...place, y: 1.17, w: 0.5, h: 0.52, deep: 0.15, color: RED_PAINT, name: 'hoseReel' });
    gadget(t, F, { ...place, y: 0.77, w: 0.54, h: 0.33, deep: 0.15, color: RED_PAINT, mark: 0xf4f4f1 });
    gadget(t, F, { ...place, y: 2.15, w: 0.14, h: 0.14, deep: 0.05, color: RED_PAINT, mark: 0x8f1512 });
  },
  // Over the doors to the stairs two lamps for when the light goes out.
  twin: (t, place) => gadget(t, F, { ...place, y: 2.74, w: 0.4, h: 0.16, deep: 0.1, color: 0x26282c, mark: 0xdfe6ea }),
};

function* onWalls(t) {
  const put = (name, place) => {
    if (PIECES[name]) return PIECES[name](t, place);
    const [w, h, y] = FRAMES[name];
    frame(t, F, { ...place, w, h, y, name });
  };
  const all = [...Object.entries(HANGS).flatMap(([name, places]) => places.map((place) => [name, ...place])), ...OUTSIDE];
  for (const [i, [name, u, v]] of all.entries()) {
    put(name, onWall(u, v));
    if (i % 6 === 5) yield;
  }
  yield;
  doors(t, F, onWall(-24.6, RED));
  yield;
  // Between the stair behind the gates and the lift.
  doors(t, F, { ...onWall(-35.2, -13.1), n: 1, color: 0xd9d2c2 });
  // The lift to the street, in the corner beside the ticket machines behind the Low Yat gates.
  streetLift(t, F, R, { ...onWall(52.6, -13.75), side: 1, sign: 'liftUp', level: 'b1' });
  // On the column before those.
  plateOn(t, { u: PILLARS.at(-2)[0] - COLUMNS.long / 2 - 0.03, v: PILLARS.at(-2)[1], turn: EAST, y: 1.55, w: 0.42, h: 0.7, name: 'keepToken' });
  frame(t, F, { u: LISTED[0], v: LISTED[1] + COLUMNS.wide / 2 + 0.004, turn: NORTH, w: 1.25, h: 1.57, y: 0.72, name: 'directory' });
  flag(t, F, { u: 23.35, v: COLUMNS.v - COLUMNS.wide / 2, turn: SOUTH, names: ['blank', 'liftFlag'], y: 2.55, long: 0.48, h: 0.3 });
  // The toilets, and the notice on the column opposite.
  const { door, v } = TOILETS;
  doors(t, F, { u: door, v, turn: NORTH, n: 1, color: 0xb9bec2 });
  plateOn(t, { u: door - 1.1, v, turn: NORTH, y: 1.45, w: 0.4, h: 0.56, name: 'toiletNote' });
  plateOn(t, { u: door - 3.4, v, turn: NORTH, y: 2, w: 0.5, h: 0.25, name: 'toiletDark' });
  plateOn(t, { u: COLUMNS.long / 2 + 0.03, v: COLUMNS.v, turn: WEST, y: 1.5, w: 0.4, h: 0.56, name: 'toiletNote' });
}

// A thin plate on a wall.
function plateOn(t, { u, v, turn, y, w, h, name }) {
  standing(t, u, F, v, turn, (o) => {
    const x = 0.024, c = w / 2;
    o.b.use(0x2b2e32, KIND.paint, { lit: LIT }).box(0, x - 0.008, y, y + h, -c, c, 'XYyzZ');
    board(o, name, [[x, y, c], [x, y, -c], [x, y + h, -c], [x, y + h, c]]);
  });
}

// The place on the walls of the hall that is nearest to u, v, and which way the wall looks there.
function onWall(u, v) {
  let best = null, near = Infinity;
  HALL.forEach(([a, c], i) => {
    const [p, q] = HALL[(i + 1) % HALL.length], l = Math.hypot(p - a, q - c), d = [(p - a) / l, (q - c) / l], s = Math.min(l, Math.max(0, (u - a) * d[0] + (v - c) * d[1]));
    const at = [a + d[0] * s, c + d[1] * s], far = Math.hypot(at[0] - u, at[1] - v);
    if (far < near) [near, best] = [far, { u: at[0], v: at[1], turn: Math.atan2(d[0], -d[1]) }];
  });
  return best;
}

// The green lamps KELUAR under the ceiling, inside the gates two to be seen along the hall and two across it, the first one before the escalators of Pintu C.
const LAMPS = [[35.6, -14.6, EAST], [15.8, -0.35, WEST], [0.5, -4.74, SOUTH], [-34.1, -0.22, WEST], [-33.2, -4.95, SOUTH], [-69.6, 1.9, WEST], [-98.2, -3.7, WEST], [-119.7, 3.3, WEST], [49.5, 0.2, WEST], [60.8, -0.95, WEST], [67.1, 1.1, WEST]];
function signs(t) {
  for (const { at: [u, v], on = 'hall', walks: turn, w, ahead, behind, ...sign } of SIGNS) hanging(t, FLOORS[on], FLOORS[on] + CEILINGS[on], { u, v, turn, w, h: high(sign), front: ahead, back: behind });
  // Small ones: where the toilets are, and the blue screens.
  hanging(t, F, R, { u: -1.9, v: -3, turn: EAST, w: 0.75, h: 0.3, front: 'toiletSign', back: 'toiletSign' });
  for (const [u, v, turn] of SCREENS) hanging(t, F, R, { u, v, turn, w: 0.89, h: 0.56, front: 'screen' });
  for (const [u, v, turn] of LAMPS) exitLamp(t, F, R, { u, v, turn });
}

// Panes under the ceiling hold back the smoke of a fire, from the beam over the columns to the long wall, and one over the railing beside the stairs of Pintu C.
const PANES = [...[-59.3, 41.9].map((u) => [[u, COLUMNS.v + 0.45], [u, HALL_WALL - 0.3]]), [[17.6, -9.25], [STAIR_C.mouth - 0.1, -9.25]]];
function smoke(t) {
  const { b, g, plain } = t, low = F + 2.72;
  for (const [[u0, v0], [u1, v1]] of PANES) {
    g.use(GLASS, KIND.glass, { glow: 0.03, lit: LIT }).face([[u0, low, v0], [u1, low, v1], [u1, R, v1], [u0, R, v0]]);
    b.use(STEEL, KIND.steel, { lit: LIT }).beam([u0, low - 0.015, v0], [u1, low - 0.015, v1], 0.03, 0.03);
    for (let k = 1; k < 5 && !plain; k++) { const [u, v] = [u0 + ((u1 - u0) * k) / 5, v0 + ((v1 - v0) * k) / 5]; b.box(u - 0.012, u + 0.012, low, R, v - 0.012, v + 0.012, 'xXzZ'); }
  }
}

// Strips with grooves in the floor lead people who cannot see: along the hall, through the wide lanes of the gates, and to the ways up. [M]
// Outside the gates towards Pavilion the strip runs beside the wall, 1.4 m from it, and as straight on to the far end.
const [east, , west] = GATES.map(({ aisles }) => aisles[0]), beside = (u) => [u, -3.4 - 0.0208 * (u + 50.5)], FAR_TURN = -107.5, MAP_TURN = 43.23;
export const STRIPS = [
  [[-108.8, -12.5], [FAR_TURN, -12.5], beside(FAR_TURN), beside(-46.4), [-46.4, east], [-38.8, east], [-38.8, GUIDE.hall], // Pintu D, and through the gates
    [18.4, GUIDE.hall], [18.4, west], [35.2, west], [35.2, HALL_WALL - 0.96], [MAP_TURN, HALL_WALL - 0.96], [MAP_TURN, -11.5], [STAIR_C.mouth + 0.5, -11.5]], // through the others, the stairs of Pintu C
  [beside(FAR_TURN), [FAR_TURN, 4.9], [-119.5, 4.9]], // E
  [beside(-71.2), [-71.2, 7.6]], // F
  [[71.2, 6], [67.2, 6]], // before Pintu A only this one, across the way
  [[MAP_TURN, -11.5], [48.1, -11.5], [49.8, -13.3], [51.95, -12.75], [51.95, -14.5]], // the lift to the street
  [[-31.4, GUIDE.hall], [-31.4, RED + 0.6]], // the lift to the platforms
];
function guiding(t) {
  strips(t, F, STRIPS, { wide: GUIDE.wide, lit: LIT });
  // Before the first step of the stair behind the gates dots lie side by side.
  const { b } = t, { at, top, wide } = SIDE_STAIR.flights.at(-1), c = wide / 2 - 0.07;
  flat(b, [[at - c, top + 0.2], [at + c, top + 0.2], [at + c, top + 0.56], [at - c, top + 0.56]].map(([p, q]) => [p, F + 0.004, q]), UP);
}
