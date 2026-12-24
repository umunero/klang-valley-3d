// The voice in trains and stations: who speaks first, and when is it over?
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setFlagsFromString } from 'node:v8';
import { runInNewContext } from 'node:vm';
import { Announcer } from '../src/core/sounds/announce.js';

globalThis.SpeechSynthesisUtterance ??= class {
  constructor(text) {
    this.text = text;
  }
};
const words = { ms: 'Stesen berikutnya, Pasar Seni.', en: 'Next station, Pasar Seni.' };

// A browser with voices for these languages. It only notes what it is asked to say.
const browser = (...langs) => ({
  said: [],
  getVoices: () => langs.map((lang) => ({ lang })),
  speak(u) {
    this.said.push(u);
  },
});

test('Malay comes first, and is left out when no voice can read it', () => {
  const both = browser('en-GB', 'ms-MY'), english = browser('en-US');
  new Announcer(both).announce(words);
  new Announcer(english).announce(words);
  assert.deepEqual(both.said.map((u) => u.text), [words.ms, words.en]);
  assert.deepEqual(english.said.map((u) => u.text), [words.en]);
});

test('it is over right after the last sentence, or after a while when the browser says nothing', () => {
  const speech = browser('en-GB', 'ms-MY'), a = new Announcer(speech);
  a.announce(words);
  a.update(3);
  assert.equal(a.busy, true);
  speech.said[1].onend();
  a.update(0.31);
  assert.equal(a.busy, false);
  a.announce(words);
  a.update(5);
  assert.equal(a.busy, true);
  a.update(5);
  assert.equal(a.busy, false);
});

test('the sentences are kept while they are spoken', async () => {
  // An iPhone does not hold on to them. Once they are swept away, it can no longer say that they have ended.
  const heard = [], speech = { ...browser('en-GB', 'ms-MY'), speak: (u) => heard.push(new WeakRef(u)) }, a = new Announcer(speech);
  a.announce(words);
  await new Promise((r) => setTimeout(r, 0));
  setFlagsFromString('--expose-gc');
  runInNewContext('gc')();
  assert.deepEqual(heard.map((u) => u.deref()?.text), [words.ms, words.en]);
  heard[1].deref().onend();
  a.update(0.31);
  assert.equal(a.busy, false);
});

test('the silent first word waits for a real touch', () => {
  const touch = { isActive: false }, speech = browser('en-GB'), a = new Announcer(speech);
  Object.defineProperty(globalThis.navigator, 'userActivation', { configurable: true, value: touch });
  a.prime();
  assert.equal(speech.said.length, 0);
  touch.isActive = true;
  a.prime();
  a.prime();
  assert.deepEqual(speech.said.map((u) => u.volume), [0]);
  delete globalThis.navigator.userActivation;
});
