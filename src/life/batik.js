// The print of the batik shirt, drawn in code into a picture that wraps round both ways: flowers of several sizes, each turned its own way, along
// winding stems, with leaves, buds and fine dots in the gaps. Nothing stands in rows. The picture does not hold colours but how much of each
// is there (red: gold, green: olive, blue: cream, alpha: the dark of the heart, and the rest is the ground), so that the shader mixes them
// with the colours of the look, and the smaller copies of the picture stay right.

// How much cloth one picture covers, in metres: once round the body, and more than the shirt is long. So nothing comes twice on the body.
export const BATIK_W = 0.96, BATIK_H = 0.74;

const GOLD = [1, 0, 0, 0], OLIVE = [0, 1, 0, 0], CREAM = [0, 0, 0.8, 0], PALE = [0.45, 0, 0.55, 0], DARK = [0, 0, 0, 1], SHADE = [0.72, 0, 0, 0];
const TAU = 2 * Math.PI;

export function batikPixels(width = 512, height = 384) {
  const data = new Uint8Array(width * height * 4), px = BATIK_W / width, py = BATIK_H / height;
  let seed = 1957;
  const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const between = (a, b) => a + (b - a) * random();
  // the shortest way from one place to another on the wrapped cloth
  const wrapX = (d) => d - BATIK_W * Math.round(d / BATIK_W), wrapY = (d) => d - BATIK_H * Math.round(d / BATIK_H);

  // Paint a shape: cx, cy its middle, reach how far it goes, inside(dx, dy) how far a point is inside it (metres, more than 0 is inside)
  const stamp = (cx, cy, reach, colour, inside) => {
    const x0 = Math.floor((cx - reach) / px), x1 = Math.ceil((cx + reach) / px), y0 = Math.floor((cy - reach) / py), y1 = Math.ceil((cy + reach) / py);
    for (let j = y0; j <= y1; j++) {
      for (let i = x0; i <= x1; i++) {
        const k = Math.min(1, inside((i + 0.5) * px - cx, (j + 0.5) * py - cy) / px + 0.5);
        if (k <= 0) continue;
        const o = ((((j % height) + height) % height) * width + (((i % width) + width) % width)) * 4;
        for (let c = 0; c < 4; c++) {
          const was = data[o + c];
          data[o + c] = (was + (colour[c] * 255 - was) * k + 0.5) | 0;
        }
      }
    }
  };
  const dot = (x, y, r, colour = CREAM) => stamp(x, y, r + px, colour, (dx, dy) => r - Math.hypot(dx, dy));
  // pointed at both ends, from (x, y) towards the angle a
  const leaf = (x, y, a, long, wide, colour = OLIVE, rib = true) => {
    const ux = Math.cos(a), uy = Math.sin(a), half = long / 2, cx = x + ux * half, cy = y + uy * half;
    const shape = (w) => (dx, dy) => {
      const t = (dx * ux + dy * uy) / half, off = Math.abs(dy * ux - dx * uy);
      return Math.abs(t) >= 1 || off > w + px ? -1 : w * (1 - t * t) ** 0.8 - off;
    };
    stamp(cx, cy, half + px, colour, shape(wide));
    if (rib) stamp(cx, cy, half * 0.8, DARK, shape(0.0011));
  };
  // a flower: petals round a pale ring and a dark heart, a line down each petal
  const flower = (x, y, r, petals, turn) => {
    const round = (grow) => (dx, dy) => {
      const d = Math.sqrt(dx * dx + dy * dy);
      // (the angle only has to be worked out near the edge of the petals: all this is done while the game starts)
      if (d > r + grow + px) return -1;
      if (d < r * 0.5 + grow - px) return 1;
      const lobe = Math.abs(Math.cos(((Math.atan2(dy, dx) - turn) * petals) / 2));
      return r * (0.5 + 0.5 * lobe ** 0.6) + grow - d;
    };
    stamp(x, y, r + 0.007, DARK, round(0.004));
    stamp(x, y, r + px, GOLD, round(0));
    for (let i = 0; i < petals; i++) {
      const a = turn + (i * TAU) / petals;
      leaf(x + Math.cos(a) * r * 0.42, y + Math.sin(a) * r * 0.42, a, r * 0.46, r * 0.055, SHADE, false);
      dot(x + Math.cos(a) * r * 0.84, y + Math.sin(a) * r * 0.84, r * 0.055, PALE);
    }
    dot(x, y, r * 0.37, PALE);
    dot(x, y, r * 0.23, DARK);
    for (let i = 0; i < 7; i++) {
      const a = turn + (i * TAU) / 7;
      dot(x + Math.cos(a) * r * 0.14, y + Math.sin(a) * r * 0.14, r * 0.035, CREAM);
    }
  };

  // Places for the flowers: thrown at random, but not on top of each other
  const flowers = [];
  for (let i = 0; i < 4000 && flowers.length < 40; i++) {
    const x = random() * BATIK_W, y = random() * BATIK_H, r = flowers.length % 4 === 3 ? between(0.024, 0.032) : between(0.04, 0.058);
    if (flowers.every((f) => Math.hypot(wrapX(x - f.x), wrapY(y - f.y)) > (r + f.r) * 1.1)) flowers.push({ x, y, r });
  }
  const free = (x, y, more) => flowers.every((f) => Math.hypot(wrapX(x - f.x), wrapY(y - f.y)) > f.r + more);

  // Winding stems, on a slant, each of them coming back to where it began; leaves and curls on both sides
  for (let s = 0; s < 5; s++) {
    const y0 = ((s + between(-0.25, 0.25)) * BATIK_H) / 5, waves = 2 + Math.floor(random() * 3), tall = between(0.02, 0.045), at = random() * TAU;
    const way = (t) => [t * BATIK_W, y0 + t * BATIK_H + tall * Math.sin(t * waves * TAU + at)];
    for (let t = 0; t < 1; t += 0.0016) dot(...way(t), 0.0024, OLIVE);
    for (let t = between(0, 0.02), side = 1; t < 0.99; t += between(0.022, 0.036), side = -side) {
      const [x, y] = way(t), [x2, y2] = way(t + 0.004), a = Math.atan2(y2 - y, x2 - x) + side * between(0.6, 1.3);
      if (free(x + Math.cos(a) * 0.02, y + Math.sin(a) * 0.02, 0.006)) leaf(x, y, a, between(0.032, 0.052), between(0.0075, 0.012));
    }
  }
  for (const [n, f] of flowers.entries()) {
    const turn = random() * TAU;
    // two or three leaves under the flower
    for (let i = 0, a = random() * TAU; i < 2 + (n % 2); i++, a += between(1.6, 2.6)) leaf(f.x + Math.cos(a) * f.r * 0.7, f.y + Math.sin(a) * f.r * 0.7, a + between(-0.3, 0.3), f.r * between(1.05, 1.35), f.r * between(0.22, 0.3));
    flower(f.x, f.y, f.r, f.r < 0.03 ? 6 : n % 5 === 2 ? 8 : 5, turn);
    // some of them have a ring of dots round them
    if (n % 3 === 0) for (let i = 0, count = Math.round(f.r * 520); i < count; i++) dot(f.x + Math.cos((i * TAU) / count) * (f.r + 0.011), f.y + Math.sin((i * TAU) / count) * (f.r + 0.011), 0.0022, CREAM);
  }
  // Buds of three, and fine dots, in what is left
  for (let i = 0, buds = 0; i < 2000 && buds < 34; i++) {
    const x = random() * BATIK_W, y = random() * BATIK_H, a = random() * TAU;
    if (!free(x, y, 0.022)) continue;
    buds++;
    leaf(x, y, a + Math.PI, 0.024, 0.006, OLIVE, false);
    for (const [along, side] of [[0.008, 0], [0.001, 0.0065], [0.001, -0.0065]]) dot(x + Math.cos(a) * along - Math.sin(a) * side, y + Math.sin(a) * along + Math.cos(a) * side, 0.0046, GOLD);
  }
  for (let i = 0; i < 1000; i++) {
    const x = random() * BATIK_W, y = random() * BATIK_H;
    const o = (Math.floor(y / py) * width + Math.floor(x / px)) * 4;
    if (free(x, y, 0.009) && !data[o] && !data[o + 1] && !data[o + 2]) dot(x, y, between(0.0017, 0.0028), CREAM);
  }
  return data;
}
