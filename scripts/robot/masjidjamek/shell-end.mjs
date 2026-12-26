// node masjidjamek/shell-end.mjs: the ground, the ceiling of the stairs and the end wall of the house over the first stairs to platform 1.
const B = new URL('../../../', import.meta.url).href;
const { passage, terrain } = await import(B + 'tests/jamek.js');
const { SPOT, measure } = await import(B + 'src/transit/masjidjamek.js');
const { stationLayout, toWorld, RUN } = await import(B + 'shared/station.js');
const [K, A] = passage.stations, m = measure([K, A], [stationLayout(K), stationLayout(A)]), { land, lobby, turn, shell } = SPOT;
const at = (u, v) => terrain.at(...toWorld(A, u, v));
const a0 = land.u0 - 0.25, a1 = shell, b0 = m.L.v1 + 0.1, b1 = lobby.v1 + 0.25;
console.log('ground at the corners and the middle:', [[a0, b0], [a1, b0], [a0, b1], [a1, b1], [(a0 + a1) / 2, (b0 + b1) / 2]].map(([u, v]) => at(u, v).toFixed(2)).join(' '));
for (const u of [-26, -25, -24.5, -24.4, -24, -23, -22]) console.log(u, 'ceiling', (m.b1 + (lobby.u0 - u) / RUN + 3.1).toFixed(2), 'ground', [turn - 0.2, turn + 0.15, 12, 13, 14, 15, lobby.v1, lobby.v1 + 0.25, lobby.v1 + 0.6].map((v) => at(u, v).toFixed(2)).join(' '));
