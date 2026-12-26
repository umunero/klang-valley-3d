// A second method with the same name silently takes the place of the first one. When two branches are joined, that comes without a conflict:
// on 26 December 2026 both had given the guide a method `sideways`, and the arrow did not find the way into Pintu D any more.
// Run: node --test tests/twice.test.js

import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const files = (dir) => fs.readdirSync(new URL(`../${dir}/`, import.meta.url), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(`${dir}/${e.name}`) : e.name.endsWith('.js') ? [`${dir}/${e.name}`] : []));

test('no class has two methods with the same name', () => {
  const twice = [];
  let methods = 0;
  for (const file of [...files('src'), ...files('shared')]) {
    let name = null, seen = null;
    fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8').split(/\r?\n/).forEach((line, i) => {
      const [, begins] = /^(?:export )?(?:default )?class (\w+)/.exec(line) ?? [];
      if (begins) [name, seen] = [begins, new Map()];
      else if (line === '}') name = null;
      const [, kind = '', method] = (name && /^ {2}(?:static |async |\*)*(get |set )?(\w+)\(.*\) \{/.exec(line)) || [];
      if (!method) return;
      methods++;
      if (seen.has(kind + method)) twice.push(`${file}: ${name}.${method}, lines ${seen.get(kind + method)} and ${i + 1}`);
      seen.set(kind + method, i + 1);
    });
  }
  assert.ok(methods > 500, `${methods} methods looked at`);
  assert.deepEqual(twice, []);
});
