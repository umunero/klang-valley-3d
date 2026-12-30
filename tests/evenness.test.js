// "Check this device": does it judge the pictures fairly, and does it name browsers right?
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { arrivals, describe, judge, Pictures, seen, stoodStill, verdict } from '../src/core/evenness.js';

const same = (ms, n = 240) => Array(n).fill(ms);

test('even pictures count as even at every speed', () => {
  for (const ms of [8.3, 16.7, 33.3, 50]) {
    const r = judge(same(ms));
    assert.equal(r.even, 1);
    assert.ok(Math.abs(r.rate - 1000 / ms) < 0.1);
    assert.ok(Math.abs(r.longest - ms) < 0.01);
  }
});

test('late pictures make it uneven', () => {
  const r = judge([...same(16.7, 180), ...same(33.3, 60)]);
  assert.equal(r.even, 0.75);
  assert.ok(r.rate > 45 && r.rate < 50);
  assert.ok(Math.abs(r.longest - 33.3) < 0.01);
});

test('no pictures at all is not smooth', () => {
  assert.equal(judge([]).rate, 0);
  const all = verdict([judge([]), judge([900, 1200])]);
  assert.equal(all.good, false);
  assert.equal(all.slow, true);
  assert.equal(verdict([]).slow, true);
});

test('the words fit the numbers', () => {
  const say = (...ms) => verdict(ms.map((m) => judge(same(m)))).text;
  assert.equal(say(16.7, 16.7, 16.7, 20), 'Very smooth on this device');
  assert.equal(say(33.3, 33.3, 33.3, 16.7), 'Smooth on this device');
  assert.equal(say(50, 50, 50, 33.3), 'Not quite smooth on this device');
  assert.equal(say(70, 70, 70), 'Too slow on this device');
  // Fast on average, but every third picture is late: that is not very smooth.
  const jumpy = judge(Array.from({ length: 240 }, (_, i) => (i % 3 ? 16.7 : 33.3)));
  assert.notEqual(verdict([jumpy, jumpy]).text, 'Very smooth on this device');
  assert.equal(verdict([jumpy, jumpy]).good, false);
});

test('the longest wait on arriving is kept apart from the pictures that count', () => {
  const p = new Pictures(1000);
  for (const [now, settled] of [[1016], [1033], [3500, true], [3517, true], [4017, true]]) p.add(now, settled);
  assert.deepEqual([p.since, p.still], [1033, 2467]); // it began before they counted
  assert.deepEqual(p.gaps, [17, 500]);
});

test('says how one arrived', () => {
  const parts = [{ name: 'KLCC park', dark: 4210, still: 3101 }, { name: 'Bukit Bintang', dark: 2960, still: 74, met: [] }];
  assert.equal(arrivals(parts), 'KLCC park 4.2 s dark and 3.1 s still, Bukit Bintang 3.0 s dark and 0.1 s still');
  assert.equal(arrivals([{ ...parts[0], met: ['rich-fleet', 'glass-fleet'] }]), 'KLCC park 4.2 s dark and 3.1 s still (new: rich-fleet, glass-fleet)');
  assert.equal(stoodStill(parts), 'KLCC park 3.1 s');
  assert.equal(stoodStill(parts.slice(1)), '');
  // The light version has only the map, and nobody arrives anywhere.
  const map = [{ name: 'Map', ...judge(same(16.7)) }];
  assert.deepEqual([arrivals(map), stoodStill(map)], ['', '']);
});

test('names browsers and systems', () => {
  const list = [
    ['Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1', 5, 'Safari 18.5', 'iPhone, iOS 18.5'],
    ['Mozilla/5.0 (iPhone; CPU iPhone OS 17_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/130.0.6723.90 Mobile/15E148 Safari/604.1', 5, 'Chrome 130', 'iPhone, iOS 17.2'],
    ['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15', 5, 'Safari 18.1', 'iPad'],
    ['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15', 0, 'Safari 18.1', 'Mac 10.15.7'],
    ['Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Mobile Safari/537.36', 5, 'Chrome 159', 'Android 10'],
    ['Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/28.0 Chrome/130.0.0.0 Mobile Safari/537.36', 5, 'Samsung Internet 28.0', 'Android 10'],
    ['Mozilla/5.0 (Android 15; Mobile; rv:140.0) Gecko/140.0 Firefox/140.0', 5, 'Firefox 140.0', 'Android 15'],
    ['Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36 Edg/159.0.0.0', 0, 'Edge 159', 'Windows 10.0'],
    ['Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36', 0, 'Chrome 159', 'ChromeOS'],
    ['Mozilla/5.0 (X11; Linux x86_64; rv:140.0) Gecko/20100101 Firefox/140.0', 0, 'Firefox 140.0', 'Linux'],
    ['', 0, 'unknown browser', 'unknown system'],
  ];
  for (const [text, fingers, browser, system] of list) assert.deepEqual(describe(text, fingers), { browser, system });
});

test('a black sky or an empty picture is noticed', () => {
  // colour(x, y) gives the brightness of a dot from 0 to 255
  const picture = (colour, w = 200, h = 120) => {
    const data = new Uint8Array(w * h * 4);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) data.fill(colour(x, y), (y * w + x) * 4, (y * w + x) * 4 + 4);
    return data;
  };
  const city = (x, y) => 60 + ((x * 37 + y * 91) % 150);
  assert.equal(seen(picture(city)).word, 'fine');
  assert.equal(seen(picture(() => 0)).word, 'EMPTY');
  assert.equal(seen(picture(() => 128)).word, 'EMPTY');
  assert.equal(seen(picture((x, y) => (y < 40 ? 0 : city(x, y)))).word, 'PARTLY BLACK');
});
