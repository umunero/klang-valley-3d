// node bukitbintang/unseen.mjs: where people on the floors of KG18A are stopped and nothing is drawn within 20 cm behind that place
import '../../../tests/looks.js';
import { toWorld } from '../../../shared/station.js';
import { FLOORS } from '../../../src/stations/bukitbintang/plan.js';
import { built } from '../../../tests/built.js';
import { spread } from '../../../tests/spread.js';
const s = built('KG18A'), { st, solids } = s; s.world.underground = true;
const { by } = await import('../../../tests/place.js'), { look } = await import('../../../tests/drawn.js');
const kl = by('KG18A'), { around, seen } = look([kl], { glass: true });
const fan = Array.from({ length: 60 }, (_, i) => [Math.cos((i * Math.PI) / 30), Math.sin((i * Math.PI) / 30)]), heights = [0.5, 0.95, 1.4, ...Array.from({ length: 56 }, (_, i) => 0.1 + i * 0.03)];
for (const [name, from] of [['hall', [0, 0]], ['upper', [0, -3.4]], ['upper', [-40, -5]], ['lower', [0, -3.4]], ['lower', [-60, -4]], ['middle', [28, -10.5]]]) {
  const y = FLOORS[name], F = kl.ys[0] + y, open = spread(s, from, st.y + y), wrong = new Map();
  for (const [u, v] of open.places) for (const [a, c] of [[0.25, 0], [-0.25, 0], [0, 0.25], [0, -0.25]]) {
    if (open([u + a, v + c])) continue;
    const [x, z] = toWorld(kl, u + a, v + c);
    if (!solids.push(x, z, 0.32, F + 0.45, F + 1.75).hit) continue;
    around({ x, y: F + 0.9, z }, 1.2);
    const far = [0.44, 0.52, 0.62, 0.9].find((r) => heights.some((h) => fan.some(([p, q]) => seen(x, F + h, z, x + p * r, F + h, z + q * r, true)))) ?? 9;
    if (far > 0.52) wrong.set(`${(u + a).toFixed(2)},${(v + c).toFixed(2)}`, far);
  }
  console.log(name, from.join(), open.places.length, 'places', JSON.stringify([...wrong]));
}
process.exit(0);
