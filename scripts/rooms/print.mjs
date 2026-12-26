// node print.mjs [plain], in the folder of the game: a fingerprint of everything the station Bukit Bintang is built of, mesh by mesh
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
const at = (p) => import(pathToFileURL(`${process.cwd()}/${p}`).href);
await at('tests/looks.js');
const { Build } = await at('src/world/build.js'), { built } = await at('tests/built.js');
const h = createHash('sha256'); let n = 0; const usual = Build.prototype.face;
Build.prototype.face = function (points, ...more) { n++; h.update(JSON.stringify([points, more, this.move ? points.map((q) => this.move(...q)) : 0])); return usual.call(this, points, ...more); };
const all = new Set(), use = Build.prototype.use; Build.prototype.use = function (...a) { all.add(this); h.update(JSON.stringify(a)); return use.apply(this, a); };
built('KG18A', (st) => { st.tx = 1; st.tz = 0; }, null, process.argv.includes('plain') ? { plain: true } : {});
for (const b of all) h.update(JSON.stringify([...(b.paint ?? [])]));
console.log(n, 'faces', h.digest('hex').slice(0, 20));
process.exit(0);
