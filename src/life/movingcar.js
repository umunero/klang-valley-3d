// Draws one car whose parts move. plain: for weak devices. trees: the picture of what stands around, see dev/trees.js. The Fleet draws many cars that only roll; this one costs more, so it is for cars that somebody looks at from near by.
//
//   const car = new MovingCar(parent, movingShape({ id: 'kancil' }), { color: 0xa3201f, shadows: true });
//   car.show(pose, state)   once per picture. pose: see restPose() in carmoves.js, state: { brake, signal, lights, back }, 0 to 1, signal also -1.
// Where it stands: car.group.position and car.group.rotation, forward is +x.

import * as THREE from 'three';
import { geometryOf } from '../world/built.js';
import { glassMaterial, richMaterial } from '../world/materials.js';
import { shared, tune } from '../world/shade.js';
import { ALL, BONE, BONES, LOOSE } from './carparts.js';
import { C, CABIN_MIRROR, CABIN_TOP, CABIN_VIEW, CLOTH_TOP, HOOD_TOP, LACQUER, RAW, cabinLight, cabinPaint, cabinVertex, hoodSky } from './cabinpaint.js';
import { bonesOf } from './carmoves.js';
import { CAR_GLSL, K, MODELS, SOLID, carPaint } from './carshapes.js';
import { CAR_FIELD, CAR_SKY, CAR_TOP, PLAIN_TOP, carLight, plainLight } from './carshine.js';
import { PANE, beams } from './fleet.js';
import { OUTSIDE_TOP, ZINC, outsidePaint } from './outsidepaint.js';
import { LAMP_TOP } from './sagalamps.js';
import { LEVERS, LEVER_TOP, leversOf } from './sagalevers.js';

