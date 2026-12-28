// Notices about real trains: the file that the site shows is right, and each trip gets only those that it runs into.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import zlib from 'node:zlib';
import { Network } from '../src/transit/network.js';
import { codesOf, current, timeOf, timeText, touches, wrongWith } from '../src/transit/notices.js';

const network = new Network(JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL('../public/data/transit.bin', import.meta.url)))));
const lines = codesOf(network);
const good = { kind: 'official', what: 'maintenance', line: 'KJ', stations: ['KJ10', 'KJ15'], text: 'No trains here.', from: '2027-01-03 23:00', to: '2027-01-04 05:00', link: 'https://example.com/a' };
const report = { kind: 'report', what: 'down', line: 'AG', text: 'It stands still.', from: '2027-01-03 08:15' };
const at = (text) => timeOf(text);
const shown = (list, time) => current({ notices: list }, at(time), { lines }).length;

test('public/notices.json is right', () => {
  const file = JSON.parse(fs.readFileSync(new URL('../public/notices.json', import.meta.url), 'utf8'));
  assert.ok(Array.isArray(file.notices), 'it needs a list "notices"');
  file.notices.forEach((n, i) => assert.equal(wrongWith(n, lines), '', `notice ${i + 1}`));
});

test('the example in docs/notices.md is right', () => {
  const text = fs.readFileSync(new URL('../docs/notices.md', import.meta.url), 'utf8');
  for (const n of JSON.parse(/```json\n([\s\S]*?)```/.exec(text)[1]).notices) assert.equal(wrongWith(n, lines), '');
});

test('times are those of Malaysia', () => {
  assert.equal(at('2027-01-03 23:00'), Date.UTC(2027, 0, 3, 15));
  assert.equal(timeText(at('2027-01-03 23:05')), '3 Jan, 23:05');
  for (const bad of ['', undefined, '2027-02-30 10:00', '2027-01-03 24:00', '2027-01-03 10:60', '3 Jan']) assert.equal(at(bad), null, String(bad));
});

test('what is wrong is not shown, the others are', () => {
  for (const change of [{ kind: 'toString' }, { what: 'x' }, { line: 'KTM' }, { text: ' ' }, { from: 'now' }, { to: '2027-01-03 22:00' }, { link: undefined }, { link: 'javascript:alert(1)' }, { stations: ['AG1'] }, { stations: [] }]) {
    assert.notEqual(wrongWith({ ...good, ...change }, lines), '', JSON.stringify(change));
  }
  const told = [];
  assert.equal(current({ notices: [null, { ...good, line: 'KTM' }, good] }, at(good.from), { lines, tell: (t) => told.push(t) }).length, 1);
  assert.equal(told.length, 2);
  for (const file of [null, {}, { notices: 'no' }]) assert.deepEqual(current(file, 0), []);
});

test('a notice comes and goes by itself', () => {
  assert.deepEqual(['2026-12-27 22:59', '2026-12-27 23:00', '2027-01-04 04:59', '2027-01-04 05:00'].map((t) => shown([good], t)), [0, 1, 1, 0]);
  assert.deepEqual(['2027-01-03 08:14', '2027-01-03 08:15', '2027-01-03 10:14', '2027-01-03 10:15'].map((t) => shown([report], t)), [0, 1, 1, 0]);
  assert.deepEqual(['2027-01-04 22:59', '2027-01-04 23:00'].map((t) => shown([{ ...good, to: undefined }], t)), [1, 0]);
  assert.deepEqual(current({ notices: [{ ...report, from: good.from }, good] }, at(good.from), { lines }).map((n) => n.kind), ['official', 'report']);
});

test('only trips that use the part of the line get the notice', () => {
  const trip = (from, to, id = 'KJ', any) => {
    const line = network.lines.find((l) => l.id === id), list = line.stops[0].map((q) => q.station), codes = list.map((s) => s.codes[id]);
    let part = list.slice(Math.min(codes.indexOf(from), codes.indexOf(to)), Math.max(codes.indexOf(from), codes.indexOf(to)) + 1);
    if (codes.indexOf(from) > codes.indexOf(to)) part = part.reverse();
    assert.ok(part.length > 1);
    return { legs: [{ kind: 'walk' }, { kind: 'ride', line: line.index, stations: part.map((s) => s.id), any }] };
  };
  const hit = (n, r) => touches({ ...good, ...n }, r, network, lines);
  assert.ok(hit({}, trip('KJ12', 'KJ13')) && hit({}, trip('KJ1', 'KJ37')) && hit({}, trip('KJ37', 'KJ14')), 'through it');
  assert.ok(hit({ stations: ['KJ15', 'KJ10'] }, trip('KJ12', 'KJ13')), 'written the other way round');
  assert.ok(!hit({}, trip('KJ20', 'KJ15')) && !hit({}, trip('KJ1', 'KJ5')), 'up to it, or far away');
  assert.ok(hit({ stations: undefined }, trip('KJ1', 'KJ2')), 'the whole line');
  assert.ok(!hit({}, trip('AG18', 'AG10', 'AG')), 'another line');
  assert.ok(hit({ what: 'closed', stations: ['KJ15'] }, trip('KJ20', 'KJ15')), 'one closed station');
  assert.ok(!hit({ what: 'lift', stations: ['KJ15'] }, trip('KJ20', 'KJ10')) && hit({ what: 'lift', stations: ['KJ15'] }, trip('KJ20', 'KJ15')), 'a lift matters only where one gets off');
  // Where either of two lines will do, a notice for one of them counts.
  const [ag, sp] = ['AG', 'SP'].map((id) => network.lines.find((l) => l.id === id).index), either = trip('AG1', 'AG7', 'AG', [{ line: ag }, { line: sp }]);
  assert.ok(hit({ line: 'SP', stations: undefined }, either) && hit({ line: 'AG', stations: undefined }, either));
  assert.ok(!touches(good, { legs: [{ kind: 'walk' }] }, network), 'on foot');
});
