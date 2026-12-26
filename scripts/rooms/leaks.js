// Finds slits: places where one looks past an edge at the back of a surface, or at nothing. Every solid surface is painted by its side (front 1, back 2) with its
// place in the world, seen from many places in all six directions. What lies in front beside such a dot is where the slit is.
// Use: AFTER="$(sed "s/__SET__/platforms/" leaks.js)" node game.mjs ...   sets: platform0, platform1, rides, ways, hall. It needs a dev server (it loads three.js from there).
const T = await import('/node_modules/.vite/deps/three.js');
const g = game, s = window.S, st = s.st, r = g.renderer, N = 720, SET = '__SET__', data = new Float32Array(N * N * 4);
const target = new T.WebGLRenderTarget(N, N, { type: T.FloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter });
const make = (kind) => new T.ShaderMaterial({ side: T.DoubleSide, vertexShader: `varying vec3 vP; varying vec4 vC;
  #include <common>
  void main() {
    #include <begin_vertex>
    #include <project_vertex>
    vec4 w = vec4(transformed, 1.0);
    #ifdef USE_INSTANCING
      w = instanceMatrix * w;
    #endif
    vP = (modelMatrix * w).xyz;
  }`, fragmentShader: `varying vec3 vP; void main() { gl_FragColor = vec4(vP, ${kind === 'both' ? '1.0' : kind === 'front' ? 'gl_FrontFacing ? 1.0 : 2.0' : 'gl_FrontFacing ? 2.0 : 1.0'}); }` });