const TOP = /* glsl */ `
attribute vec4 aMore; // the last number says which part a point belongs to
${LEVER_TOP}uniform mat4 uBones[${BONES}];
uniform vec4 uApart[${ALL}]; // how far each part is moved away from its place when the car is taken apart, see apart.js, and 0 for one that is not shown, 1 for one that is, 2 for the one that somebody has picked
uniform float uBare; // 0 whole, 1 taken apart: then the light gets to all of it
int partOf() { return int(aMore.w + 0.5); }
uniform vec4 uCrank; // how far the cranks of the rear windows are turned, right and left, and where their axle is, see joints.crank in sagacranks.js
int boneOf() { int i = partOf(); return i < ${BONES} ? i : i < ${LOOSE.crankRight} ? 0 : i - ${LOOSE.crankRight - BONE.door - 2}; } // what does not move on its own stands with the body, a crank with its door
vec2 cranked(vec2 p) { float a = partOf() == ${LOOSE.crankRight} ? uCrank.x : uCrank.y; return vec2(p.x * cos(a) - p.y * sin(a), p.x * sin(a) + p.y * cos(a)); }
bool onArm() { return partOf() >= ${LOOSE.crankRight} && distance(aMore.xy, uCrank.zw) < 0.001; } // its knob stands on a place of its own: that is only carried round
`;
const MORE = 'varying vec4 vCar, vSkin; varying float vUnder; flat varying vec2 vWay; flat varying vec3 vBowl;'; // the same as in fleet.js, and how much of the light a place does not get, see below
// Below the car and on the inner side of its wheels hardly any light comes from the sky. A piece of vinyl can say so itself: its shade counts from 2 on instead of from 0, or from 4 on where the bright ground outside still shines in. p: a place on the car. uWheels: where the axles are, their radius, and how far out the wheels stand
const UNDER = /* glsl */ `
float underCar(vec3 p) {
  float out_ = abs(p.z) - uWheels.w;
  if (partOf() >= ${BONE.wheel} && partOf() < ${BONE.wheel + 4}) return 1.0 - smoothstep(-0.05, 0.01, out_);
  return (1.0 - smoothstep(0.25, 0.33, p.y)) * (1.0 - smoothstep(-0.16, -0.1, out_)) * smoothstep(-0.86, -0.76, p.x - uWheels.y) * (1.0 - smoothstep(0.45, 0.53, p.x - uWheels.x));
}
// 1 for somebody who looks in from outside, 0 for one who sits in the car. Out there the eye is used to the daylight, and so is a camera: behind the glass the cabin is far darker then than on a photo that was taken in it
vec3 eyeOf() { return (cameraPosition - modelMatrix[3].xyz) * mat3(modelMatrix); }
float fromOutside() {
  vec3 eye = eyeOf();
  return smoothstep(0.0, 0.25, max(max(eye.x - 0.75, -1.35 - eye.x), max(eye.y - 1.4, abs(eye.z) - 0.68)));
}
`;
const CARRIES = `bool carries(int k) { return ${[K.deep, K.cast, K.vinyl, K.weave, C.strap, C.hide, C.cloth, C.felt, C.hard, C.tweed, C.skin, C.flesh, C.linen, C.lining, LACQUER, RAW, ZINC.kind].map((k) => `k == ${k}`).join(' || ')}; } // surfaces that carry how little light gets to them\n`;
const PLACE = `if (leverOf() > 0) transformed = aMore.xyz + levered(transformed - aMore.xyz); if (partOf() >= ${LOOSE.crankRight}) transformed.xy = uCrank.zw + cranked(aMore.xy - uCrank.zw) + (onArm() ? cranked(transformed.xy - aMore.xy) : transformed.xy - aMore.xy); transformed = ((uBones[boneOf()] * vec4(transformed, 1.0)).xyz + uApart[partOf()].xyz) * min(uApart[partOf()].w, 1.0);`;
const SHOWN = `if (partOf() != ${BONE.body} && carries(int(aInfo.x + 0.5))) vM.x *= 1.0 - 0.85 * uBare; if (uApart[partOf()].w > 1.5) vPaint.rgb = mix(vPaint.rgb, vec3(1.0, 0.7, 0.08), 0.62);`;
const ON_WHEEL = `aMore.w > ${BONE.wheel}.0 - 0.5 && aMore.w < ${BONE.wheel + 3}.5`; // there the pattern of the tyre needs the place from the axle
const AJAR = `(boneOf() >= ${BONE.door} && boneOf() <= ${BONE.door + 3} ? clamp((1.0 - uBones[boneOf()][0].x) * 1.8, 0.0, 1.0) : 0.0)`; // how far the door is open that a point belongs to
const OPEN = `max(uBare, clamp((4.0 - uBones[${BONE.door}][0].x - uBones[${BONE.door + 1}][0].x - uBones[${BONE.door + 2}][0].x - uBones[${BONE.door + 3}][0].x) * 1.8, 0.0, 1.0))`; // 1 when a door stands open: then the sun comes in there too
const BESIDE = `(clamp((1.0 - uBones[${BONE.door} + (position.z > 0.0 ? 0 : 1) + (position.x > -0.17 ? 0 : 2)][0].x) * 1.8, 0.0, 1.0) * smoothstep(0.2, 0.62, abs(position.z)) * mix(0.2, 1.0, smoothstep(0.38, 0.78, position.y + 0.25 * max(normal.y, 0.0))))`; // the light that comes in where the next door is open: less down at the sill, unless a place looks up
const LEAF = `(boneOf() >= ${BONE.door} && boneOf() <= ${BONE.door + 3})`;
const NEXT = `(transformed.x < 0.0 && transformed.x > -0.3 ? clamp((1.0 - uBones[boneOf() < ${BONE.door + 2} ? boneOf() + 2 : boneOf() - 2][0].x) * 1.8, 0.0, 1.0) : 0.0)`; // the same for the other door on that side, which uncovers the edge that both share
const TANK = `max(uBare, clamp((1.0 - uBones[${BONE.flap}][0].x) * 1.8, 0.0, 1.0))`; // and for the flap of the petrol: it, and the bowl behind it
// The sheet metal at the edges of the doors and around their openings, told by its second number, see APART in sagaedge.js: no light gets there while the door is shut. And the skin of an open door is painted up to its edge: the dark line of the gap is only there where a gap is.
const EDGES = `if (int(aInfo.x + 0.5) == ${LACQUER} && vM.y < -5.0) vM.x = mix(0.96, vM.x, clamp((${LEAF} ? max(max(${AJAR}, ${NEXT}), uBare) : boneOf() == ${BONE.flap} || transformed.x < -1.17 ? ${TANK} : ${OPEN}) * 4.0, 0.0, 1.0)); if (int(aInfo.x + 0.5) == ${K.paint} && (${LEAF} || boneOf() == ${BONE.flap}) && vM.x > -10.0) vM.x += (vM.x > 0.0 ? 0.005 : -0.0075) * max(${LEAF} ? ${AJAR} : ${TANK}, uBare);`;
// The glass from near by. The photos of the real car were taken through a polarising filter, as is usual for cars: it takes the glare off the front and the rear window, and leaves the side windows their blue.
// So does this: x and y of `f` are what two faces of glass throw back of the light that swings across the way it takes, and of the rest
const clear = (share) => ({
  top: `${CAR_FIELD}
// On the photos one looks at the big windows at flat angles, and there the sky stands in them. steep: how much one looks down through a pane instead. overhead: the same for the sky right above
float across, steep, overhead;
float lookAt(vec3 d, vec3 n) {
  float c = abs(dot(d, n)), leans = smoothstep(0.55, 0.7, abs(n.y)); // only the windscreen and the rear window lean like that
  across = abs(dot(normalize(cross(d, n) + 1e-5), vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1])));
  steep = leans * smoothstep(0.57, 0.75, c) * smoothstep(0.15, 0.4, across);
  overhead = leans * smoothstep(0.62, 0.84, c);
  return c;
}
float glare(vec3 d, vec3 n) {
  float c = abs(dot(d, n)), t = sqrt(1.0 - (1.0 - c * c) / 2.31);
  vec2 f = vec2((c - 1.52 * t) / (c + 1.52 * t), (t - 1.52 * c) / (t + 1.52 * c));
  f *= f;
  f = 2.0 * f / (1.0 + f);
  return mix(f.y, mix(f.x, 0.06, steep), mix(0.5, across * across, 0.95));
}
// The sun in flat glass is a small bright disc with a faint light around it
vec3 glint(float hit) { return uSunPower * sunLeft * (pow(max(hit, 0.0), 9000.0) * 120.0 + pow(max(hit, 0.0), 500.0) * 1.5); }
// The sky as the real windows show it: over the trees hazy, higher up a deep blue, close to the sun and right overhead less so. Measured in eight photos. near: 1 close to the sun
vec3 tone;
vec3 blue(vec3 r, float near) {
  vec3 high = mix(vec3(7.5, 4.95, 3.1), vec3(0.5, 1.3, 1.6), near) * mix(vec3(1.0), vec3(0.42, 0.34, 0.27), steep);
  return mix(vec3(0.85, 0.8, 0.55), mix(high, vec3(2.0, 1.5, 1.2) * mix(vec3(1.0), vec3(0.45, 0.4, 0.32), overhead), smoothstep(0.84, 0.93, r.y)), smoothstep(0.42, 0.72, r.y));
}`,
  // The bright light around the sun keeps its own colour, or the windows would be pink where the sky changes from the one blue to the other
  seen: `(lookAt(dir, wn), sunIs = uSun, tone = blue(r, smoothstep(0.93, 0.985, dot(r, uSun))), halo = vec3(1.7, 1.4, 1.4) * blue(r, 1.0) / tone, ${share.toFixed(2)} * (carSky(r, 0.0) * tone + glint(dot(r, uSun))))`,
  mirror: 'glare(dir, wn) / min(1.0, diffuseColor.a + fres * 0.6 * dull)', // what it throws back is not made weaker by how clear it is
  tint: 'vec4(0.0, 0.004, 0.003, 0.28)',
});
const NORMAL = 'if (leverOf() > 0) objectNormal = levered(objectNormal); if (onArm()) objectNormal.xy = cranked(objectNormal.xy); objectNormal = mat3(uBones[boneOf()]) * objectNormal;';
// The inner side of a bonnet, boot lid or petrol flap that is shut is not drawn, nor the lining of a boot that is shut: nobody sees it, and where one looks along its walls and ribs they came through the paint before them as single dark dots.
const shutAt = (bone, how = 0.9999) => `dot(uBones[${bone}][0].xyz, uBones[0][0].xyz) > ${how}`;
const WORN = `partOf() == ${LOOSE.strap} && uBones[${BONE.driver}][0].x != 0.0 && uApart[${BONE.driver}].w > 0.5`; // the belt hangs at the pillar only while nobody wears it
// The painted sheet at the edge of a door came through in the same way: it is not drawn while both doors on its side are shut and the eye is outside on that side. From inside one sees a little of it beside the board.
const INSIDE = `if (uBare < 0.02 && int(aInfo.x + 0.5) == ${LACQUER} && vM.y < -5.0 && ${LEAF} && ${shutAt('boneOf()', 0.99999)} && ${shutAt(`boneOf() < ${BONE.door + 2} ? boneOf() + 2 : boneOf() - 2`, 0.99999)} && eyeOf().z * sign(transformed.z) > 0.9) transformed = vec3(0.0);`;
const HIDDEN = `if (${WORN}) transformed = vec3(0.0); if (uBare < 0.02 && ((partOf() == ${BONE.bonnet} && carries(int(aInfo.x + 0.5)) && ${shutAt(BONE.bonnet)}) || (((partOf() == ${BONE.lid} && carries(int(aInfo.x + 0.5))) || partOf() == ${LOOSE.boot}) && ${shutAt(BONE.lid)}) || (partOf() == ${BONE.flap} && carries(int(aInfo.x + 0.5)) && ${shutAt(BONE.flap)}))) transformed = vec3(0.0); ${INSIDE}`;

