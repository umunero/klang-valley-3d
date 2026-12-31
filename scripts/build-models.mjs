// Turns the models of Blender into lists of numbers for the game. See models/README.md.
//
//   npm run models                  all that are new or have changed (after a change of kit.py: npm run models -- all)
//   npm run models -- shelter       only this one
//   npm run models -- shelter look  and two pictures of its four sides, the second as on weak devices, in check-results/models/
//
// models/name.py (a script) or models/name.blend (made by hand) becomes src/models/name.js. Both belong into git, so only who changes
// a model needs Blender (4.1 or newer). BLENDER=<path> names the program, if it is not found.

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { KIND } from '../src/world/build.js';
import { FROM, TO, printOf, sources } from './models.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
process.chdir(root);

function findBlender() {
  const { env, platform } = process;
  if (env.BLENDER) return env.BLENDER;
  const inside = (dir) => { try { return fs.readdirSync(dir); } catch { return []; } };
  if (platform === 'win32') {
    const home = path.join(env.PROGRAMFILES ?? 'C:/Program Files', 'Blender Foundation');
    const newest = inside(home).filter((n) => inside(path.join(home, n)).includes('blender.exe')).sort((a, b) => a.localeCompare(b, 'en', { numeric: true })).pop();
    if (newest) return path.join(home, newest, 'blender.exe');
    // Blender from the shop of Windows can only be started with this.
    const shop = path.join(env.LOCALAPPDATA ?? '', 'Microsoft/WindowsApps');
    return inside(shop).includes('blender-launcher.exe') ? path.join(shop, 'blender-launcher.exe') : null;
  }
  const list = platform === 'darwin'
    ? ['/Applications', path.join(env.HOME ?? '', 'Applications')].map((d) => path.join(d, 'Blender.app/Contents/MacOS/Blender'))
    : (env.PATH ?? '').split(':').map((d) => path.join(d, 'blender'));
  return list.find((p) => fs.existsSync(p)) ?? null;
}

const [name, look] = process.argv.slice(2);
const all = sources(), wanted = name === 'all' ? all : name ? all.filter((s) => s.name === name) : all.filter((s) => s.made !== printOf(s.file));
if (name && !wanted.length) {
  console.error(`There is no ${FROM}/${name}.py and no ${FROM}/${name}.blend.`);
  process.exit(1);
}
if (!wanted.length) {
  console.log('All models are up to date.');
  process.exit(0);
}
const blender = findBlender();
if (!blender) {
  console.error('Blender was not found. Set BLENDER to the path of the program. It is free: https://www.blender.org/download/');
  process.exit(1);
}

// Not in the folder for temporary files: the Blender of the Windows shop does not see that one.
const work = 'node_modules/.cache/models', pictures = 'check-results/models';
for (const dir of [work, TO, ...(look ? [pictures] : [])]) fs.mkdirSync(dir, { recursive: true });
const kinds = Object.entries(KIND).map(([k, n]) => `${k}=${n}`).join(',');

let bad = 0;
for (const s of wanted) {
  const result = path.resolve(work, `${s.name}.json`), picture = path.resolve(pictures, `${s.name}.png`), from = Date.now();
  fs.rmSync(result, { force: true });
  const done = spawnSync(blender, ['--background', '--factory-startup', '--disable-autoexec', '--python', path.resolve('scripts/export-model.py'), '--', path.resolve(s.file), result, kinds, ...(look ? [picture] : [])], { encoding: 'utf8', timeout: 300000, maxBuffer: 1 << 26 });
  const made = fs.existsSync(result) ? JSON.parse(fs.readFileSync(result, 'utf8')) : { error: `Blender gave no answer. ${done.error?.message ?? ''}`, where: `${done.stdout ?? ''}${done.stderr ?? ''}`.slice(-2000) };
  if (made.error) {
    bad++;
    console.error(`${s.name}: ${made.error}\n${made.where ?? ''}`);
    continue;
  }
  const { full, weak } = made, { size } = full, triangles = [full.triangles, weak.triangles];
  const color = ([hex, kind, light]) => `[0x${hex.toString(16).padStart(6, '0')}, ${kind}${Object.keys(light).length ? `, { ${Object.entries(light).map(([k, v]) => `${k}: ${v}`).join(', ')} }` : ''}]`;
  const list = (v) => `[${v.join(', ')}]`;
  const form = (name, { low, step, paints, parts, points, counts, corners, dirs, ways, flat }) => `  ${name}: {
    low: ${list(low)}, step: ${step},
    paints: [${paints.map(color).join(', ')}],
    parts: [${parts.map(list).join(', ')}],
    points: '${points}',
    counts: '${counts}',
    corners: '${corners}',
    ${ways ? `ways: '${ways}'` : `dirs: '${dirs}'`},${flat ? `\n    flat: '${flat}',` : ''}
  },
`;
  const text = `// Made by "npm run models" from ${s.file}. Do not change it by hand.
export default {
  source: '${path.basename(s.file)}', made: '${printOf(s.file)}',
  size: ${list(size)}, triangles: ${list(triangles)},
${form('full', full)}${weak.triangles < full.triangles ? form('weak', weak) : ''}};
`;
  fs.writeFileSync(path.join(TO, `${s.name}.js`), text);
  console.log(`${s.name}: ${triangles[0]} triangles (${triangles[1]} on weak devices), ${size.join(' x ')} m (x, y, z), ${Math.ceil(text.length / 1024)} KB, ${((Date.now() - from) / 1000).toFixed(1)} s, Blender ${made.blender}`);
  if (look) console.log(made['no picture'] ? `  no picture: ${made['no picture']}` : `  pictures: ${path.relative(root, picture)} and ${s.name}-weak.png`);
}
process.exit(bad ? 1 : 0);
