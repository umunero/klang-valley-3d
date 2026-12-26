// node gpu.mjs versions=before,dist spots=FILE.json [level=high] [w=1920] [h=1080] [rounds=5] [n=60]: how long the graphics chip works on one picture, in turns, the middle of all rounds, in milliseconds.
import { readFileSync } from 'node:fs';
import { open, enter } from './chrome.mjs';
import { serve } from './served.mjs';
const opt = Object.fromEntries(process.argv.slice(2).map((m) => m.split('='))), versions = opt.versions.split(','), rounds = +(opt.rounds ?? 5), n = +(opt.n ?? 60);
const W = +(opt.w ?? 1920), H = +(opt.h ?? 1080), spots = JSON.parse(readFileSync(opt.spots, 'utf8')), pages = {}, servers = {};
const middle = (l) => [...l].sort((a, b) => a - b)[l.length >> 1];
try {
  for (const v of versions) {
    servers[v] = await serve(v);
    pages[v] = await open({ w: W, h: H, url: `http://127.0.0.1:${servers[v].address().port}/?3d`, saved: { 'klang-valley-3d': JSON.stringify({ level: opt.level ?? 'high' }) } });
    await enter(pages[v]);
  }
  for (const [i, [label, id, u, v, deg = 0, tilt = 0, high = 22.6, fov = 60]] of spots.entries()) {
    const sets = Object.fromEntries(versions.map((q) => [q, []])), info = {};
    for (const q of versions) info[q] = await pages[q].run(`game.still = false; game.time = 720; game.cover = 0.3;
      const s = game.stations.list.find((q) => Object.values(q.st.codes).includes('${id}')), { st } = s; game.stations.need(s);
      const tx = st.tx, tz = st.tz, x = st.x + tx * ${u} - tz * ${v}, z = st.z + tz * ${u} + tx * ${v}, y = st.y + ${high - 1.6};
      game.travel.room = s; game.travel.inside = 1; game.world.underground = true; game.player.place(x, y + 0.05, z, 0);
      await new Promise((r) => setTimeout(r, ${i ? 1500 : 6000})); for (let w = 0; w < 200 && s.inner?.own?.[0]?.material === game.stations.room; w++) await new Promise((r) => setTimeout(r, 200));
      game.still = true; game.player.visible = false; for (let k = 0; k < 90; k++) { game.follow.yaw = Math.atan2(-tx, -tz) - ${(deg * Math.PI) / 180}; game.update(1 / 60); game.time = 720; }
      const c = game.camera, a = ${(deg * Math.PI) / 180}, t = ${(tilt * Math.PI) / 180}, du = Math.cos(a) * Math.cos(t), dv = Math.sin(a) * Math.cos(t);
      c.position.set(x, y + 1.6, z); c.fov = ${fov}; c.updateProjectionMatrix(); c.lookAt(x + tx * du - tz * dv, y + 1.6 + Math.sin(t), z + tz * du + tx * dv); c.updateMatrixWorld();
      game.pace.draw = 0; game.pace.work = 0; game.adapt(); game.render();
      const gl = game.renderer.getContext(); window.timer = gl.getExtension('EXT_disjoint_timer_query_webgl2');
      return { timer: !!window.timer, scale: game.looks[game.pace.draw].scale, own: s.inner?.own?.[0]?.material !== game.stations.room };`);
    for (let r = -1; r < rounds; r++) for (let k = 0; k < versions.length; k++) {
      const q = versions[(k + r + versions.length) % versions.length];
      const ms = await pages[q].run(`game.pace.draw = 0; game.pace.work = 0; game.adapt(); const gl = game.renderer.getContext(), list = [];
        for (let i = 0; i < ${n}; i++) {
          if (window.timer) {
            const query = gl.createQuery(); gl.beginQuery(window.timer.TIME_ELAPSED_EXT, query); game.gone = 1 / 60; game.render(); gl.endQuery(window.timer.TIME_ELAPSED_EXT); gl.flush();
            for (let w = 0; w < 200 && !gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE); w++) await new Promise((r) => setTimeout(r, 1));
            list.push(gl.getQueryParameter(query, gl.QUERY_RESULT) / 1e6); gl.deleteQuery(query);
          } else { gl.finish(); const from = performance.now(); game.gone = 1 / 60; game.render(); const px = new Uint8Array(4); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); list.push(performance.now() - from); }
        }
        list.sort((a, b) => a - b); return list[list.length >> 1];`);
      if (r >= 0) sets[q].push(ms);
    }
    console.log(label.padEnd(28), i ? '' : JSON.stringify(info), versions.map((q) => `${q}: ${middle(sets[q]).toFixed(2)} ms (${Math.min(...sets[q]).toFixed(2)}-${Math.max(...sets[q]).toFixed(2)})`).join('  '));
  }
  for (const v of versions) if (pages[v].log.length) console.log(v, pages[v].log.slice(0, 2));
} finally { await Promise.all(Object.values(pages).map((p) => p.close())); for (const s of Object.values(servers)) s.close(); }
