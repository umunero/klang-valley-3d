// Ground height lookup shared by the data scripts and the game.
// Each grid cell is split along the same diagonal as the ground mesh, so at() returns
// exactly the height that is drawn.

// Points of the grid whose height is known better than satellites saw it: [x, z, metres above the sea]. From above they see the roofs where houses stand wall to wall.
export const KNOWN = [
  // Around Jalan Hang Lekir. In photos this street is flat, here it rose by 3.9 m within 85 m. The points lie as smoothly between their neighbours as a flat street allows,
  // see docs/places/jalanhanglekir.md.
  [-1750, 1437.5, 38.3], [-1687.5, 1437.5, 38.2], [-1625, 1437.5, 38.6], [-1562.5, 1437.5, 40.5],
  [-1750, 1500, 37.6], [-1687.5, 1500, 37.6], [-1625, 1500, 37.8], [-1562.5, 1500, 39.9],
  [-1750, 1562.5, 36.5], [-1687.5, 1562.5, 37.5], [-1625, 1562.5, 37.8],
];

export class Terrain {
  // heights: see unpackHeights(). What is KNOWN is put right in them, so everybody who hands them on hands on the right ones.
  constructor({ x0, z0, step, cols, rows }, heights) {
    Object.assign(this, { x0, z0, step, cols, rows, h: heights });
    for (const [x, z, y] of KNOWN) {
      const i = (x - x0) / step, j = (z - z0) / step;
      if (Number.isInteger(i) && Number.isInteger(j) && i >= 0 && j >= 0 && i < cols && j < rows) heights[j * cols + i] = Math.round(y * 10);
    }
  }

  // Height in metres.
  at(x, z) {
    let u = (x - this.x0) / this.step;
    let v = (z - this.z0) / this.step;
    const i = Math.max(0, Math.min(this.cols - 2, Math.floor(u)));
    const j = Math.max(0, Math.min(this.rows - 2, Math.floor(v)));
    u = Math.max(0, Math.min(1, u - i));
    v = Math.max(0, Math.min(1, v - j));
    const k = j * this.cols + i;
    const h10 = this.h[k + 1];
    const h01 = this.h[k + this.cols];
    if (u + v <= 1) {
      const h00 = this.h[k];
      return (h00 + u * (h10 - h00) + v * (h01 - h00)) / 10;
    }
    const h11 = this.h[k + this.cols + 1];
    return (h11 + (1 - u) * (h01 - h11) + (1 - v) * (h10 - h11)) / 10;
  }
}

// Heights are stored as decimetres, each one relative to its left neighbour (first column:
// relative to the row above), which compresses far better than the raw values.
export function packHeights(h, cols) {
  const out = new Int16Array(h.length);
  for (let k = 0; k < h.length; k++) {
    const prev = k % cols ? h[k - 1] : k ? h[k - cols] : 0;
    out[k] = h[k] - prev;
  }
  return out;
}

export function unpackHeights(d, cols) {
  const h = new Int16Array(d.length);
  for (let k = 0; k < d.length; k++) {
    const prev = k % cols ? h[k - 1] : k ? h[k - cols] : 0;
    h[k] = d[k] + prev;
  }
  return h;
}
