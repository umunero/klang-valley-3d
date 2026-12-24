// The picture of leaves, fronds, grass and bark that all trees wear, in all sizes. treeshapes.js knows which
// part of it is what. Nothing here needs the page or three.js, so a helper paints it in the background.

import { newCanvas } from './canvas.js';

let seed = 5;
const rnd = () => ((seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff) / 0x7fffffff);
const span = (a, b) => a + (b - a) * rnd();

// Gives the picture and its smaller versions: { data, width, height } for each.
export function leafPicture() {
  const S = 512;
  const g = newCanvas(S * 2).getContext('2d', { willReadFrequently: true });
  const color = (h, s, l) => `hsl(${h} ${s}% ${l}%)`;
  const leaf = (x, y, a, len, wide, h, s, l) => {
    g.save();
    g.translate(x, y);
    g.rotate(a);
    g.fillStyle = color(h, s, l);
    g.beginPath();
    g.moveTo(0, 0);
    g.quadraticCurveTo(len * 0.4, -wide, len, 0);
    g.quadraticCurveTo(len * 0.4, wide, 0, 0);
    g.fill();
    g.strokeStyle = color(h - 6, s, l + 9);
    g.lineWidth = Math.max(0.7, wide * 0.14);
    g.beginPath();
    g.moveTo(len * 0.05, 0);
    g.lineTo(len * 0.85, 0);
    g.stroke();
    g.restore();
  };
  // A spray of leaves: twigs grow from the middle to all sides, darker ones at the back.
  const spray = (cx, cy, R, len, wide, twigs, every) => {
    for (let i = 0; i < twigs; i++) {
      const front = i / twigs;
      const from = span(0, 6.28), out = R * Math.sqrt(rnd()) * 0.78;
      let x = cx + Math.cos(from) * out, y = cy + Math.sin(from) * out, a = from + span(-1.7, 1.7);
      const l = R * span(0.25, 0.5), bend = span(-1.2, 1.2);
      const hue = 82 + rnd() * 22, sat = 32 + rnd() * 16;
      g.strokeStyle = color(40, 22, 14 + front * 10);
      g.lineWidth = 2.4;
      for (let d = 0; d < l; d += every) {
        const nx = x + Math.cos(a) * every, ny = y + Math.sin(a) * every;
        if (Math.hypot(nx - cx, ny - cy) > R) break;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(nx, ny);
        g.stroke();
        [x, y] = [nx, ny];
        for (const s of [-1, 1]) leaf(x, y, a + s * span(0.6, 1.1), len * span(0.7, 1.15), wide * span(0.8, 1.2), hue + span(-5, 5), sat, 9 + front * 19 + span(-2, 7));
        a += (bend * every) / l;
      }
      leaf(x, y, a, len, wide, hue, sat, 14 + front * 20);
    }
  };
  const cut = (x, y, w, h, draw) => {
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    draw();
    g.restore();
  };
  cut(0, 0, S, S, () => spray(S / 2, S / 2, S * 0.48, 17, 4.8, 190, 8));
  cut(S, 0, S, S, () => spray(S * 1.5, S / 2, S * 0.48, 38, 10.5, 118, 17));

  // A palm leaf, stem at the left, tip at the right.
  cut(0, S, S, S, () => {
    g.save();
    g.translate(0, S * 1.5);
    for (let i = 0; i < 96; i++) {
      const t = i / 96, x = 8 + t * (S - 34);
      const l = S * 0.47 * Math.sin(Math.min(1, t * 1.15 + 0.2) * Math.PI) ** 0.55 + 10;
      for (const s of [-1, 1]) {
        g.strokeStyle = color(78 + rnd() * 20, 34 + rnd() * 12, 17 + rnd() * 17);
        g.lineWidth = 4.6 + rnd() * 1.6;
        g.beginPath();
        g.moveTo(x, 0);
        g.quadraticCurveTo(x + l * 0.28, s * l * 0.45, x + l * 0.42, s * l * (0.88 + rnd() * 0.1));
        g.stroke();
      }
    }
    g.strokeStyle = color(66, 30, 36);
    g.lineWidth = 7;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(S - 16, 0);
    g.stroke();
    g.restore();
  });

  // A tuft of grass.
  cut(S, S, S, S / 2, () => {
    for (let i = 0; i < 230; i++) {
      const x = S + 26 + rnd() * (S - 52), h = S * (0.16 + rnd() * 0.3) * (1 - 0.55 * Math.abs((x - S * 1.5) / (S / 2)));
      const lean = span(-0.5, 0.5) * h;
      g.strokeStyle = color(rnd() < 0.12 ? 52 : 68 + rnd() * 24, 26 + rnd() * 16, 15 + (i / 230) * 15 + rnd() * 9);
      g.lineWidth = 3 + rnd() * 2.6;
      g.beginPath();
      g.moveTo(x, S * 1.5 + 2);
      g.quadraticCurveTo(x + lean * 0.2, S * 1.5 - h * 0.6, x + lean, S * 1.5 - h);
      g.stroke();
    }
  });

  // Bark, and the smooth ringed stem of palms.
  g.fillStyle = color(28, 16, 25);
  g.fillRect(S, S * 1.5, S / 2, S / 2);
  g.fillStyle = color(38, 10, 50);
  g.fillRect(S * 1.5, S * 1.5, S / 2, S / 2);
  cut(S, S * 1.5, S / 2, S / 2, () => {
    for (let i = 0; i < 900; i++) {
      g.fillStyle = color(26 + rnd() * 12, 10 + rnd() * 12, 12 + rnd() * 26);
      g.globalAlpha = 0.4;
      g.fillRect(S + rnd() * S * 0.5, S * 1.5 + rnd() * S * 0.5, 2 + rnd() * 5, 10 + rnd() * 46);
    }
    g.globalAlpha = 1;
  });
  cut(S * 1.5, S * 1.5, S / 2, S / 2, () => {
    for (let y = 0; y < S / 2; y += 9 + rnd() * 8) {
      g.fillStyle = color(34, 10, 30 + rnd() * 12);
      g.globalAlpha = 0.55;
      g.fillRect(S * 1.5, S * 1.5 + y, S / 2, 3 + rnd() * 3);
    }
    g.globalAlpha = 1;
  });
  return smaller(g.getImageData(0, 0, S * 2, S * 2).data, S * 2);
}

