// node masjidjamek/spots.mjs: is the way from a place on the raised platform to the nearest door free? 1.00: free, less: a wall stands at that part of it
const { AG, passage, world, stations } = await import('../../../tests/jamek.js');
const { toWorld } = await import('../../../shared/station.js');
const e = stations.list[AG.id].edges.find((q) => q.platform === 0), y = AG.y + 1.05;
for (const v of [-8, -7.2, -6.4, -5.5, -4.4]) console.log(v, [-20,-18,-16,-15,-14,-12,-9,-6,-4,-3,0].map((u) => { const [x, z] = toWorld(AG, u, v), d = e.doors.reduce((a, q) => Math.abs(q - u) < Math.abs(a - u) ? q : a), [dx, dz] = toWorld(AG, d, e.side < 0 ? e.p.a(d) + 1.2 : e.p.b(d) - 1.2); return u + ':' + world.solids.clear(x, y + 0.6, z, dx, y + 0.6, dz).toFixed(2); }).join('  '));
