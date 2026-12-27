// The number plates: every Saga, Kancil, Wira and Myvi carries the plate of the very first car of its model. Where they are from: docs/handover/wira.md, and
// docs/handover/myvi.md for that of the Myvi.
// Run: node --test tests/carplates.test.js

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CAR_GLSL, FIRST_PLATES, MODEL_IDS } from '../src/life/carshapes.js';
import { platesOf } from './carlook.js';

const FIRST = { saga: 'PROTON 1', kancil: '1st Kancil', wira: 'WIRA 1.6XLi', myvi: 'Myvi' };

test('every Saga, Kancil, Wira and Myvi carries the plate of the first one, all other vehicles have numbers of their own', () => {
  for (const id of MODEL_IDS) assert.deepEqual([...platesOf(id)], [FIRST_PLATES.indexOf(FIRST[id]) + 1], id);
  for (const id in FIRST) assert.ok(MODEL_IDS.includes(id) && FIRST_PLATES.includes(FIRST[id]), id);
});

// The letters are painted by the graphics chip. Here its numbers are read in the same way as it does: rows of dots from the top, two numbers for each row.
test('the letters on them', () => {
  const COLUMNS = 50, HALF = COLUMNS / 2, [, list = ''] = CAR_GLSL.match(/const int FIRST\[\d+\] = int\[\d+\]\(([^)]*)\)/) ?? [], numbers = list.split(',').map(Number);
  assert.equal(numbers.length, FIRST_PLATES.length * 5 * 2);
  const read = (text) => {
    const n = FIRST_PLATES.indexOf(text), rows = Array.from({ length: 5 }, (_, y) => Array.from({ length: COLUMNS }, (_, x) => ((numbers[(n * 5 + y) * 2 + Math.floor(x / HALF)] >> (x % HALF)) & 1 ? '#' : '.')).join(''));
    // In the middle of the plate: as much room on the left as on the right
    const free = (line) => (line.includes('#') ? line.indexOf('#') : COLUMNS), left = Math.min(...rows.map(free)), right = Math.min(...rows.map((r) => free([...r].reverse().join(''))));
    assert.ok(Math.abs(left - right) <= 1, `${text}: ${left} dots on the left, ${right} on the right`);
    return rows.map((r) => r.slice(left, COLUMNS - right));
  };
  assert.deepEqual(read('PROTON 1'), [
    '####..####...###..#####..###..#...#....#.',
    '#...#.#...#.#...#...#...#...#.##..#...##.',
    '####..####..#...#...#...#...#.#.#.#....#.',
    '#.....#..#..#...#...#...#...#.#..##....#.',
    '#.....#...#..###....#....###..#...#...###',
  ]);
  assert.deepEqual(read('1st Kancil'), [
    '.#........#.....#..#................#.#',
    '##...####.###...#.#...###.###...###...#',
    '.#...##...#.....##......#.#..#.#....#.#',
    '.#....##..#.....#.#..####.#..#.#....#.#',
    '###.####..##....#..#.#.##.#..#..###.#.#',
  ]);
  assert.deepEqual(read('WIRA 1.6XLi'), [
    '#...#.###.####...###.....#.....###..#...#.#.....#',
    '#...#..#..#...#.#...#...##....#......#.#..#......',
    '#.#.#..#..####..#####....#....####....#...#.....#',
    '##.##..#..#..#..#...#....#....#...#..#.#..#.....#',
    '#...#.###.#...#.#...#...###.#..###..#...#.#####.#',
  ]);
  assert.deepEqual(read('Myvi'), [
    '#...#............#',
    '##.##.#..#.#...#..',
    '#.#.#..###.#...#.#',
    '#...#....#..#.#..#',
    '#...#.###....#...#',
  ]);
});