const BARE = new THREE.DataTexture(new Uint8Array(4), 1, 1); // nothing stands around, see CAR_FIELD in carshine.js
BARE.needsUpdate = true;

export class MovingCar {
  constructor(parent, { solid, glass, joints }, { color, plate = 1234, shadows = false, plain = false, trees = null } = {}) {
    this.joints = joints;
    this.model = MODELS[joints.id];
    this.bones = new Float32Array(BONES * 16);
    this.apart = new Float32Array(ALL * 4); // see apart.js
    for (let i = 3; i < this.apart.length; i += 4) this.apart[i] = 1;
    this.levers = new Float32Array(LEVERS * 4); // a quaternion for each, see sagalevers.js
    for (let i = 3; i < this.levers.length; i += 4) this.levers[i] = 1;
    const uniforms = { uBones: { value: this.bones }, uApart: { value: this.apart }, uBare: { value: 0 }, uDoors: { value: new THREE.Vector4() }, uLevers: { value: this.levers }, uSigns: { value: 0 }, uCrank: { value: new THREE.Vector4(0, 0, ...(joints.crank?.axle ?? [0, 0])) }, uCar: { value: new THREE.Vector4(0, 0, 0, plate) }, uHood: { value: new THREE.Vector4(joints.bonnet.x, joints.bonnet.y, 1, 0) }, uTint: { value: new THREE.Vector4() }, uWheels: { value: new THREE.Vector4(...joints.axles, joints.radius, joints.track[0]) }, uTrees: { value: trees ?? BARE }, uBack: { value: 0 }, uWindows: { value: joints.windows.map((w) => new THREE.Vector4(...w)) }, uWide: { value: new THREE.Vector4(...joints.windows.flatMap((w) => w.slice(4))) }, uMirrors: { value: BARE }, uMirrorGain: { value: 1 }, uMirrorAt: { value: [0, 1, 2].map(() => new THREE.Vector4()) }, uGlass: { value: Array.from({ length: 6 }, () => new THREE.Vector4()) } }; // the last four: see carmirrors.js
    this.uniforms = uniforms;
    this.color(color ?? this.model.colors[0][0]);
    const paint = richMaterial(plain ? 'moving-plain' : 'moving', {
      uniforms, vertexTop: `${TOP}${CARRIES}${CLOTH_TOP}${MORE} uniform vec4 uCar, uTint, uWheels;${UNDER}`, normal: NORMAL,
      options: { side: THREE.DoubleSide }, // what is open can be seen from behind
      vertex: `vWay = normalize(modelMatrix[0].xz); vBowl = aMore.xyz;
        vSkin = vec4(${ON_WHEEL} ? vec3(transformed.x - (aMore.w < 2.5 ? uWheels.x : uWheels.y), transformed.y - uWheels.z, transformed.z) / uWheels.z : transformed, uTint.w); vPaint.rgb = mix(vPaint.rgb, vPaint.rgb * uTint.rgb, aInfo.w / 255.0); vCar = uCar; vUnder = 0.9 * (1.0 - uBare) * underCar(transformed); if (int(aInfo.x + 0.5) == ${K.vinyl} && vM.x > 1.9) { float ahead = step(3.9, vM.x); vM.x -= 2.0 + 2.0 * ahead; vUnder = mix(0.94, 0.5, ahead) * (1.0 - uBare); } if (inner(int(aInfo.x + 0.5))) vUnder = 0.72 * (1.0 - ${OPEN}) * fromOutside(); ${cabinVertex(AJAR, OPEN, BESIDE)} ${EDGES} ${SHOWN} ${PLACE} ${HIDDEN}`,
      top: `${MORE}\n${plain ? `vec3 skyLight(vec3 d);\nuniform vec4 uTint;\nbool underHood = false;\n${PLAIN_TOP}` : HOOD_TOP + CAR_TOP.replace(CAR_SKY, CAR_FIELD).replace('vec3 carSky(', 'vec3 openSky(').replace('vec3 lampInside(', 'vec3 otherLamp(') + LAMP_TOP + hoodSky('vSkin', 'vWay')}${CAR_GLSL}\n${OUTSIDE_TOP}${CABIN_TOP}${CABIN_VIEW}${CABIN_MIRROR}`, color: carPaint('vCar', 'step(0.5, vSkin.w)', 'vSkin.xyz') + cabinPaint('vSkin.xyz', 'step(0.5, vSkin.w)') + `{ int k = int(vInfo.x + 0.5); ${outsidePaint('vSkin.xyz')} }`,
      light: (plain ? '' : 'sunIs = uSun;\n') + 'if (!cabin) skyLeft *= 1.0 - vUnder;\n' + cabinLight('vSkin.xyz', 'vWay', plain ? 'skyLight(vec3(r.x, max(r.y, 0.03), r.z)) * mix(0.3, 1.0, step(0.0, r.y))' : 'carSky(r, dull)') + 'if (cabin) { float left = 1.0 - vUnder * (1.0 - uNight); diffuseColor.rgb *= left; glow *= left; }\n' + (plain ? plainLight('vSkin.xyz', 'vBowl').replace('vM.x < 1.0 ?', 'vM.x < 1.0 || vM.x > 2.0 ?') : carLight('vSkin.xyz', 'vWay', 'vBowl', true)),
    });
    paint.shadowSide = THREE.DoubleSide; // with the back sides alone light gets through where two parts touch: a bright line in the fold of a seat
    // First the panes that are seen from inside, on the far side of the car, then the near ones. In one go it would be chance which one covers the other, and they would show stripes
    const panes = [[THREE.BackSide, 'far', 0.12], [THREE.FrontSide, 'near', 1]].map(([side, word, share]) => Object.assign(glassMaterial(`moving-${plain ? 'plain' : word}`, { uniforms, vertexTop: TOP, vertex: PLACE, normal: NORMAL, tint: PANE, ...(plain ? {} : clear(share)) }), { side }));
    const shadow = tune(new THREE.MeshDepthMaterial(), 'moving-shadow', { uniforms, vertexTop: TOP, vertex: `${PLACE} if (${WORN}) transformed = vec3(0.0);` });
    this.materials = [paint, ...panes, shadow];
    this.group = new THREE.Group();
    parent.add(this.group);
    const body = new THREE.Mesh(geometryOf(solid), paint), sheets = geometryOf(glass), windows = panes.map((pane) => new THREE.Mesh(sheets, pane));
    for (const geometry of [body.geometry, sheets]) {
      geometry.computeBoundingSphere();
      geometry.boundingSphere.radius += 3; // open doors reach further, and even more what is taken apart
    }
    windows.forEach((sheet, i) => { sheet.renderOrder = 7 + i / 2; });
    if (shadows) {
      body.castShadow = body.receiveShadow = true;
      body.customDepthMaterial = shadow;
    }
    // The light of the head lamps on the road
    this.beam = beams(1);
    const b = this.beam.data.array;
    b[0] = this.model.length / 2 - 0.1;
    b[6] = 13;
    b[7] = this.model.width * 0.62;
    this.beam.mesh.geometry.instanceCount = 1;
    this.body = body;
    this.group.add(body, ...windows, this.beam.mesh);
  }

