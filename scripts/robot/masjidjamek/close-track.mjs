// Where in recorded trips the camera was closer than <limit> metres to the player: node masjidjamek/close-track.mjs limit name ...
import fs from 'node:fs';
const [limit, ...names] = process.argv.slice(2);
for (const name of names) {
  const T = JSON.parse(fs.readFileSync(`shots/${name}/track.json`, 'utf8')), runs = [];
  let run = null;
  for (const [id, u, v, y, cu, cv, cy, now, room, t] of T) {
    if (now < +limit) {
      if (!run || t - run.t1 > 400) runs.push((run = { id, u, v, y, t0: t, t1: t, min: now, cam: [cu, cv, cy] }));
      run.t1 = t;
      if (now < run.min) Object.assign(run, { min: now, cam: [cu, cv, cy], at: [id, u, v, y] });
    }
  }
  console.log(`== ${name}: ${T.length} pictures, ${T.filter((r) => r[7] < +limit).length} closer than ${limit} m`);
  for (const r of runs) console.log(`  ${r.id} from u ${r.u} v ${r.v} y ${r.y}: ${((r.t1 - r.t0) / 1000).toFixed(1)} s, closest ${r.min} m at ${(r.at ?? []).join(' ')}, camera ${r.cam.join(' ')}`);
}
