// A soft dark spot on the ground under everybody. Weak devices draw no shadows, and without this people seem to float a
// little. Real shadows of legs are thin and fade away just before the feet, so there it helps too. The player has a small one under each shoe as well, at the height
// of the step that it stands on. All spots are drawn in one go.

import * as THREE from 'three';
import { clamp } from '../core/math.js';
import { fixed } from '../world/shortway.js';
import { RATIO } from './avatar-dress.js';

const MOST = 260; // people
const SIZE = 0.6 / RATIO, LIFT = 0.05; // metres: how far a spot reaches, and how high it lies above the ground: 1 cm over the stripes of a crossing, see ATOP in roads.js, or a slope would cut it
const FAR = 60; // metres up to which they are drawn
const OWN = 3; // of the player: a wide one and one under each shoe
const LONG = 0.215, WIDE = 0.115, AHEAD = 0.078, DARK = 1.25; // of a shoe, in metres of the man that rig.js is made for: half of its spot, from the ankle to its middle, and how dark

export class DarkSpots {
  // strong: 0 to 1, how dark they are
  constructor(scene, strong = 1) {
    const g = fixed(new THREE.InstancedBufferGeometry());
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, -1, -1, 0, 1, 1, 0, 1, 1, 0, -1], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    this.rows = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4); // x, y, z, how dark
    this.rows.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('aAt', this.rows);
    this.lies = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4); // half of its length, as an arrow on the ground, half of its width, and how the ground goes up along it
    this.lies.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('aLie', this.lies);
    g.instanceCount = OWN;
    this.mesh = new THREE.Mesh(g, dark(strong));
    this.mesh.frustumCulled = false; // people stand all around
    this.mesh.renderOrder = 2; // on the ground, but behind glass and water
    this.n = OWN;
    scene.add(this.mesh);
  }

  // Before everybody else is counted anew, at every picture. The first spots are the player's.
  begin() {
    this.n = OWN;
  }

  // x, y, z: where somebody stands, counted from the player. turn: where they look. sit: 0 to 1.
  add(x, y, z, turn, sit = 0) {
    if (this.n < MOST && x * x + y * y + z * z < FAR * FAR) this.put(this.n++, x, y, z, turn, sit, 1);
  }

  // Where the player stands. high: metres that they have jumped. rig: knows the shoes, see Rig.shade.
  player(x, y, z, turn, sit, high, visible, rig = null) {
    this.mesh.position.set(x, y, z);
    // The wide one is one flat piece: the next step of a stair would cut it.
    this.put(0, 0, -high, 0, turn, sit, visible ? clamp(1 - high * 0.7, 0, 1) * (rig ? 1 - rig.rough : 1) : 0);
    this.lie(0, SIZE, SIZE, turn, rig ? rig.slope : 0);
    for (let i = 0, k = 0; i < 2; i++, k += 6) {
      if (!rig) {
        this.put(i + 1, 0, 0, 0, 0, 0, 0);
        continue;
      }
      const f = rig.shade, { size } = rig, c = Math.cos(turn), s = Math.sin(turn), face = turn + f[k + 3], u = f[k] * size, w = f[k + 2] * size, mid = AHEAD * size, up = Math.tan(f[k + 4]);
      this.put(i + 1, u * c - w * s + Math.cos(face) * mid, f[k + 1] * size + up * mid, u * s + w * c + Math.sin(face) * mid, 0, 0, visible ? f[k + 5] * DARK : 0);
      this.lie(i + 1, LONG * size, WIDE * size, face, up);
    }
  }

  put(i, x, y, z, turn, sit, strong) {
    const a = this.rows.array, k = i * 4, feet = sit * 0.3; // whoever sits has the feet in front
    a[k] = x + Math.cos(turn) * feet;
    a[k + 1] = y;
    a[k + 2] = z + Math.sin(turn) * feet;
    a[k + 3] = strong;
    if (i >= OWN) this.lie(i, SIZE, SIZE, 0, 0);
  }

  lie(i, long, wide, turn, up) {
    const a = this.lies.array, k = i * 4;
    a[k] = long * Math.cos(turn);
    a[k + 1] = long * Math.sin(turn);
    a[k + 2] = wide;
    a[k + 3] = up;
  }

  show() {
    const { rows, lies, n } = this;
    this.mesh.geometry.instanceCount = n;
    rows.clearUpdateRanges();
    rows.addUpdateRange(0, n * 4);
    rows.needsUpdate = true;
    lies.clearUpdateRanges();
    lies.addUpdateRange(0, n * 4);
    lies.needsUpdate = true;
  }
}

function dark(strong) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `attribute vec4 aAt; attribute vec4 aLie;
      varying vec2 vQ; varying float vStrong;
      void main() {
        vQ = position.xz;
        vec2 a = position.x * aLie.xy, b = position.z * aLie.z * vec2(-aLie.y, aLie.x) / max(length(aLie.xy), 1e-4);
        vec4 mv = modelViewMatrix * vec4(aAt.xyz + vec3(a.x + b.x, ${LIFT.toFixed(3)} + aLie.w * position.x * length(aLie.xy), a.y + b.y), 1.0);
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
