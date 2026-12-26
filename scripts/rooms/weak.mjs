// node weak.mjs <folder of the game>: how many triangles the station has on weak and on strong devices, mesh by mesh.
import path from 'node:path';
const root = path.resolve(process.argv[2]), at = (f) => import(path.join(root, f));
await at('tests/looks.js');
const { built } = await at('tests/built.js');
for (const [name, quality] of [['weak', { plain: true }], ['strong', undefined]]) {
  const s = quality ? built('KG18A', () => {}, null, quality) : built('KG18A');
  const list = s.inner.objects.map(({ geometry: { index, instanceCount: n } }) => Math.round((index.count / 3) * (n < 1e6 ? n : 1)));
  console.log(name, list.reduce((a, b) => a + b, 0), list.join(' '));
}
