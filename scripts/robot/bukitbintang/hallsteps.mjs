// node bukitbintang/hallsteps.mjs [plain]: the pieces in which the ticket hall is built, the longest and the largest ones (at most 1,300 triangles in one)
import { concourse } from '../../../src/stations/bukitbintang/concourse.js';
import { stage } from '../../../tests/stage.js';
const list = [];
stage(function* (t) {
  let before = 0, at = performance.now();
  for (const step of concourse({ ...t, rooms: t.signs })) { const now = performance.now(), n = (t.b.idx.length + t.g.idx.length) / 3; list.push({ i: list.length, n: n - before, ms: now - at }); before = n; yield step; at = performance.now(); }
}, { plain: process.argv[2] === 'plain' });
console.log(list.length, 'steps', list.reduce((m, q) => m + q.n, 0), 'triangles', list.reduce((m, q) => m + q.ms, 0).toFixed(0), 'ms');
console.log(list.map((q) => q).sort((p, q) => q.ms - p.ms).slice(0, 12).map((q) => `#${q.i} ${q.n} ${q.ms.toFixed(1)}`).join('  '));
console.log(list.map((q) => q).sort((p, q) => q.n - p.n).slice(0, 16).map((q) => `#${q.i} ${q.n} ${q.ms.toFixed(1)}`).join('  '));