  color(hex) {
    this.uniforms.uTint.value.set(((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255, SOLID.has(hex) ? 0 : 1); // the last one: metallic
  }

  show(pose, { brake = 0, signal = 0, lights = 0, back = 0, signs = 0 }) {
    bonesOf(this.joints, pose, this.bones);
    if (this.joints.levers) leversOf(pose, this.levers);
    this.uniforms.uSigns.value = signs;
    const doors = this.uniforms.uDoors.value;
    for (let i = 0; i < 4; i++) doors.setComponent(i, Math.min(1, (1 - this.bones[(BONE.door + i) * 16]) * 1.8));
    const hood = this.uniforms.uHood.value, open = Math.atan2(this.bones[BONE.bonnet * 16 + 1], this.bones[BONE.bonnet * 16]) - 0.187; // shut it slopes down to the front
    hood.z = Math.cos(open);
    hood.w = this.uniforms.uBare.value > 0.02 ? -1 : Math.sin(open); // taken apart there is no bonnet above the engine
    const { crank } = this.joints, turned = this.uniforms.uCrank.value;
    if (crank) {
      turned.x = -pose.windows[2] * crank.turns * 2 * Math.PI; // both go the same way round in the car: from the front down and back
      turned.y = -pose.windows[3] * crank.turns * 2 * Math.PI;
    }
    const car = this.uniforms.uCar.value;
    car.x = brake;
    car.y = signal;
    car.z = lights;
    this.uniforms.uBack.value = back;
    this.beam.mesh.visible = lights > 0.02 && shared.uNight.value > 0.01;
    if (this.beam.mesh.visible) {
      this.beam.data.array[5] = lights;
      this.beam.data.needsUpdate = true;
    }
  }

  dispose() {
    this.group.removeFromParent();
    this.group.traverse((o) => o.geometry?.dispose());
    this.beam.mesh.material.dispose();
    for (const m of this.materials) m.dispose();
  }
}
