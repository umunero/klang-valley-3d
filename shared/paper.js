// The paper colours of the big map. Map pictures are painted dark, for the small map in the game. For the
// map screen every colour is turned into ink on paper: brightness becomes a shade, and water, green and
// main roads keep their hue.

const SHADES = [[36, 244, 241, 233], [43, 240, 237, 228], [52, 232, 228, 217], [61, 221, 216, 204], [72, 212, 207, 196], [84, 201, 196, 185],
  [110, 191, 186, 176], [135, 178, 173, 163], [175, 164, 159, 149], [255, 150, 146, 138]];
const HUES = { water: [184, 212, 228], green: [205, 223, 188], warm: [236, 217, 176] };

const shadeTable = [0, 1, 2].map((c) => {
  const out = new Uint8Array(256);
  for (let v = 0; v < 256; v++) {
    let i = 0;
    while (i < SHADES.length - 2 && v > SHADES[i + 1][0]) i++;
    const a = SHADES[i], b = SHADES[i + 1], t = Math.min(1, Math.max(0, (v - a[0]) / (b[0] - a[0])));
    out[v] = a[c + 1] + (b[c + 1] - a[c + 1]) * t;
  }
  return out;
});

// data: the dots of a picture, four numbers each. They are changed in place.
export function toPaper(data) {
  const [R, G, B] = shadeTable;
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i], g = data[i + 1], b = data[i + 2];
    const v = (r * 2 + g * 5 + b) >> 3;
    let x = R[v], y = G[v], z = B[v];
    const water = b - r - 24, green = g - (r > b ? r : b) - 1, warm = r - b - 10;
    if (water > 0) {
      const t = water > 26 ? 1 : water / 26;
      x += (HUES.water[0] - x) * t;
      y += (HUES.water[1] - y) * t;
      z += (HUES.water[2] - z) * t;
    } else if (green > 0) {
      const t = green > 8 ? 1 : green / 8;
      x += (HUES.green[0] - x) * t;
      y += (HUES.green[1] - y) * t;
      z += (HUES.green[2] - z) * t;
    } else if (warm > 0) {
      const t = warm > 45 ? 1 : warm / 45;
      x += (HUES.warm[0] - x) * t;
      y += (HUES.warm[1] - y) * t;
      z += (HUES.warm[2] - z) * t;
    }
    data[i] = x;
    data[i + 1] = y;
    data[i + 2] = z;
  }
}
