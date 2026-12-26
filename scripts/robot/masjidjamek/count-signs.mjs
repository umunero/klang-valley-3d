// How many boards the way has: node masjidjamek/count-signs.mjs
const { passage } = await import('../../../tests/jamek.js');
const s = passage.signs;
console.log('signs', s.length, 'flat', s.filter((q) => q.flat).length, 'back sides', s.filter((q) => q.back).length, 'boards', s.filter((q) => !q.back).length);
console.log('rails', passage.parts.filter((p) => p.rail).map((p) => p.id).join(' '));
let goods; process.exit(0);
