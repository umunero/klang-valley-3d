// What the Proton Saga of 1990 has outside besides paint, chrome and glass: the rubber of its tyres and strips, the silver of its wheel covers, and the yellow zinc of the hooks for its doors. Only the page that shows one car loads this. Its light: carLight() in carshine.js.
// All was compared with photos of one restored car, see docs/handover/saga.md.

export const OUTSIDE = 60; // from here on a kind of surface is painted here, those below it in cabinpaint.js and carshapes.js
// A place on a tyre carries how far across it lies: -1 at the wall inside, 1 at the one outside
export const TYRE = { hex: 0x1b1b1c, kind: OUTSIDE, shady: true }, SILVER = { hex: 0x9aa2b2, kind: OUTSIDE + 1 }, STRIP = { hex: 0x151618, kind: OUTSIDE + 2 };
// Yellow zinc, of the hooks that hold the doors. A place on it carries how golden it is, 0 to 1: pale where it is flat, golden at the rim and where it is bent
export const ZINC = { hex: 0xd6d2bc, kind: OUTSIDE + 3, shady: true };

// Above the main part of the shader. q: the place on the wheel, its radius is 1. a: how far across the tyre, see above.
export const OUTSIDE_TOP = /* glsl */ `
float satin = 0.0; // how much something black shines softly, like rubber
// The tread of the photos: three grooves around it, cuts that go in from both shoulders, a little bent, and short slanting ones in the two ribs between
float treadOf(vec3 q, float a) {
  float s = abs(a), wa = fwidth(a) + 0.002, turn = atan(q.y, q.x) * 13.369, wt = (length(vec2(dFdx(q.x), dFdy(q.x))) + length(vec2(dFdx(q.y), dFdy(q.y)))) * 13.369 + 0.01;
  float groove = 1.0 - smoothstep(0.026, 0.026 + wa, min(s, abs(s - 0.29)));
  bool rib = s < 0.29;
  float at_ = fract(rib ? turn * 1.5 + sign(a) * (0.25 + s * 2.6) : turn + 0.5 * step(0.0, a) + (s - 0.3) * (s - 0.3) * 1.7) - 0.5, wide = rib ? 0.038 : 0.05;
  float cut = 1.0 - smoothstep(wide, wide + wt, abs(at_)), ends = rib ? smoothstep(0.06, 0.06 + wa, s) * smoothstep(0.235 + wa, 0.235, s) : smoothstep(0.345, 0.345 + wa, s);
  cut = mix(cut, wide * 2.0, smoothstep(0.35, 0.9, wt)) * ends * (rib ? 0.75 : 1.0);
  return 1.0 - 0.82 * max(mix(groove, 0.12, smoothstep(0.1, 0.4, wa)), cut * 0.8);
}
`;
export const outsidePaint = (skin) => /* glsl */ `
if (k == ${TYRE.kind}) {
  // Rubber: black and a little dusty where it runs on the road, and its walls shine softly
  vec3 q = ${skin};
  float far = length(q.xy), run = smoothstep(0.945, 0.965, far);
  diffuseColor.rgb = lin(vPaint.rgb) * mix(vec3(1.0), vec3(3.0, 2.8, 2.65), run) * (run > 0.5 ? treadOf(q, vM.x) : tyre(q));
  satin = 1.0 - 0.8 * run;
} else if (k == ${SILVER.kind}) {
  // Silver paint on plastic under clear coat. Down at the slots less light gets in
  float far = length((${skin}).xy), deep = smoothstep(0.568, 0.558, far) * smoothstep(0.46, 0.53, far);
  diffuseColor.rgb = lin(vPaint.rgb) * (1.0 - 0.3 * deep);
  flake = 0.68;
  coat = 0.6 * (1.0 - deep);
} else if (k == ${STRIP.kind}) {
  // The strips along the car: rubber that somebody has cared for
  diffuseColor.rgb = lin(vPaint.rgb);
  satin = 1.0;
} else if (k == ${ZINC.kind}) {
  // Steel with a skin of yellow zinc: pale with a little green, golden at the rim, and lighter and darker in broad soft bands, as a pressed plate mirrors its surroundings
  vec3 q = ${skin};
  float cloud = 0.5 * sin(dot(q, vec3(70.0, 150.0, 90.0)) + 1.6 * sin(dot(q, vec3(120.0, -80.0, 160.0))));
  diffuseColor.rgb = lin(vPaint.rgb) * (1.0 - clamp(vM.x, 0.0, 1.0)) * mix(vec3(0.93, 1.02, 0.78), vec3(1.22, 0.92, 0.36), clamp(vM.y + cloud * 0.35, 0.0, 1.0)) * mix(0.55, 1.2, smoothstep(-0.42, 0.3, cloud));
  mirror = 0.74;
}
`;
