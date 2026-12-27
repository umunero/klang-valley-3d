// The sun, moon, sky, clouds and stars for every time of the day.

import * as THREE from 'three';
import { CLOUDS_GLSL, Clouds } from './clouds.js';
import { SKY_GLSL, shared } from './shade.js';
import { fixed } from './shortway.js';

const hex = (c) => new THREE.Vector3(((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255);
const linear = (c) => new THREE.Color().setHex(c);

// Looks for different heights of the sun, in degrees.
const LOOKS = [
  { at: -14, zenith: 0x060a18, horizon: 0x1a1f30, glow: 0x000000, sun: 0x8fa8dc, power: 0.45, sky: 0x4a5680, earth: 0x3a3230, fill: 1.35, night: 1, haze: 1.0 },
  { at: -7, zenith: 0x101a3c, horizon: 0x3a3650, glow: 0x3a1a18, sun: 0x8fa8dc, power: 0.35, sky: 0x4f5e90, earth: 0x3c3230, fill: 1.4, night: 1, haze: 1.05 },
  { at: -3, zenith: 0x213a70, horizon: 0x8c6070, glow: 0xa84828, sun: 0xff7038, power: 0.2, sky: 0x6a78a8, earth: 0x3a2a26, fill: 1.45, night: 0.85, haze: 1.1 },
  { at: 2, zenith: 0x3b639f, horizon: 0xe0a077, glow: 0xe87834, sun: 0xff9450, power: 2.3, sky: 0x9aa4c4, earth: 0x6a5244, fill: 2.0, night: 0.35, haze: 1.1 },
  { at: 9, zenith: 0x4a80bd, horizon: 0xefcfa4, glow: 0xe8a050, sun: 0xffb87a, power: 4.4, sky: 0xaebfd6, earth: 0x8a705c, fill: 2.5, night: 0, haze: 1.0 },
  { at: 22, zenith: 0x4488cd, horizon: 0xd4e2ea, glow: 0x9a8458, sun: 0xffe2ba, power: 5.6, sky: 0xc0d2e6, earth: 0x9c8b76, fill: 2.9, night: 0, haze: 0.92 },
  { at: 60, zenith: 0x3b82cf, horizon: 0xcfe0ea, glow: 0x5c5848, sun: 0xfff2dc, power: 6.2, sky: 0xc8d8ea, earth: 0xa89880, fill: 3.0, night: 0, haze: 0.9 },
].map((k) => ({ ...k, zenith: hex(k.zenith), horizon: hex(k.horizon), glow: hex(k.glow), sun: linear(k.sun), sky: linear(k.sky), earth: linear(k.earth) }));

const LAMPS = linear(0xfff0dc);

export class Sky {
  constructor(scene, renderer, quality) {
    const { shadows, shadowSize = 2048, reach = 95 } = quality;
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1);
    this.sun = new THREE.DirectionalLight(0xffffff, 3);
    this.sun.castShadow = shadows;
    this.reach = reach;
    const cam = this.sun.shadow.camera;
    cam.left = cam.bottom = -this.reach;
    cam.right = cam.top = this.reach;
    cam.near = 10;
    cam.far = 700;
    this.sun.shadow.mapSize.set(shadowSize, shadowSize);
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.12;
    // Lights count everywhere, or things would need other programs when their long shadows are drawn.
    this.hemi.layers.enableAll();
    this.sun.layers.enableAll();
    scene.add(this.hemi, this.sun, this.sun.target);
    scene.fog = new THREE.FogExp2(0xffffff, 1 / 5200);
    this.fog = scene.fog;
    this.stars = { value: 0 };
    this.clouds = new Clouds(renderer, quality);

    const dome = new THREE.Mesh(
      fixed(new THREE.SphereGeometry(1, 40, 24)),
      new THREE.ShaderMaterial({
        uniforms: { ...shared, uStars: this.stars, ...this.clouds.uniforms },
        side: THREE.BackSide,
        depthWrite: false,
        depthTest: true,
        fog: false,
        vertexShader: `varying vec3 vDir;
          void main() {
            vDir = position;
            vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
            #ifdef USE_REVERSED_DEPTH_BUFFER
              gl_Position = vec4(p.xy, 0.0, p.w);
            #else
              gl_Position = p.xyww;
            #endif
          }`,
        fragmentShader: `varying vec3 vDir;
          uniform float uStars, uNight;
          uniform vec3 uSunPower, uSkyPower;
          uniform sampler2D uNoise;
          ${SKY_GLSL}
          ${CLOUDS_GLSL}
          void main() {
            vec3 d = normalize(vDir);
            vec3 c = skyLight(d);
            if (d.y > -0.02) {
              float s = max(dot(d, uSun), 0.0);
              vec4 k = cloudsAt(d);
              // Small curls at the edges.
              vec2 p = d.xz / (d.y + 0.35);
              float n = texture2D(uNoise, p * 0.9).b * 0.6 + texture2D(uNoise, p * 2.3 + 0.3).b * 0.4 - 0.5;
              float solid = clamp(k.a + n * 1.3 * k.a * (1.0 - k.a), 0.0, 1.0);
              k *= solid / max(k.a, 0.001);
              // Far clouds sink into the haze.
              k *= smoothstep(0.015, 0.20, d.y);
              float disc = uNight > 0.5 ? smoothstep(0.99972, 0.99982, s) : smoothstep(0.99945, 0.9997, s);
              disc *= smoothstep(-0.02, 0.03, d.y);
              if (uStars > 0.01) {
                vec3 g = floor(d * 190.0);
                float r = fract(sin(dot(g, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
                vec3 f = fract(d * 190.0) - 0.5;
                c += step(0.9972, r) * smoothstep(0.32, 0.0, length(f)) * uStars * smoothstep(0.05, 0.4, d.y) * (0.5 + 300.0 * (r - 0.9972));
              }
              c += (uNight > 0.5 ? vec3(1.2) : vec3(30.0, 26.0, 20.0)) * disc;
              // At night the lamps of the city light the clouds from below.
              vec3 white = mix(vec3(dot(uSunPower, vec3(0.3333))), uSunPower, 0.55);
              vec3 cloud = white * k.r * 1.9 + (uSkyPower * 0.60 + uNight * vec3(0.040, 0.026, 0.017)) * k.g;
              c = c * (1.0 - k.a) + cloud;
            }
            gl_FragColor = vec4(c, 1.0);
            #include <fog_fragment>
          }`,
      }),
    );
    dome.frustumCulled = false;
    dome.renderOrder = 1000; // last, so only the visible part of the sky is painted
    dome.onBeforeRender = () => {};
    this.dome = dome;
    scene.add(dome);
    this.set(17.5);
  }

  // Hours since midnight, 0 to 24.
  set(hours) {
    // The sun moves so slowly that a few times a second are enough: every tenth of a minute.
    if (Math.abs(hours - this.hours) < 1 / 600 && this.inside === this.was.inside && this.view === this.was.view) return;
    this.hours = hours;
    this.was = { inside: this.inside, view: this.view };
    const turn = ((hours - 13.25) / 24) * Math.PI * 2;
    const dir = new THREE.Vector3(-Math.sin(turn), Math.cos(turn), 0.42 * Math.max(0.2, Math.cos(turn))).normalize();
    const high = Math.asin(dir.y) * 57.3;
    let i = 1;
    while (i < LOOKS.length - 1 && LOOKS[i].at < high) i++;
    const a = LOOKS[i - 1], b = LOOKS[i];
    const t = Math.max(0, Math.min(1, (high - a.at) / (b.at - a.at)));
    const mix = (k) => a[k] + (b[k] - a[k]) * t;
    shared.uZenith.value.lerpVectors(a.zenith, b.zenith, t);
    shared.uHorizon.value.lerpVectors(a.horizon, b.horizon, t);
    shared.uGlow.value.lerpVectors(a.glow, b.glow, t);
    shared.uNight.value = mix('night');
    this.night = mix('night');
    this.stars.value = Math.max(0, Math.min(1, (-high - 4) / 8));
    if (high < -3.5) dir.set(0.42, 0.78, -0.46).normalize(); // the moon
    else dir.y = Math.max(dir.y, 0.02);
    shared.uSun.value.copy(dir).normalize();
    this.dir = shared.uSun.value;
    shared.uSunFlat.value.set(this.dir.x, this.dir.z);
    if (!this.sun.castShadow) this.sun.position.copy(this.dir); // with shadows follow() puts it in its place
    this.sun.color.lerpColors(a.sun, b.sun, t);
    this.sun.intensity = mix('power');
    this.hemi.color.lerpColors(a.sky, b.sky, t);
    this.hemi.groundColor.lerpColors(a.earth, b.earth, t);
    this.hemi.intensity = mix('fill');
    this.fog.density = mix('haze') / this.view;
    if (this.inside > 0) {
      // Below the ground there is no sky, only lamps and dark.
      const out = 1 - this.inside;
      for (const k of ['uZenith', 'uHorizon', 'uGlow']) shared[k].value.multiplyScalar(out);
      this.sun.intensity *= out;
      this.hemi.intensity = this.hemi.intensity * out + 0.35 * this.inside;
      this.hemi.color.lerp(LAMPS, this.inside);
      this.hemi.groundColor.lerp(LAMPS, this.inside);
      this.fog.density = this.fog.density * out + this.inside / 260;
      shared.uNight.value *= out; // and the lit streets above shine on nothing here
    }
    this.share();
  }

  // The same light for materials that work it out themselves.
  share() {
    const { sun, hemi } = this;
    for (const [k, c, power] of [['uSunPower', sun.color, sun.intensity], ['uSkyPower', hemi.color, hemi.intensity], ['uEarthPower', hemi.groundColor, hemi.intensity]]) {
      shared[k].value.set(c.r, c.g, c.b).multiplyScalar(power / Math.PI);
    }
  }

  inside = 0; // 1 is deep below the ground

  view = 6400; // metres until the haze hides most things

  // Keeps the shadows around the player.
  follow(x, y, z) {
    const { sun, reach } = this;
    const step = (reach * 2) / sun.shadow.mapSize.x;
    // Move in whole shadow dots, otherwise the edges shimmer while walking.
    const d = new THREE.Vector3().copy(this.dir);
    if (d.y < 0.12) d.setY(0.12).normalize();
    const right = new THREE.Vector3(0, 1, 0).cross(d).normalize();
    const up = new THREE.Vector3().crossVectors(d, right);
    const p = new THREE.Vector3(x, y, z);
    const u = Math.round(p.dot(right) / step) * step, v = Math.round(p.dot(up) / step) * step, w = p.dot(d);
    p.set(0, 0, 0).addScaledVector(right, u).addScaledVector(up, v).addScaledVector(d, w);
    sun.target.position.copy(p);
    sun.position.copy(p).addScaledVector(d, 350);
    sun.target.updateMatrixWorld();
  }
}
