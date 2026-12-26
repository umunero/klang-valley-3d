// node flicker.mjs [plain], in the folder of the game: every pair of faces of a station that lie in one plane and look the same way. It takes the numbers as they were drawn, before they are rounded
import { pathToFileURL } from 'node:url';
const at = (p) => import(pathToFileURL(`${process.cwd()}/${p}`).href), plain = process.argv.includes('plain'), LESS = Number(process.env.LESS ?? 0.0009);
await at('tests/looks.js');
const { flicker } = await at('tests/flicker.js'), { Build } = await at('src/world/build.js'), { built } = await at('tests/built.js');
const kept = [], usual = Build.prototype.lists;
Build.prototype.lists = function* () { kept.push({ pos: [...this.pos], dir: [...this.dir], idx: [...this.idx], paint: [...this.paint], info: [...this.info] }); return yield* usual.call(this); };
const s = built('KG18A', (st) => { st.tx = 1; st.tz = 0; }, null, plain ? { plain: true } : {}), { st } = s, base = st.ys[0];
const list = [], seen = new Set();
for (const { pos, dir, idx, paint, info } of kept) {
  for (let i = 0; i < idx.length; i += 3) {
    const ids = [idx[i], idx[i + 1], idx[i + 2]], p = ids.map((id) => [pos[id * 3], pos[id * 3 + 1], pos[id * 3 + 2]]);
    const y = Math.max(...p.map((c) => c[1]));
    const [e, f] = [p[1], p[2]].map((c) => c.map((q, k) => q - p[0][k])), c = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...c);
    if (l < 1e-7) continue;
    list.push({ p, n: c.map((q) => q / l), what: `${[0, 1, 2].map((k) => paint[ids[0] * 4 + k].toString(16).padStart(2, '0')).join('')}, ${info[ids[0] * 4] % 128}` });
  }
}
let low = Infinity, high = -Infinity; for (const { p } of list) for (const [, y] of p) { low = Math.min(low, y); high = Math.max(high, y); }
console.log(list.length, 'faces, heights', low.toFixed(2), high.toFixed(2), 'base', base);
const TOP = Number(process.env.TOP ?? 99), found = flicker(list.filter(({ p }) => Math.max(...p.map((c) => c[1])) < TOP), { same: true }).filter((l) => parseFloat(l) < LESS), groups = new Map();
for (const line of found) { const [, d, a, b] = line.match(/^([\d.]+) m apart: (.*) \| (.*)$/), [ca, cb] = [a, b].map((q) => q.split(' ').slice(0, 2).join(' ')), key = `${ca} | ${cb}`; if (!groups.has(key)) groups.set(key, []); groups.get(key).push(line); }
console.log(found.length, 'pairs less than', LESS, 'm apart');
for (const [key, lines] of [...groups].sort((p, q) => q[1].length - p[1].length).slice(0, 40)) { console.log(String(lines.length).padStart(5), key); for (const l of lines.filter((_, i) => i % Math.ceil(lines.length / Number(process.env.SHOW ?? 3)) === 0)) console.log('        ', l.slice(0, 210)); }
process.exit(0);
