// What the garage remembers about each car, see dev/carmarks.js. Run: node --test tests/carmarks.test.js

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { asText, clean, openMarks } from '../dev/carmarks.js';

const ids = ['saga', 'myvi', 'viva'], wait = (ms = 0) => new Promise((go) => setTimeout(go, ms)), quiet = () => {};
// localStorage
const shelf = (start = {}) => { const kept = new Map(Object.entries(start)); return { kept, getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v) }; };
// The storage of a page on claude.ai, as its rules describe it: snapshots are frozen, a write takes a while, and one's own writes come back.
function cloud(start = {}, { slow = 1, fail = null } = {}) {
  const docs = new Map(Object.entries(start)), log = [], calls = { now: new Map(), most: 0 };
  let listener = null, refuse = fail;
  const snap = (fromCache = false) => ({ docs: [...docs].map(([id, body]) => ({ id, exists: true, data: () => Object.freeze(structuredClone(body)) })), metadata: { fromCache, hasPendingWrites: false } });
  const doc = (id) => {
    const go = async (what, run) => {
      const n = (calls.now.get(id) ?? 0) + 1;
      calls.now.set(id, n);
      calls.most = Math.max(calls.most, n);
      await wait(slow);
      calls.now.set(id, n - 1);
      if (refuse) throw { code: refuse, message: 'no' };
      log.push([what, id]);
      run();
      listener?.(snap());
    };
    return { set: (body) => go('set', () => docs.set(id, structuredClone(body))), delete: () => go('delete', () => docs.delete(id)) };
  };
  const db = { collection: (name) => { assert.equal(name, 'checks'); return { doc, onSnapshot: (next) => { listener = next; } }; } };
  return { docs, log, calls, use: async (name) => (name === 'db' ? db : null), answer: (fromCache) => listener(snap(fromCache)), refuse: (code) => { refuse = code; } };
}
const wrong = { verdict: 'wrong', parts: ['Lamps'], note: 'too small' };

test('without claude.ai the marks stay in this browser', () => {
  const store = shelf(), seen = [], marks = openMarks({ ids, shelf: store, claude: undefined, changed: (id) => seen.push(id) });
  assert.equal(marks.state, 'here');
  marks.set('saga', wrong);
  assert.ok(seen.includes('saga'));
  const later = openMarks({ ids, shelf: store, claude: undefined, changed: quiet });
  assert.equal(later.get('saga').note, 'too small');
  assert.equal(later.get('myvi'), null);
  later.set('saga', null);
  assert.equal(openMarks({ ids, shelf: store, claude: undefined, changed: quiet }).get('saga'), null);
});

test('a browser that keeps nothing, or something broken, does no harm', () => {
  for (const store of [null, shelf({ 'klang-valley-3d-cars': '{oops' }), shelf({ 'klang-valley-3d-cars': '{"marks":{"saga":{"verdict":"maybe"}},"unsent":["nobody"]}' }), { getItem() { throw new Error('no'); }, setItem() { throw new Error('no'); } }]) {
    const marks = openMarks({ ids, shelf: store, claude: undefined, changed: quiet });
    assert.equal(marks.get('saga'), null);
    marks.set('saga', { verdict: 'right' });
    assert.equal(marks.get('saga').verdict, 'right');
  }
});

test('on claude.ai a mark goes into the storage, and what lies there is shown', async () => {
  const far = cloud({ myvi: { verdict: 'right', parts: [], note: '', seen: '', at: 'x' } }), marks = openMarks({ ids, shelf: shelf(), claude: far, changed: quiet });
  assert.equal(marks.state, 'waiting');
  await wait();
  far.answer();
  assert.equal(marks.state, 'saved');
  assert.equal(marks.get('myvi').verdict, 'right');
  marks.set('saga', wrong);
  assert.equal(marks.state, 'saving');
  await wait(20);
  assert.equal(marks.state, 'saved');
  assert.deepEqual([far.docs.get('saga').verdict, far.docs.get('saga').parts, far.docs.get('saga').note], ['wrong', ['Lamps'], 'too small']);
  marks.set('saga', null);
  await wait(20);
  assert.ok(!far.docs.has('saga'));
});

