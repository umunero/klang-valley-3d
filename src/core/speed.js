// Short tests at the first visit: how fast is the processor, and how fast is a graphics chip without a
// known name, such as those of iPhones? 1 means as fast as a middling laptop (Intel Iris Xe graphics,
// 11th generation processor). Other work on the device disturbs them, so they are only a first guess.

import { rest } from './chores.js';

const SIZE = 512;
const VERTEX = `#version 300 es
in vec2 p; out vec2 v;
void main() { v = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }`;
// About as much work for each dot as the surfaces in the city.
const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D t; uniform float k; in vec2 v; out vec4 o;
void main() {
  vec4 s = vec4(v, 0.3, 0.7) + k;
  for (int i = 0; i < 16; i++) { s += texture(t, s.xy * 1.7) * 0.1; s = s * 0.98 + sin(s.yzwx) * 0.03 + sqrt(abs(s.zwxy)) * 0.01; }
  o = s * 0.02;
}`;

// Million dots per millisecond that a middling laptop paints with this shader, and its points in the
// test for the processor.
const LAPTOP = { chip: 0.27, brain: 3000 };

function chipSpeed(gl, now, longest) {
  const part = (type, text) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, text);
    gl.compileShader(s);
    return s;
  };
  const program = gl.createProgram(), parts = [part(gl.VERTEX_SHADER, VERTEX), part(gl.FRAGMENT_SHADER, FRAGMENT)];
  parts.forEach((s) => gl.attachShader(program, s));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return 0;
  gl.useProgram(program);
  const triangle = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, triangle);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const p = gl.getAttribLocation(program, 'p');
  gl.enableVertexAttribArray(p);
  gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
  const texture = (size, data) => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, size, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    return t;
  };
  const target = texture(SIZE, null), frame = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, target, 0);
  const pattern = texture(256, Uint8Array.from({ length: 256 * 256 * 4 }, (_, i) => (i * 2654435761) >>> 24));
  gl.viewport(0, 0, SIZE, SIZE);
  // Layers that shine through each other, or a clever chip would paint only the last one.
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE);
  const k = gl.getUniformLocation(program, 'k'), dot = new Uint8Array(4);
  const run = (layers) => {
    const from = now();
    for (let i = 0; i < layers; i++) {
      gl.uniform1f(k, i * 0.01);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot); // waits until everything is painted
    return Math.max(0.05, now() - from);
  };
  // The first pictures are slow: the chip has to wake up. So the best result counts. Safari only tells
  // whole milliseconds, so a short one says nothing.
  const start = now(), tries = [];
  let layers = 1, last = 0;
  run(1);
  while (now() - start < longest) {
    const ms = run(layers);
    last = (layers * SIZE * SIZE) / 1e6 / ms;
    if (ms >= 5) tries.push(last);
    if (ms < 9) layers = Math.min(ms < 1 ? 64 : 400, Math.ceil(layers * Math.min(4, 12 / ms)));
  }
  const best = Math.max(0, ...tries.slice(1), (tries[0] ?? last) * 0.8);
  gl.disable(gl.BLEND);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.deleteFramebuffer(frame);
  gl.deleteTexture(target);
  gl.deleteTexture(pattern);
  gl.deleteBuffer(triangle);
  parts.forEach((s) => gl.deleteShader(s));
  gl.deleteProgram(program);
  return best;
}

// Puts texts together, which leaves much to tidy up, and copies lists: about what slows the city down.
// Google Lighthouse measures a device in the same way. Its number, about 3000 for a middling laptop,
// 800 to 1200 for a good phone of 2019 and 100 for a very weak one, is what this gives.
async function brainSpeed(now, longest) {
  const a = Array.from({ length: 1e5 }, (_, i) => i), b = a.slice();
  let sum = 0;
  const texts = () => {
    let s = '';
    for (let i = 0; i < 1e4; i++) s += 'a';
    return s.length;
  };
  const copy = (n) => {
    const [from, to] = n % 2 ? [a, b] : [b, a];
    for (let i = 0; i < from.length; i++) to[i] = from[i];
    return to.length;
  };
  // Rounds in a millisecond. The browser translates the code while it runs, so the start does not count.
  const rate = (job) => {
    const start = now();
    let from = start, t = start, n = 0;
    while (t - start < longest / 2) {
      sum += job(n++);
      t = now();
      if (from === start && t - start > longest / 8) [from, n] = [t, 0];
    }
    return n ? n / (t - from) : 1 / (t - start);
  };
  const first = rate(texts);
  await rest();
  const points = (first + rate(copy)) * 50;
  return sum > 0 ? points : 0;
}

// longest: milliseconds that a test may take.
export const chipTest = (gl, longest = 80, now = () => performance.now()) => chipSpeed(gl, now, longest) / LAPTOP.chip;
export async function brainTest(longest = 200, now = () => performance.now()) {
  const first = await brainSpeed(now, longest);
  // On a slow device the browser is still busy with translating the code at the first try.
  if (first > LAPTOP.brain * 0.2) return first / LAPTOP.brain;
  await rest();
  return Math.max(first, await brainSpeed(now, longest * 1.5)) / LAPTOP.brain;
}
