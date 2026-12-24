// Ground height lookup shared by the data scripts and the game.
// Each grid cell is split along the same diagonal as the ground mesh, so at() returns
// exactly the height that is drawn.

export class Terrain {
  constructor({ x0, z0, step, cols, rows }, heights) {
    Object.assign(this, { x0, z0, step, cols, rows, h: heights });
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
