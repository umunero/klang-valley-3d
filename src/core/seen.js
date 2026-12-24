// What the camera can see, roughly: everything inside a round cone. Quick enough to ask for every car
// and every person before each picture, so that nothing behind the camera has to be drawn.

const WIDER = 0.12; // radians more on every side, because the camera may still turn before the picture is drawn

export class Seen {
  look(camera) {
    const e = camera.matrixWorld.elements, l = Math.hypot(e[8], e[9], e[10]) || 1;
    this.x = -e[8] / l;
    this.y = -e[9] / l;
    this.z = -e[10] / l;
    const up = Math.tan((camera.fov * Math.PI) / 360), half = Math.min(1.5, Math.atan(Math.hypot(up, up * camera.aspect)) + WIDER);
    this.sin = Math.sin(half);
    this.cos = Math.cos(half);
  }

  // x, y, z: where something is, counted from the camera. r: how far it reaches around that point.
  has(x, y, z, r) {
    const ahead = x * this.x + y * this.y + z * this.z;
    const beside = Math.sqrt(Math.max(0, x * x + y * y + z * z - ahead * ahead));
    return beside * this.cos - ahead * this.sin < r;
  }
}
