// node masjidjamek/points.mjs w0 e1 ...: points of the way in the coordinates of both stations (coords.mjs knows their names)
const R = new URL('../../../', import.meta.url).href;
const { passage } = await import(R + 'tests/jamek.js');
const own = (st, x, z) => { const dx = x - st.x, dz = z - st.z; return [dx * st.tx + dz * st.tz, -dx * st.tz + dz * st.tx]; };
for (const id of process.argv.slice(2)) { const p = passage.at.get(id); console.log(id, 'K', own(passage.stations[0], p.x, p.z).map((n) => n.toFixed(2)).join(', '), ' A', own(passage.stations[1], p.x, p.z).map((n) => n.toFixed(2)).join(', '), ' y', p.y.toFixed(2)); }
