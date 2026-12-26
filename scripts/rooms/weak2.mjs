// node weak2.mjs <folder of the game> <out.json>: triangles of the weak version by colour, kind and level
import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(process.argv[2]), at = (f) => import(path.join(root, f));
await at('tests/looks.js');
const { built } = await at('tests/built.js');
const s = built('KG18A', () => {}, null, { plain: true }), st = s.st, out = {};
for (const [i, mesh] of s.inner.objects.entries()) {
  const { position: p, aPaint: c, aInfo: f } = mesh.geometry.attributes, { index } = mesh.geometry;
  if (!c) { out[`mesh ${i}`] = index.count / 3; continue; }
  const base = st.ys[0];
  for (let k = 0; k < index.count; k += 3) {
    const a = index.getX(k), y = p.getY(a) + mesh.position.y - base, lvl = y < 6 ? 'p2' : y < 13 ? 'mid' : y < 19.9 ? 'p1' : 'hall';
    const o = a * c.itemSize, hex = [0, 1, 2].map((q) => c.array[o + q].toString(16).padStart(2, '0')).join('');
    const name = `${lvl} ${hex} ${f ? f.array[a * f.itemSize] % 128 : '-'} m${i}`;
    out[name] = (out[name] ?? 0) + 1;
  }
}
fs.writeFileSync(process.argv[3], JSON.stringify(out));