test('what is said before the storage answers is sent afterwards, and nothing is written before', async () => {
  const far = cloud({ saga: { verdict: 'right', parts: [], note: '', seen: '', at: 'old' }, viva: { verdict: 'right', parts: [], note: '', seen: '', at: 'old' } });
  const marks = openMarks({ ids, shelf: shelf(), claude: far, changed: quiet });
  marks.set('saga', wrong);
  await wait(10);
  far.answer(true); // a copy from an earlier visit
  await wait(10);
  assert.deepEqual(far.log, []);
  assert.equal(marks.get('viva').verdict, 'right');
  far.answer();
  await wait(20);
  assert.deepEqual(far.log, [['set', 'saga']]);
  assert.equal(marks.get('saga').verdict, 'wrong');
  assert.equal(far.docs.get('saga').note, 'too small');
});

test('what is said while there is no storage is sent on the day it is back', async () => {
  const store = shelf(), away = openMarks({ ids, shelf: store, claude: { use: async () => null }, changed: quiet });
  await wait();
  away.set('saga', wrong);
  assert.equal(away.state, 'here');
  const far = cloud({ viva: { verdict: 'right', parts: [], note: '', seen: '', at: 'x' } }), back = openMarks({ ids, shelf: store, claude: far, changed: quiet });
  await wait();
  far.answer();
  await wait(20);
  assert.equal(back.get('saga').note, 'too small');
  assert.equal(far.docs.get('saga').note, 'too small');
  assert.equal(back.get('viva').verdict, 'right');
});

test('fast typing makes one write at a time, and the last word is kept', async () => {
  // One write takes longer than all the typing, also on Windows, where the shortest wait is 16 ms.
  const far = cloud({}, { slow: 150 }), marks = openMarks({ ids, shelf: shelf(), claude: far, changed: quiet });
  await wait();
  far.answer();
  for (const note of ['t', 'to', 'too', 'too s', 'too small']) { marks.set('saga', { ...wrong, note }); await wait(1); }
  for (let i = 0; i < 40 && !(marks.state === 'saved' && far.docs.get('saga')?.note === 'too small'); i++) await wait(50);
  assert.equal(far.docs.get('saga').note, 'too small');
  assert.equal(far.calls.most, 1);
  assert.ok(far.log.length < 5, `${far.log.length} writes`);
  assert.equal(marks.state, 'saved');
});

test('a refused write is told, kept in the browser, and sent when asked again', async () => {
  const far = cloud({}, { fail: 'quota_exceeded' }), store = shelf(), marks = openMarks({ ids, shelf: store, claude: far, changed: quiet });
  await wait();
  far.answer();
  marks.set('saga', wrong);
  await wait(20);
  assert.equal(marks.state, 'failed');
  assert.equal(marks.get('saga').note, 'too small');
  // The page is closed and opened again: the mark is still waiting to be sent
  far.refuse(null);
  const later = openMarks({ ids, shelf: store, claude: far, changed: quiet });
  await wait();
  far.answer();
  await wait(20);
  assert.equal(far.docs.get('saga').note, 'too small');
  assert.equal(later.state, 'saved');
  marks.again();
  await wait(20);
  assert.equal(marks.state, 'saved');
});

test('a storage that does not answer in time is told', async () => {
  const marks = openMarks({ ids, shelf: shelf(), claude: cloud(), changed: quiet, patience: 15 });
  await wait(40);
  assert.equal(marks.state, 'failed');
  const none = openMarks({ ids, shelf: shelf(), claude: { use: async () => null }, changed: quiet });
  await wait();
  assert.equal(none.state, 'here');
});

test('marks from elsewhere are only taken when they are marks', () => {
  assert.equal(clean({ verdict: 'yes' }), null);
  assert.equal(clean('right'), null);
  assert.deepEqual(clean({ verdict: 'wrong', parts: ['a', 3, null], note: 5, more: 1 }), { verdict: 'wrong', parts: ['a'], note: '', seen: '', at: '' });
});

test('the list as text', () => {
  const said = { saga: { verdict: 'right', parts: [], note: '' }, myvi: { verdict: 'wrong', parts: ['Lamps', 'Back'], note: 'too small' } };
  assert.equal(asText([['saga', 'Proton Saga'], ['myvi', 'Perodua Myvi'], ['viva', 'Perodua Viva']], (id) => said[id]), 'Vehicle check: 1 right, 1 wrong, 1 not checked\nWrong:\n- Perodua Myvi: Lamps, Back. too small\nRight: Proton Saga\nNot checked: Perodua Viva');
});
