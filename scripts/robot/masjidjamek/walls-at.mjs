// Walls that cross a line in the coordinates of a station: node masjidjamek/walls-at.mjs f u0 v0 u1 v1
const R = new URL('../../../', import.meta.url).href;
const { passage, world } = await import(R + 'tests/jamek.js');
const [f, u0, v0, u1, v1] = process.argv.slice(2).map(Number), st = passage.stations[f];
const own = (x, z) => { const dx = x - st.x, dz = z - st.z; return [dx * st.tx + dz * st.tz, -dx * st.tz + dz * st.tx]; };
for (const e of world.solids.extras) for (const [name, w, n] of [['wall', e.walls, 6], ['above a door', e.over, 5]]) for (let i = 0; i < w.length; i += n) {
  const [a, b] = own(w[i], w[i + 1]), [c, d] = own(w[i + 2], w[i + 3]);
  const ex = c - a, ez = d - b, dx = u1 - u0, dz = v1 - v0, det = dx * ez - dz * ex;
  if (Math.abs(det) < 1e-9) continue;
  const t = ((a - u0) * ez - (b - v0) * ex) / det, s = ((a - u0) * dz - (b - v0) * dx) / det;
  if (t >= 0 && t <= 1 && s >= 0 && s <= 1) console.log(name, `u ${(u0 + dx * t).toFixed(2)} v ${(v0 + dz * t).toFixed(2)}: ${[a, b].map((q) => q.toFixed(2))} to ${[c, d].map((q) => q.toFixed(2))}, ${w[i + 4].toFixed(2)}${n === 6 ? ' to ' + w[i + 5].toFixed(2) : ''}`);
}
