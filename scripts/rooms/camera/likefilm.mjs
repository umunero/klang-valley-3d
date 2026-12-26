// Turns fitted cameras of the film into views of the game: node likefilm.mjs out.json name=fit.json:level …
import { readFileSync, writeFileSync } from 'node:fs';
const [out, ...list] = process.argv.slice(2), views = {};
for (const item of list) {
  const [name, rest] = item.split('='), [file, level] = rest.split(':'), fit = JSON.parse(readFileSync(new URL(file, import.meta.url))), p = Array.isArray(fit[0]) ? fit[0] : Array.isArray(fit) ? fit : fit.p;
  const [u, v, up, yaw, pitch, , f] = p, h = up + (+level ? 14.55 : 1.05), cp = Math.cos(pitch), d = [-Math.cos(yaw) * cp, Math.sin(pitch), -Math.sin(yaw) * cp];
  views[name] = { level: +level, eye: [u, h, v].map((x) => +x.toFixed(3)), at: [u + d[0] * 5, h + d[1] * 5, v + d[2] * 5].map((x) => +x.toFixed(3)), fov: +((Math.atan(540 / f) * 360) / Math.PI).toFixed(1) };
}
writeFileSync(out, JSON.stringify(views)); console.log(JSON.stringify(views, null, 1));
