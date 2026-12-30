// Works out what every landmark model looks like, and what people bump into. Used by worker.js in
// the background, or by index.js on the page where a browser has no background helpers.

import { Terrain } from '../../shared/terrain.js';
import { whole } from '../core/chores.js';
import { Build } from '../world/build.js';
import { underfoot } from '../world/underfoot.js';

const MODELS = Object.fromEntries(Object.values(import.meta.glob(['./*.js', '!./index.js', '!./worker.js', '!./models.js'], { eager: true })).map((m) => [m.default.id, m.default]));

export class Models {
  constructor(grid, heights) {
    this.terrain = new Terrain(grid, heights);
  }

  // detail: 'near', 'far' or 'solids'.
  make({ id, detail, x, y, z }) {
    const model = MODELS[id];
    const ground = (u, v) => this.terrain.at(x + u, z + v) - y;
    if (detail === 'solids') return { ...solidParts(model, x, y, z, ground), color: model.paint ?? '', top: model.paintTop ?? '', surfaces: model.surfaces };
    const solid = new Build(), glass = new Build();
    (model[detail] ?? model.near).call(model, solid, { ground, glass });
    // The ground it lays around itself, and the steps of its stairs
    const { raised, steps } = whole(underfoot(solid, x, y, z, { land: (px, pz) => this.terrain.at(px, pz), floors: solidParts(model, x, y, z, ground).floors }));
    return { solid: solid.idx.length ? solid.data() : null, glass: glass.idx.length ? glass.data() : null, raised: Float64Array.from(raised), steps: Float64Array.from(steps) };
  }
}

// What people bump into and walk on, in world positions. y counts from the ground at the model's origin.
export function solidParts(model, x, y, z, ground) {
  const walls = [], floors = [];
  let r = 10;
  const far = (px, pz) => { r = Math.max(r, Math.hypot(px, pz) + 2); };
  model.solids?.({
    ground,
    wall(points, bottom, top, closed = true) {
      const n = closed ? points.length : points.length - 1;
      for (let i = 0; i < n; i++) {
        const a = points[i], b = points[(i + 1) % points.length];
        far(a[0], a[1]);
        far(b[0], b[1]);
        walls.push(x + a[0], z + a[1], x + b[0], z + b[1], y + bottom, y + top);
      }
    },
    floor(points) {
      for (const p of points) far(p[0], p[2]);
      for (let i = 2; i < points.length; i++) for (const p of [points[0], points[i - 1], points[i]]) floors.push(x + p[0], z + p[2], y + p[1]);
    },
  });
  return { r, walls: Float64Array.from(walls), floors: Float64Array.from(floors) };
}
