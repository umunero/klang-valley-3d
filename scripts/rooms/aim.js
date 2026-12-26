// aim({ level, eye: [u, y, v], at: [u, y, v], fov }, holes): a free camera by places of the plan (heights over the lower rails). holes: paint what is seen from behind (pink)
// and where nothing is (light blue) instead.
const T = await import('/node_modules/.vite/deps/three.js'), g = game, s = window.S, st = s.st, w = (a, b) => [st.x + st.tx * a - st.tz * b, st.z + st.tz * a + st.tx * b];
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
  }`, fragmentShader: `varying vec3 vP; void main() { vec3 n = normalize(cross(dFdx(vP), dFdy(vP))); vec3 c = vec3(0.35 + 0.3 * abs(n.x) + 0.15 * abs(n.y)); bool front = ${kind === 'both' ? 'true' : kind === 'front' ? 'gl_FrontFacing' : '!gl_FrontFacing'}; gl_FragColor = vec4(front ? c : vec3(1.0, 0.0, 0.8), 1.0); }` });
const paint = { [T.FrontSide]: make('front'), [T.BackSide]: make('back'), [T.DoubleSide]: make('both') };
window.aim = async (v, holes) => {
  if (!holes) await look({ level: v.level, to: 'west', at: [20, 1.6, -4.2], fov: v.fov ?? 60 });
  const c = g.camera, [x, z] = w(v.eye[0], v.eye[2]), [ax, az] = w(v.at[0], v.at[2]), base = st.ys[0];
  c.fov = v.fov ?? 60; c.updateProjectionMatrix(); c.position.set(x, base + v.eye[1], z); c.up.set(0, 1, 0);
  c.lookAt(ax, base + v.at[1], az);
  g.trains.update(c);
  if (!holes) { for (let i = 0; i < 14; i++) { g.gone = 0.1; g.render(); } return ''; }
  const swaps = [], hidden = [];
  g.scene.traverseVisible((o) => {
    if (o.isPoints || o.isSprite || o.isLine) { hidden.push(o); return; }
    if (!o.isMesh) return;
    const m = Array.isArray(o.material) ? o.material[0] : o.material;
    if (m.transparent || m.opacity < 1 || m.colorWrite === false || o.geometry.attributes.aAt) hidden.push(o); else swaps.push([o, o.material, paint[m.side]]);
  });
  for (const o of hidden) o.visible = false;
  for (const q of swaps) q[0].material = q[2];
  const r = g.renderer, W = innerWidth, H = innerHeight, t = new T.WebGLRenderTarget(W, H), d = new Uint8Array(W * H * 4);
  c.updateMatrixWorld(); r.setRenderTarget(t); r.setClearColor(0x40c0ff, 1); r.clear(); r.render(g.scene, c); r.readRenderTargetPixels(t, 0, 0, W, H, d); r.setRenderTarget(null); r.setClearColor(0x000000, 1); t.dispose();
  for (const q of swaps) q[0].material = q[1];
  for (const o of hidden) o.visible = true;
  const k = document.createElement('canvas'); k.width = W; k.height = H;
  const e = k.getContext('2d'), p = e.createImageData(W, H);
  for (let y = 0; y < H; y++) p.data.set(d.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4);
  for (let i = 3; i < p.data.length; i += 4) p.data[i] = 255;
  e.putImageData(p, 0, 0);
  return k.toDataURL('image/jpeg', 0.9);
};
return 'aim ready';
