// A small server for a finished build of the game. name: a folder seen from the project (dist), or one in builds/ beside this file, for copies of older builds.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png', svg: 'image/svg+xml', wasm: 'application/wasm', woff2: 'font/woff2' };
export const serve = (name = 'dist') => new Promise((done) => {
  const dir = [path.join(import.meta.dirname, 'builds', name), path.resolve(import.meta.dirname, '../..', name)].find((d) => fs.existsSync(path.join(d, 'index.html')));
  if (!dir) throw new Error(`There is no finished game in "${name}". First: npm run build`);
  const s = http.createServer((q, r) => {
    let f;
    try { f = path.join(dir, decodeURIComponent(new URL(q.url, 'http://x').pathname)); } catch { return r.writeHead(400).end(); }
    if (f.endsWith(path.sep)) f = path.join(f, 'index.html');
    if (!f.startsWith(dir + path.sep)) return r.writeHead(404).end();
    fs.readFile(f, (e, data) => (e ? r.writeHead(404).end() : r.writeHead(200, { 'content-type': TYPES[path.extname(f).slice(1)] ?? 'application/octet-stream' }).end(data)));
  }).listen(0, '127.0.0.1', () => done(s));
});
const at = (code, u, v, y, yaw) => `const s = game.stations.list.find((q) => Object.values(q.st.codes).includes('${code}')), T = s.st, L = s.L; game.stations.need(s); await new Promise((r) => setTimeout(r, 1800)); game.player.place(T.x + T.tx * ${u} - T.tz * ${v}, T.y + ${y}, T.z + T.tz * ${u} + T.tx * ${v}, 0); game.follow.yaw = Math.atan2(-T.tx, -T.tz) + ${yaw}; if (s.kind === 'under') { game.travel.room = s; game.world.underground = true; }`;
const street = (code, n, yaw) => `{ const s = game.stations.list.find((q) => Object.values(q.st.codes).includes('${code}')), e = s.exits[${n}]; game.player.place(e.sx, game.terrain.at(e.sx, e.sz) + 0.1, e.sz, 0); game.follow.yaw = ${yaw}; }`;
const way = (code, id, u) => `{ const P = [...game.stations.passages.values()].find((p) => Object.values(p.stations[0].codes).includes('${code}')), l = P?.plan.legs.find((q) => q.id === '${id}'); if (l) { const f = l.frame, x = f.x + f.tx * ${u}, z = f.z + f.tz * ${u}; game.travel.room = l.deep ? game.stations.list[P.stations[0].id] : null; game.world.underground = !!l.deep; game.player.place(x, l.y + 0.05, z, 0); game.follow.yaw = Math.atan2(-f.tx, -f.tz); } }`;
export const PLACES = {
  park: `game.player.place(60, game.terrain.at(60, 210), 210, 0); game.follow.yaw = 0.6;`,
  crossing: `game.player.place(-34, game.terrain.at(-34, 1262), 1262, 0); game.follow.yaw = 2.2;`,
  alor: `game.player.place(-300, game.terrain.at(-300, 1375), 1375, 0); game.follow.yaw = 0.3;`,
  monorail: at('MR6', 6, 2.2, 1.06, 0),
  hall: at('MR6', 8, 0, -5.38, 0),
  bangsar: at('KJ16', -12, 0, 1.06, 0.4),
  jamekhall: at('AG7', 4, 0, -5.38, 0.3),
  klcc: at('KJ10', 10, 0, 1.06, 0),
  trx: at('KG20', 10, 0, 1.06, 0),
  // The three walks: streets and platforms beside them, then on the way itself (only where there is one)
  sentral: street('KG15', 0, 1.2),
  sentralP: at('KJ15', 10, 0, 1.06, 0.3),
  pasarS: street('KJ14', 0, 0.4),
  plazaS: street('AG8', 0, 0.4),
  pasarP: at('KJ14', 6, 0, 1.06, 0.3),
  plazaP: at('AG8', 10, 4.6, 1.06, 0.3),
  walkway: way('KG15', 'walkway', 60),
  mainhall: way('KG15', 'main hall', 20),
  bridge: way('KG16', 'bridge', 15),
  passage: way('KG17', 'passage', 60),
};
