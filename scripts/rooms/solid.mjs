// What is solid around a place: a small map, seen from above. node solid.mjs u0 u1 v0 v1 y step
const root = process.cwd(), load = (p) => import(root + '/' + p);
const { built } = await load('tests/built.js'), { default: station } = await load('src/stations/bukitbintang.js'), { toWorld } = await load('shared/station.js');
const s = built('KG18A', undefined, station), { st, solids } = s, [u0, u1, v0, v1, y, step] = process.argv.slice(2).map(Number), h = st.ys[0] + y;
for (let v = v1; v >= v0; v -= step) {
  let row = v.toFixed(2).padStart(7) + ' ';
  for (let u = u1; u >= u0; u -= step) { const [x, z] = toWorld(st, u, v); row += solids.push(x, z, 0.32, h + 0.3, h + 1.7).hit ? '#' : solids.floor(x, z, h + 0.9, 0) > h - 0.3 ? '.' : ' '; }
  console.log(row);
}
console.log('left u =', u1, 'right u =', u0);
process.exit(0);