// Makes the smaller versions of a leaf picture by hand, so trees do not get thinner with distance,
// and gives the see-through parts a leaf colour, so edges have no dark outline.
export function smaller(d, size) {
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] >= 8) continue;
    d[i] = 46;
    d[i + 1] = 58;
    d[i + 2] = 27;
  }
  const levels = [{ data: new Uint8Array(d.buffer.slice(0)), width: size, height: size }];
  const LIMIT = 115;
  const parts = [[0, 0, 0.5, 0.5], [0.5, 0, 1, 0.5], [0, 0.5, 0.5, 1], [0.5, 0.5, 1, 0.75]];
  // How many dots of a part are how solid, and what share of them is above the limit when all get k times as solid.
  const count = ({ data, width, height }, [u0, v0, u1, v1]) => {
    const n = new Uint32Array(256);
    for (let y = Math.floor(v0 * height); y < v1 * height; y++) for (let x = Math.floor(u0 * width); x < u1 * width; x++) n[data[(y * width + x) * 4 + 3]]++;
    return n;
  };
  const cover = (n, k) => {
    let some = 0, all = 0;
    for (let a = 0; a < 256; a++) {
      all += n[a];
      if (a * k > LIMIT) some += n[a];
    }
    return some / Math.max(1, all);
  };
  const goal = parts.map((p) => cover(count(levels[0], p), 1));
  for (let s = size / 2; s >= 1; s /= 2) {
    const { data: from, width } = levels[levels.length - 1], out = new Uint8Array(s * s * 4);
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        let r = 0, g = 0, b = 0, a = 0, w = 0;
        for (let i = 0; i < 4; i++) {
          const k = ((y * 2 + (i >> 1)) * width + x * 2 + (i & 1)) * 4, q = from[k + 3] + 4;
          r += from[k] * q;
          g += from[k + 1] * q;
          b += from[k + 2] * q;
          a += from[k + 3];
          w += q;
        }
        const o = (y * s + x) * 4;
        out[o] = r / w;
        out[o + 1] = g / w;
        out[o + 2] = b / w;
        out[o + 3] = a / 4;
      }
    }
    const l = { data: out, width: s, height: s };
    if (s >= 16) {
      parts.forEach((p, i) => {
        const n = count(l, p);
        let lo = 1, hi = 4;
        for (let t = 0; t < 7; t++) {
          const m = (lo + hi) / 2;
          if (cover(n, m) < goal[i]) lo = m;
          else hi = m;
        }
        for (let y = Math.floor(p[1] * s); y < p[3] * s; y++) for (let x = Math.floor(p[0] * s); x < p[2] * s; x++) out[(y * s + x) * 4 + 3] = Math.min(255, out[(y * s + x) * 4 + 3] * hi);
      });
    }
    levels.push(l);
  }
  return levels;
}
