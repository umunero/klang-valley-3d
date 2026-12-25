// The fountains in the lake of the KLCC park. Jets of water rise and fall in turns, white by day and in
// colour at night. All of them are one shape, and the graphics chip alone moves them.

import * as THREE from 'three';
import { shared } from './shade.js';
import { fixed } from './shortway.js';

const PARTS = 9; // pieces along every jet

// x, z: the middle in the world. Every row of jets stands on a circle. n: how many, r: metres from the
// middle, high: metres they rise, land: metres they fly outwards (less than nothing: inwards), wide:
// metres across at the end, turn: which part of the play they have, 0 to 1.
const FOUNTAINS = [
  {
    x: 165, z: 139, foam: 10,
    rows: [
      { n: 1, r: 0, high: 15, land: 0, wide: 1.5, turn: 0 },
      { n: 6, r: 1.3, high: 10.5, land: 0.7, wide: 1, turn: 0.12 },
      { n: 12, r: 5, high: 6.5, land: -3.4, wide: 0.7, turn: 0.45 },
      { n: 18, r: 5.6, high: 3.2, land: 3.8, wide: 0.6, turn: 0.75 },
    ],
  },
  {
    x: 128, z: 149, foam: 7,
    rows: [
      { n: 3, r: 0.6, high: 7.5, land: 0.2, wide: 1, turn: 0.3 },
      { n: 14, r: 5.6, high: 4.2, land: -4.4, wide: 0.6, turn: 0.6 },
    ],
  },
];

export class Fountains {
  // quality.plain: with half as many jets.
  constructor(world) {
    const { terrain, quality } = world;
    const from = [], way = [];
    this.list = FOUNTAINS.map(({ x, z, foam, rows }) => {
      const y = terrain.at(x, z);
      from.push(x, y, z, 0);
      way.push(0, 0, 0, -foam);
      for (const { n, r, high, land, wide, turn } of rows) {
        const some = quality.plain && n > 6 ? n / 2 : n;
        for (let i = 0; i < some; i++) {
          const a = ((i + turn) / some) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
          from.push(x + c * r, y, z + s * r, turn);
          way.push(c * land, s * land, high, wide);
        }
      }
      return { x, y, z };
    });

    const g = fixed(new THREE.InstancedBufferGeometry()), corners = [], idx = [];
    for (let i = 0; i <= PARTS; i++) corners.push(-1, i / PARTS, 0, 1, i / PARTS, 0);
    for (let i = 0; i < PARTS; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2);
    g.setAttribute('position', new THREE.Float32BufferAttribute(corners, 3)); // across from -1 to 1, along from 0 to 1
    g.setIndex(idx);
    g.setAttribute('aFrom', new THREE.InstancedBufferAttribute(Float32Array.from(from), 4));
    g.setAttribute('aWay', new THREE.InstancedBufferAttribute(Float32Array.from(way), 4));
    g.instanceCount = from.length / 4;
    const [a, b] = this.list;
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3((a.x + b.x) / 2, a.y + 6, (a.z + b.z) / 2), Math.hypot(a.x - b.x, a.z - b.z) / 2 + 16);
    this.mesh = new THREE.Mesh(g, water());
    this.mesh.renderOrder = 5;
    this.reach = quality.plain ? 260 : 600; // metres up to which they are drawn
    world.surface.add(this.mesh);
  }

  update(x, z) {
    this.mesh.visible = this.away(x, z) < this.reach;
  }

  // Metres to the closest one. Also remembers which one that is, for the sound.
  away(x, z) {
    let best = Infinity;
    for (let i = 0; i < this.list.length; i++) {
      const f = this.list[i], d = Math.hypot(f.x - x, f.z - z);
      if (d >= best) continue;
      best = d;
      this.next = f;
    }
    return best;
  }
}

