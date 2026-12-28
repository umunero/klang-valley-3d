// The shapes of the cars are a lot of code, and more cars are to come: somebody without cars must not load them.

import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const SRC = new URL('../src/', import.meta.url), SHAPES = new URL('life/carshapes.js', SRC).href;

// All files that come along with this one. What is loaded later with import() does not count, but helpers do:
// the bundler puts all they need into their file, and the page starts them itself.
function along(name) {
  const seen = new Set(), todo = [new URL(name, SRC).href];
  while (todo.length) {
    const file = todo.pop();
    if (seen.has(file)) continue;
    seen.add(file);
    for (const [, from] of readFileSync(new URL(file), 'utf8').matchAll(/^(?:import|export)\s(?:[^'";]*?\sfrom\s)?\s*['"](\.[^'"?]+\.js)(?:\?worker)?['"]/gm)) {
      const next = new URL(from, file);
      assert.ok(existsSync(next), `${from} in ${file}`);
      todo.push(next.href);
    }
  }
  return seen;
}

test('without cars nobody loads their shapes', () => {
  for (const start of ['main.js', 'city.js', 'workshop/worker.js']) {
    const files = along(start);
    assert.ok(files.size > 3, `${start} was read`);
    assert.ok(!files.has(SHAPES), `${start} takes in the shapes of the cars`);
  }
  assert.ok(along('city.js').has(new URL('workshop/worker.js', SRC).href), 'helpers are followed');
});

test('with cars their own helper has them', () => {
  assert.ok(along('workshop/cars.js').has(SHAPES));
});