const paint = { [T.FrontSide]: make('front'), [T.BackSide]: make('back'), [T.DoubleSide]: make('both') };
const eye = new T.PerspectiveCamera(90, 1, 0.05, 3000), w = (a, b) => [st.x + st.tx * a - st.tz * b, st.z + st.tz * a + st.tx * b];
const back = (x, z) => { const dx = x - st.x, dz = z - st.z; return [dx * st.tx + dz * st.tz, -dx * st.tz + dz * st.tx]; };
const base = st.ys[0];
// The places to look from: [level, u, height over the lower rails, v].
const places = [];
const F = { 0: 1.05, 1: 14.55, 2: 21 };
if (SET === 'platform0' || SET === 'platform1') { const level = +SET.at(-1); for (let u = -45; u <= 45; u += 3) for (const v of [-3.3, -4.9, -9.4]) for (const h of [1.6, 2.7]) places.push([level, u + (h > 2 ? 1.5 : 0), F[level] + h, v]); }
if (SET === 'rides') {
  const slope = Math.sqrt(3), lanes = (await import('/src/stations/bukitbintang/plan.js')).ESCALATORS.map((e) => [e.foot, Math.sign(e.top - e.foot), e.low === 'upper' ? 1 : 0, e.v]);
  for (const [foot, to, level, v] of lanes) { const up = F[2] - F[level]; for (let y = -0.5; y <= up + 0.5; y += 0.75) for (const h of [1.6, 2.4]) places.push([level, foot + to * y * slope, F[level] + Math.max(0, Math.min(up, y)) + h, v]); }
}
if (SET === 'ways') { // the stairs between the platforms, their landing, the stair behind the gates, the niche of the lift
  const P = await import('/src/stations/bukitbintang/plan.js'), eyes = (level, u, y, v) => { for (const h of [1.6, 2.4]) places.push([level, u, y + h, v]); };
  for (const h of P.STAIRS.halves) for (let i = 0; i <= 12; i++) { const q = i / 12; for (const dv of [-0.4, 0.4]) eyes(h.low === 'lower' ? 0 : 1, h.foot + (h.top - h.foot) * q, P.FLOORS[h.low] + (P.FLOORS[h.high] - P.FLOORS[h.low]) * q, h.v + dv); }
  for (const [u, v] of [[-8.2, -8], [-7, -8.6], [-5.5, -8], [-4.6, -8], [-5.4, -9.6], [-4.6, -10.6], [-5.2, -11]]) eyes(0, u, P.FLOORS.middle, v);
  for (const f of P.SIDE_STAIR.flights) for (let i = 0; i <= 6; i++) { const q = i / 6, s = f.foot + (f.top - f.foot) * q; eyes(1, f.along === 'u' ? s : f.at, f.low + (f.high - f.low) * q, f.along === 'u' ? f.at : s); }
  for (const [i, [a, c, d, e]] of P.SIDE_STAIR.landings.entries()) for (const p of [0.3, 0.7]) for (const q of [0.3, 0.7]) eyes(1, a + (c - a) * p, P.SIDE_STAIR.flights[i].high, d + (e - d) * q);
  for (const level of [0, 1]) for (const v of [-10, -11.4, -12.4]) for (const u of [-32.6, -31.4]) eyes(level, u, level ? P.FLOORS.upper : P.FLOORS.lower, v);
}
if (SET === 'hall') for (let u = -60; u <= 60; u += 4) for (const v of [2.4, -0.5, -3.2, -6.4, -8.8]) for (const h of [1.6, 2.6]) places.push([1, u + (h > 2 ? 2 : 0), F[2] + h, v]);
const sides = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0]];
window.found = null;
(async () => {
  const cells = new Map(), skipped = [];
  let level = -1, pictures = 0;
  const t0 = performance.now();
  for (const [l, u, y, v] of places) {
    if (l !== level) { level = l; await look({ level, to: 'west', at: [20, 1.6, -4.2] }); }
    const [x, z] = w(u, v);
    eye.position.set(x, base + y, z);
    const swaps = [], hidden = [];
    g.scene.traverseVisible((o) => {
      if (o.isPoints || o.isSprite || o.isLine) { hidden.push(o); return; }
      if (!o.isMesh) return;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      if (m.transparent || m.opacity < 1 || m.colorWrite === false || o.geometry.attributes.aAt) hidden.push(o); else swaps.push([o, o.material, paint[m.side]]);
    });
    for (const o of hidden) o.visible = false;
    for (const q of swaps) q[0].material = q[2];
    const local = new Map();
    let bad = 0;
    for (const d of sides) {
      const [du, dy, dv] = d, dx = st.tx * du - st.tz * dv, dz = st.tz * du + st.tx * dv;
      eye.up.set(0, 1, 0);
      if (dy) eye.up.set(st.tx, 0, st.tz);
      eye.lookAt(x + dx, base + y + dy, z + dz);
      eye.updateMatrixWorld();
      r.setRenderTarget(target); r.setClearColor(0, 0); r.clear(); r.render(g.scene, eye);
      r.readRenderTargetPixels(target, 0, 0, N, N, data);
      pictures++;
      for (let i = 0; i < N * N; i++) {
        const a = data[i * 4 + 3];
        if (a === 1) continue;
        bad++;
        const px = i % N, py = (i / N) | 0;
        let best = Infinity, at = -1;
        for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-2, 0], [2, 0], [0, -2], [0, 2], [-4, 0], [4, 0], [0, -4], [0, 4], [-8, 0], [8, 0], [0, -8], [0, 8]]) {
          const qx = px + ox, qy = py + oy;
          if (qx < 0 || qy < 0 || qx >= N || qy >= N) continue;
          const j = qy * N + qx;
          if (data[j * 4 + 3] !== 1) continue;
          const far = (data[j * 4] - x) ** 2 + (data[j * 4 + 1] - base - y) ** 2 + (data[j * 4 + 2] - z) ** 2;
          if (far < best) { best = far; at = j; }
        }
        if (at < 0) continue;
        const [su, sv] = back(data[at * 4], data[at * 4 + 2]), sy = data[at * 4 + 1] - base;
        const key = `${Math.round(sy * 5) / 5}|${Math.round(sv * 5) / 5}|${Math.round(su / 2) * 2}`;
        const [hu, hv] = back(data[i * 4], data[i * 4 + 2]);
        if (a === 2 && Math.hypot(hu - su, hv - sv, data[i * 4 + 1] - base - sy) < 0.3) continue; // the other side of one thin thing, or the inside of one that the eye is in
        const c = local.get(key) ?? { n: 0, u: su, y: sy, v: sv, side: d, seen: a === 2 ? [hu, data[i * 4 + 1] - base, hv] : null };
        c.n++; local.set(key, c);
      }
    }
    for (const q of swaps) q[0].material = q[1];
    for (const o of hidden) o.visible = true;
    if (bad > N * N * 6 * 0.2) { skipped.push([l, u, y, v]); } else for (const [key, c] of local) {
      const o = cells.get(key) ?? { n: 0, from: 0, best: 0 };
      o.n += c.n; o.from++;
      if (c.n > o.best) Object.assign(o, { best: c.n, at: [c.u, c.y, c.v].map((q) => +q.toFixed(2)), eye: [l, u, +y.toFixed(2), v], side: c.side, seen: c.seen?.map((q) => +q.toFixed(1)) ?? 'nothing' });
      cells.set(key, o);
    }
    await new Promise((q) => setTimeout(q, 0));
  }
  r.setRenderTarget(null);
  const list = [...cells.values()].sort((a, b) => b.n - a.n);
  window.found = JSON.stringify({ places: places.length, skipped: skipped.length, pictures, seconds: +((performance.now() - t0) / 1000).toFixed(1), cells: list.length, list: [...list.filter((c) => c.seen !== 'nothing').slice(0, 300), ...list.filter((c) => c.seen === 'nothing').slice(0, 100)] });
})().catch((e) => { window.found = `ERROR ${e.stack}`; });
return 'WAIT';
