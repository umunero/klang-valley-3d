// A soft dark spot on the ground under everybody. Weak devices draw no shadows, and without this people seem to float a
// little. Real shadows of legs are thin and fade away just before the feet, so there it helps too. All spots are drawn in one go.

import * as THREE from 'three';
import { clamp } from '../core/math.js';
import { fixed } from '../world/shortway.js';
import { RATIO } from './avatar-dress.js';

const MOST = 260; // people
const SIZE = 0.6 / RATIO, LIFT = 0.032; // metres: how far a spot reaches, and how high it lies above the ground
const FAR = 60; // metres up to which they are drawn

export class DarkSpots {
  // strong: 0 to 1, how dark they are
  constructor(scene, strong = 1) {
    const g = fixed(new THREE.InstancedBufferGeometry());
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, -1, -1, 0, 1, 1, 0, 1, 1, 0, -1], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    this.rows = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4); // x, y, z, how dark
    this.rows.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('aAt', this.rows);
    g.instanceCount = 1;
    this.mesh = new THREE.Mesh(g, dark(strong));
    this.mesh.frustumCulled = false; // people stand all around
    this.mesh.renderOrder = 2; // on the ground, but behind glass and water
    this.n = 1;
    scene.add(this.mesh);
  }

  // Before everybody else is counted anew, at every picture. The first spot is the player's.
  begin() {
    this.n = 1;
  }

  // x, y, z: where somebody stands, counted from the player. turn: where they look. sit: 0 to 1.
  add(x, y, z, turn, sit = 0) {
    if (this.n < MOST && x * x + y * y + z * z < FAR * FAR) this.put(this.n++, x, y, z, turn, sit, 1);
  }

  // Where the player stands. high: metres that they have jumped.
  player(x, y, z, turn, sit, high, visible) {
    this.mesh.position.set(x, y, z);
    this.put(0, 0, -high, 0, turn, sit, visible ? clamp(1 - high * 0.7, 0, 1) : 0);
  }

  put(i, x, y, z, turn, sit, strong) {
    const a = this.rows.array, k = i * 4, feet = sit * 0.3; // whoever sits has the feet in front
    a[k] = x + Math.cos(turn) * feet;
    a[k + 1] = y;
    a[k + 2] = z + Math.sin(turn) * feet;
    a[k + 3] = strong;
  }

  show() {
    const { rows, n } = this;
    this.mesh.geometry.instanceCount = n;
    rows.clearUpdateRanges();
    rows.addUpdateRange(0, n * 4);
    rows.needsUpdate = true;
  }
}

function dark(strong) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `attribute vec4 aAt;
      varying vec2 vQ; varying float vStrong;
      void main() {
        vQ = position.xz;
        vec4 mv = modelViewMatrix * vec4(aAt.xyz + vec3(position.x * ${SIZE.toFixed(3)}, ${LIFT.toFixed(3)}, position.z * ${SIZE.toFixed(3)}), 1.0);
        float away = length(mv.xyz);
        // Roads are drawn a little closer than they are (see roadMaterial), so this is closer still.
        mv.xyz *= 1.0 - 0.0105 * clamp(away / 40.0, 0.25, 1.0);
        gl_Position = projectionMatrix * mv;
        vStrong = aAt.w * ${(0.68 * strong).toFixed(3)} * (1.0 - smoothstep(${(FAR * 0.6).toFixed(1)}, ${FAR.toFixed(1)}, away));
      }`,
    fragmentShader: `varying vec2 vQ; varying float vStrong;
      void main() {
        float d = max(1.0 - length(vQ), 0.0);
        gl_FragColor = vec4(0.0, 0.0, 0.0, vStrong * d * (2.0 - d) * smoothstep(0.0, 0.25, d));
      }`,
  });
}
