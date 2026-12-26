// node longs.mjs version=dist [level=lowest] [places=crossing,monorail]: which things still take the long way through three.js.
import { open, enter } from './chrome.mjs';
import { PLACES, serve } from './served.mjs';
const opt = Object.fromEntries(process.argv.slice(2).map((m) => m.split('='))), v = opt.version ?? 'dist', server = await serve(v);
const page = await open({ w: 390, h: 844, dpr: 1, touch: true, url: `http://127.0.0.1:${server.address().port}/?3d`, saved: { 'klang-valley-3d': JSON.stringify({ level: opt.level ?? 'lowest' }) } });
try {
  await enter(page);
  for (const place of (opt.places ?? 'park,crossing,monorail,klcc').split(',')) {
    const out = await page.run(`game.still = false; ${PLACES[place]} await new Promise((r) => setTimeout(r, 4000)); game.time = 720; game.still = true;
      const R = game.renderer, usual = R.renderBufferDirect, P = R.properties, found = new Map(); let all = 0, long = 0, at = null;
      const get = P.get; const step = () => { game.follow.yaw += 0.01; game.update(1 / 60); game.gone = 1 / 60; game.render(); };
      for (let i = 0; i < 20; i++) step();
      // three.js asks for the state of the lists (drawRange of the shape, then its attributes) only on the long way: setProgram reads material.isShaderMaterial, so watch a flag there.
      R.renderBufferDirect = (camera, scene, shape, material, thing, group) => {
        all++; let went = false;
        const range = shape.drawRange, seen = material.wireframe;
        Object.defineProperty(material, 'wireframeLinewidth', { configurable: true, get() { return 1; } });
        const had = material.isMeshBasicMaterial, own = Object.getOwnPropertyDescriptor(material, 'isShaderMaterial');
        Object.defineProperty(material, 'isShaderMaterial', { configurable: true, get() { went = true; return own ? own.value : Object.getPrototypeOf(material).isShaderMaterial; } });
        usual(camera, scene, shape, material, thing, group);
        if (own) Object.defineProperty(material, 'isShaderMaterial', own); else delete material.isShaderMaterial;
        if (went) { long++; const names = []; for (let o = thing; o; o = o.parent) names.push(o.name || o.type); const key = [names.slice(0, 4).join('<'), material.type, material.customProgramCacheKey?.()?.toString().slice(0, 24), 'ways ' + !!shape.ways, 'plan ' + !!material.plan, 'values ' + !!material.plan?.values, shape.type, 'n ' + (shape.index?.count ?? '-')].join(' | '); found.set(key, (found.get(key) ?? 0) + 1); }
      };
      for (let i = 0; i < 50; i++) step();
      R.renderBufferDirect = usual;
      return { all: all / 50, long: long / 50, found: [...found].sort((a, b) => b[1] - a[1]).slice(0, 16).map(([k, x]) => (x / 50).toFixed(2) + ' ' + k) };`);
    console.log(`${place}: ${out.all} things in a picture, ${out.long} the long way`); for (const l of out.found) console.log('   ', l);
  }
  console.log(page.log.slice(0, 3));
} finally { await page.close(); server.close(); }
