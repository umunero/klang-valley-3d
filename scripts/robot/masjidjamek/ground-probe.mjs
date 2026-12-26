// node masjidjamek/ground-probe.mjs: how high the ground lies around the raised station, at a few places in its coordinates
const R = new URL('../../../', import.meta.url).href;
const { passage, terrain } = await import(R + 'tests/jamek.js');
const { toWorld } = await import(R + 'shared/station.js');
const A = passage.stations[1];
for (const v of [-45.5, -44.9, -40, -30, -20, -15]) console.log('v', v, [-14, -12.3, -6, 0, 1.25, 3].map((u) => `u ${u}: ${terrain.at(...toWorld(A, u, v)).toFixed(2)}`).join('  '));
