// Every file imports what it uses from other files. A name without its import is only found when somebody comes to that line:
// so the end of the lesson and the help broke on 28 December 2026. Run: node --test tests/imports.test.js

import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { parseAst } from 'vite';

const SRC = new URL('../src/', import.meta.url);
const files = readdirSync(SRC, { recursive: true }).map((f) => f.replaceAll('\\', '/')).filter((f) => f.endsWith('.js'));

// The names a file makes or imports anywhere, those it uses, and those it exports.
function namesOf(code) {
  const made = new Set(), used = new Set(), given = new Set();
  // What stands on the left: a name, or names in { } and [ ].
  const make = (n, into = made) => {
    if (!n) return;
    if (n.type === 'Identifier') into.add(n.name);
    else if (n.type === 'ObjectPattern') n.properties.forEach((p) => make(p.value ?? p.argument, into));
    else if (n.type === 'ArrayPattern') n.elements.forEach((e) => make(e, into));
    else make(n.left ?? n.argument, into); // with a value to fall back on, or the rest
  };
  const walk = (n, parent, place) => {
    if (Array.isArray(n)) return n.forEach((x) => walk(x, parent, place));
    if (!n || typeof n.type !== 'string') return;
    if (n.type === 'VariableDeclarator') make(n.id);
    if (/Function|^Class/.test(n.type)) make(n.id);
    if (/Function/.test(n.type)) n.params.forEach((p) => make(p));
    if (n.type === 'CatchClause') make(n.param);
    if (/^Import.*Specifier$/.test(n.type)) make(n.local);
    if (n.type === 'ExportNamedDeclaration') {
      if (n.declaration) (n.declaration.declarations ?? [n.declaration]).forEach((d) => make(d.id, given));
      if (n.source) return; // handed on from another file
    }
    const label = (place === 'property' || place === 'key') && !parent.computed && !(parent.shorthand && parent.type === 'Property');
    if (n.type === 'Identifier' && !label && !/Specifier$/.test(parent.type)) used.add(n.name);
    for (const key in n) if (n[key] && typeof n[key] === 'object') walk(n[key], n, key);
  };
  walk(parseAst(code), { type: '' }, '');
  return { made, used, given };
}

const missing = ({ made, used }, given) => [...used].filter((name) => given.has(name) && !made.has(name));

test('no file uses a name of another file without its import', () => {
  const all = files.map((f) => [f, namesOf(readFileSync(new URL(f, SRC), 'utf8'))]), given = new Set(all.flatMap(([, n]) => [...n.given]));
  assert.ok(files.length > 100 && given.size > 300, `${files.length} files, ${given.size} names`);
  assert.deepEqual(all.flatMap(([f, n]) => missing(n, given).map((name) => `${f}: ${name}`)), []);
});

test('it notices a missing import', () => {
  const given = new Set(['el', 'icon', 'show']);
  assert.deepEqual(missing(namesOf('import { el } from "./dom.js"; const a = { show: 1 }; el(icon(2), a.show);'), given), ['icon']);
  assert.deepEqual(missing(namesOf('const f = ({ el, x: [icon] = [] }) => { el(icon); }; show(f);'), given), ['show']);
});
