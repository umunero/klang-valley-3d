// Draws one car whose parts move. plain: for weak devices. The Fleet draws many cars that only roll; this one costs more, so it is for cars that somebody looks at from near by.
//
//   const car = new MovingCar(parent, movingShape({ id: 'kancil' }), { color: 0xa3201f, shadows: true });
//   car.show(pose, state)   once per picture. pose: see restPose() in carmoves.js, state: { brake, signal, lights }, 0 to 1, signal also -1.
// Where it stands: car.group.position and car.group.rotation, forward is +x.

import * as THREE from 'three';
import { geometryOf } from '../world/built.js';
import { glassMaterial, richMaterial } from '../world/materials.js';
import { shared, tune } from '../world/shade.js';
import { BONE, BONES } from './carparts.js';
import { bonesOf } from './carmoves.js';
import { CAR_GLSL, MODELS, SOLID, carPaint } from './carshapes.js';
import { CAR_SKY, CAR_TOP, PLAIN_TOP, carLight, plainLight } from './carshine.js';
import { PANE, beams } from './fleet.js';

const TOP = /* glsl */ `
attribute vec4 aMore; // the last number says which part a point belongs to
uniform mat4 uBones[${BONES}];
`;
const MORE = 'varying vec4 vCar, vSkin; flat varying vec2 vWay; flat varying vec3 vBowl;'; // the same as in fleet.js
const PLACE = 'transformed = (uBones[int(aMore.w + 0.5)] * vec4(transformed, 1.0)).xyz;';
const ON_WHEEL = `aMore.w > ${BONE.wheel}.0 - 0.5 && aMore.w < ${BONE.wheel + 3}.5`; // there the pattern of the tyre needs the place from the axle
const NORMAL = 'objectNormal = mat3(uBones[int(aMore.w + 0.5)]) * objectNormal;';

export class MovingCar {
  constructor(parent, { solid, glass, joints }, { color, plate = 1234, shadows = false, plain = false } = {}) {
    this.joints = joints;
    this.model = MODELS[joints.id];
    this.bones = new Float32Array(BONES * 16);
    const uniforms = { uBones: { value: this.bones }, uCar: { value: new THREE.Vector4(0, 0, 0, plate) }, uTint: { value: new THREE.Vector4() }, uWheels: { value: new THREE.Vector4(...joints.axles, joints.radius) } };
    this.uniforms = uniforms;
    this.color(color ?? this.model.colors[0][0]);
    const paint = richMaterial(plain ? 'moving-plain' : 'moving', {
      uniforms, vertexTop: `${TOP}${MORE} uniform vec4 uCar, uTint, uWheels;`, normal: NORMAL,
      options: { side: THREE.DoubleSide }, // what is open can be seen from behind
      vertex: `vWay = normalize(modelMatrix[0].xz); vBowl = aMore.w < 0.5 ? aMore.xyz : vec3(0.0);
        vSkin = vec4(${ON_WHEEL} ? vec3(transformed.x - (aMore.w < 2.5 ? uWheels.x : uWheels.y), transformed.y - uWheels.z, transformed.z) / uWheels.z : transformed, uTint.w); vPaint.rgb = mix(vPaint.rgb, vPaint.rgb * uTint.rgb, aInfo.w / 255.0); vCar = uCar; ${PLACE}`,
      top: `${MORE}\n${plain ? PLAIN_TOP : CAR_TOP}${CAR_GLSL}`, color: carPaint('vCar', 'step(0.5, vSkin.w)', 'vSkin.xyz'),
      light: plain ? plainLight('vSkin.xyz', 'vBowl') : carLight('vSkin.xyz', 'vWay', 'vBowl'),
    });
    paint.shadowSide = THREE.BackSide;
    const pane = glassMaterial(plain ? 'moving-plain' : 'moving', { uniforms, vertexTop: TOP, vertex: PLACE, normal: NORMAL, ...(plain ? {} : { top: CAR_SKY, seen: 'carSky(r, 0.0) + carSun(r, uSun)' }), tint: PANE });
    const shadow = tune(new THREE.MeshDepthMaterial(), 'moving-shadow', { uniforms, vertexTop: TOP, vertex: PLACE });
    this.materials = [paint, pane, shadow];
    this.group = new THREE.Group();
    parent.add(this.group);
    const body = new THREE.Mesh(geometryOf(solid), paint), windows = new THREE.Mesh(geometryOf(glass), pane);
    for (const { geometry } of [body, windows]) {
      geometry.computeBoundingSphere();
      geometry.boundingSphere.radius += 1.2; // open doors reach further
    }
    windows.renderOrder = 7;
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
    this.group.add(body, windows, this.beam.mesh);
  }

  color(hex) {
    this.uniforms.uTint.value.set(((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255, SOLID.has(hex) ? 0 : 1); // the last one: metallic
  }

  show(pose, { brake = 0, signal = 0, lights = 0 }) {
    bonesOf(this.joints, pose, this.bones);
    const car = this.uniforms.uCar.value;
    car.x = brake;
    car.y = signal;
    car.z = lights;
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