function water() {
  const { uTime, uNight, uNoise, uSunPower, uSkyPower } = shared;
  return new THREE.ShaderMaterial({
    uniforms: { uTime, uNight, uNoise, uSunPower, uSkyPower },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    forceSinglePass: true,
    vertexShader: `attribute vec4 aFrom, aWay; // where it starts and its turn; where it lands (x, z), how high, how wide
      uniform float uTime;
      varying vec2 vQ; varying vec3 vJet; // height above the water, turn, 1 for foam
      void main() {
        vec3 p = aFrom.xyz;
        vQ = position.xy;
        vJet = vec3(0.0, aFrom.w, 0.0);
        if (aWay.w < 0.0) {
          // foam: a flat patch on the water
          vQ = vec2(position.x, position.y * 2.0 - 1.0);
          vJet.z = 1.0;
          p += vec3(vQ.x * aWay.w, 0.07, vQ.y * aWay.w);
        } else {
          // The play: every row has its turn, and sometimes all of them rest a little.
          float t = uTime * 0.55 + aFrom.w * 6.283;
          float power = 0.30 + 0.70 * smoothstep(-0.7, 0.8, sin(t)) * (0.72 + 0.28 * sin(uTime * 0.17 + aFrom.w * 2.0));
          float s = position.y, high = aWay.z * power;
          vec2 land = aWay.xy * sqrt(power);
          vJet.x = 4.0 * high * s * (1.0 - s);
          p += vec3(land.x * s, vJet.x, land.y * s);
          // the band of water always turns its flat side to the camera
          vec3 way = length(land) < high * 0.12 ? vec3(0.0, 1.0, 0.0) : vec3(land.x, 4.0 * high * (1.0 - 2.0 * s), land.y);
          p += normalize(cross(way, cameraPosition - p)) * position.x * aWay.w * (0.09 + 0.91 * s * s);
        }
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: `uniform float uTime, uNight; uniform sampler2D uNoise; uniform vec3 uSunPower, uSkyPower;
      varying vec2 vQ; varying vec3 vJet;
      void main() {
        float a, bright = 1.0;
        if (vJet.z > 0.5) {
          float d = length(vQ);
          float n = texture2D(uNoise, vQ * 0.55 + uTime * vec2(0.021, -0.017)).g * 0.6 + texture2D(uNoise, vQ * 1.7 - uTime * vec2(0.05, 0.03)).r * 0.5;
          a = smoothstep(1.0, 0.25, d) * smoothstep(0.42, 0.85, n) * 0.55;
          bright = 0.8;
        } else {
          // Dense where it leaves the nozzle, then it falls apart into drops.
          float s = vQ.y, flow = s * 0.9 - uTime * 0.42;
          float n = texture2D(uNoise, vec2(vQ.x * 0.11 + vJet.y * 3.7, flow)).r * 0.65 + texture2D(uNoise, vec2(vQ.x * 0.05 - vJet.y, flow * 0.45)).g * 0.45;
          float edge = 1.0 - vQ.x * vQ.x;
          a = edge * smoothstep(0.20 + s * 0.34, 0.62 + s * 0.30, n + (1.0 - s) * 0.28) * (1.0 - smoothstep(0.78, 1.0, s)) * mix(0.95, 0.55, s);
          bright = 0.82 + 0.36 * n;
        }
        if (a < 0.01) discard;
        vec3 light = uSkyPower * 0.62 + uSunPower * 0.26;
        // At night lamps shine on it from below, and their colour changes slowly.
        vec3 lamp = 0.5 + 0.5 * cos(6.283 * (vec3(0.0, 0.33, 0.67) + uTime * 0.021 + vJet.y * 0.35));
        light += uNight * mix(vec3(0.9), lamp * 1.5, 0.75) * (0.25 + 0.95 * exp(-vJet.x * 0.13));
        gl_FragColor = vec4(vec3(0.86, 0.93, 0.97) * light * bright, a);
        #include <fog_fragment>
      }`,
  });
}
