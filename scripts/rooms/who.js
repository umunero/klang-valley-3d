// Which object is it: at one eye, every visible mesh gets a number; prints who owns the dots seen from behind, and where they are.
const T = await import('/node_modules/.vite/deps/three.js'), g = game, s = window.S, st = s.st, r = g.renderer, N = 720, data = new Float32Array(N * N * 4), base = st.ys[0];
const EYES = __EYES__, w = (a, b) => [st.x + st.tx * a - st.tz * b, st.z + st.tz * a + st.tx * b];
const back = (x, z) => { const dx = x - st.x, dz = z - st.z; return [dx * st.tx + dz * st.tz, -dx * st.tz + dz * st.tx]; };
const target = new T.WebGLRenderTarget(N, N, { type: T.FloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter }), out = [];
for (const [level, u, y, v] of EYES) {
  await look({ level, to: 'west', at: [20, 1.6, -4.2] });
  const eye = new T.PerspectiveCamera(90, 1, 0.05, 3000), [x, z] = w(u, v), list = [], swaps = [], hidden = [], tally = {};
  eye.position.set(x, base + y, z);
  g.scene.traverseVisible((o) => {
    if (o.isPoints || o.isSprite || o.isLine) { hidden.push(o); return; }
    if (!o.isMesh) return;
    const m = Array.isArray(o.material) ? o.material[0] : o.material;
    if (m.transparent || m.opacity < 1 || m.colorWrite === false || o.geometry.attributes.aAt) { hidden.push(o); return; }
    list.push(o);
    const both = m.side === T.DoubleSide, flip = m.side === T.BackSide;
    swaps.push([o, o.material, new T.ShaderMaterial({ side: T.DoubleSide, vertexShader: `#include <common>
      varying vec3 vP;
      void main() {
        #include <begin_vertex>
        #include <project_vertex>
        vec4 w = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          w = instanceMatrix * w;
        #endif
        vP = (modelMatrix * w).xyz;
      }`, fragmentShader: `varying vec3 vP; void main() { gl_FragColor = vec4(vP, ${list.length}.0 * (${both ? '1.0' : flip ? '(gl_FrontFacing ? -1.0 : 1.0)' : '(gl_FrontFacing ? 1.0 : -1.0)'})); }` })]);
  });
  for (const o of hidden) o.visible = false;
  for (const q of swaps) q[0].material = q[2];
  for (const [du, dy, dv] of [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0]]) {
    const dx = st.tx * du - st.tz * dv, dz = st.tz * du + st.tx * dv;
    eye.up.set(0, 1, 0); if (dy) eye.up.set(st.tx, 0, st.tz);
    eye.lookAt(x + dx, base + y + dy, z + dz); eye.updateMatrixWorld();
    r.setRenderTarget(target); r.setClearColor(0, 0); r.clear(); r.render(g.scene, eye); r.readRenderTargetPixels(target, 0, 0, N, N, data);
    for (let i = 0; i < N * N; i++) {
      const id = data[i * 4 + 3];
      if (id >= 0) continue;
      const o = list[-id - 1], [hu, hv] = back(data[i * 4], data[i * 4 + 2]), names = [];
      for (let p = o; p; p = p.parent) names.push(p.name || p.type);
      const c = o.geometry.attributes.position.count, key = `${names.slice(0, 3).join('<')} ${c}${o.isInstancedMesh ? ' x' + o.count : ''}`;
      const t = tally[key] ??= { n: 0, u: [1e9, -1e9], y: [1e9, -1e9], v: [1e9, -1e9] };
      t.n++; for (const [k, q] of [['u', hu], ['y', data[i * 4 + 1] - base], ['v', hv]]) { t[k][0] = Math.min(t[k][0], +q.toFixed(2)); t[k][1] = Math.max(t[k][1], +q.toFixed(2)); }
    }
  }
  r.setRenderTarget(null); r.setClearColor(0, 1);
  for (const q of swaps) { q[0].material = q[1]; q[2].dispose(); }
  for (const o of hidden) o.visible = true;
  out.push([[level, u, y, v], tally]);
}
return JSON.stringify(out, null, 0);
