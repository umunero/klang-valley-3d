// Draws one car whose parts move. The Fleet draws many cars that only roll; this one costs more, so it is for cars that somebody looks at from near by.
//
//   const car = new MovingCar(parent, movingShape({ id: 'kancil' }), { color: 0xa3201f, shadows: true });
//   car.show(pose, state)   once per picture. pose: see restPose() in carmoves.js, state: { brake, signal, lights }, 0 to 1, signal also -1.
// Where it stands: car.group.position and car.group.rotation, forward is +x.

import * as THREE from 'three';
import { geometryOf, surround } from '../world/built.js';
import { glassMaterial, richMaterial } from '../world/materials.js';
import { shared, tune } from '../world/shade.js';
import { BONES } from './carparts.js';
import { bonesOf } from './carmoves.js';
import { CAR_GLSL, MODELS, SOLID, carPaint } from './carshapes.js';
import { CAR_SKY, carLight } from './carshine.js';
import { beams } from './fleet.js';

const TOP = /* glsl */ `
attribute vec4 aMore; // the last number says which part a point belongs to
uniform mat4 uBones[${BONES}];
`;
const PLACE = 'transformed = (uBones[int(aMore.w + 0.5)] * vec4(transformed, 1.0)).xyz;';
const NORMAL = 'objectNormal = mat3(uBones[int(aMore.w + 0.5)]) * objectNormal;';

export class MovingCar {
  constructor(parent, { solid, glass, joints }, { color, plate = 1234, shadows = false } = {}) {
    this.joints = joints;
    this.model = MODELS[joints.id];
    this.bones = new Float32Array(BONES * 16);
    const uniforms = { uBones: { value: this.bones }, uCar: { value: new THREE.Vector4(0, 0, 0, plate) }, uTint: { value: new THREE.Vector4() } };
    this.uniforms = uniforms;
    this.color(color ?? this.model.colors[0][0]);
    const paint = richMaterial('moving', {
      uniforms, vertexTop: `${TOP}varying vec4 vCar, vSkin; uniform vec4 uCar, uTint;`, normal: NORMAL,
      vertex: `vSkin = vec4(transformed, uTint.w); vPaint.rgb = mix(vPaint.rgb, vPaint.rgb * uTint.rgb, aInfo.w / 255.0); vCar = uCar; ${PLACE}`,
      top: `varying vec4 vCar, vSkin;\n${CAR_GLSL}`, color: carPaint('vCar', 'step(0.5, vSkin.w)'), light: carLight('vSkin.xyz'),
    });
    const pane = glassMaterial('moving', { uniforms, vertexTop: TOP, vertex: PLACE, normal: NORMAL, top: CAR_SKY, seen: 'carSky(r, 0.0)' });
    const shadow = tune(new THREE.MeshDepthMaterial(), 'moving-shadow', { uniforms, vertexTop: TOP, vertex: PLACE });
    this.materials = [paint, pane, shadow];
    this.group = new THREE.Group();
    parent.add(this.group);
    const body = new THREE.Mesh(surround(geometryOf(solid)), paint), windows = new THREE.Mesh(surround(geometryOf(glass)), pane);
    for (const mesh of [body, windows]) mesh.geometry.boundingSphere.radius += 1.2; // open doors reach further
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
