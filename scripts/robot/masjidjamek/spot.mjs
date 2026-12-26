// node masjidjamek/spot.mjs u v y reach: what stands around a place on a raised platform: walls near it, and what hides a sign.
const { boards, AG, KJ, passage, world, stations } = await import('../../../tests/jamek.js');
const { toWorld } = await import('../../../shared/station.js');
const own = (st, x, z) => { const dx = x - st.x, dz = z - st.z; return [dx * st.tx + dz * st.tz, -dx * st.tz + dz * st.tx]; };
const [u, v, y, r] = process.argv.slice(2).map(Number);
const seen = new Set();
for (const e of world.solids.extras) for (let i = 0; i < e.walls.length; i += 6) {
  const [x0, z0, x1, z1, lo, hi] = e.walls.slice(i, i + 6), a = own(AG, x0, z0), b = own(AG, x1, z1);
  if (hi < y + 0.45 || lo > y + 1.7) continue;
  const t = Math.max(0, Math.min(1, ((u - a[0]) * (b[0] - a[0]) + (v - a[1]) * (b[1] - a[1])) / ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1)));
  if (Math.hypot(a[0] + (b[0] - a[0]) * t - u, a[1] + (b[1] - a[1]) * t - v) > r) continue;
  console.log(`wall ${a.map((n) => n.toFixed(2))} to ${b.map((n) => n.toFixed(2))}, ${lo.toFixed(2)}..${hi.toFixed(2)}`);
}
for (let du = -r; du <= r; du += r / 4) console.log((u + du).toFixed(2), 'floor', [-1, -0.5, 0, 0.5, 1].map((k) => { const [x, z] = toWorld(AG, u + du, v + k * r); return world.solids.floor(x, z, y, 0.6).toFixed(2); }).join(' '));
