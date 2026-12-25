// The building above the platforms of a raised MRT station: a long box on the deck with a roof over the tracks. Both lines build it from
// here and give it their own colours and parts. This folder is no look: the game loads only the files in lines/, not this one.
//
// Everything is in station coordinates: u along the platforms, v across, y up from the rails (the platform floor is at FLOOR).

import { FLOOR } from '../../../../shared/station.js';
import { KIND } from '../../../world/build.js';

// A face that looks the way you say, whatever the order of its corners. want: a direction like [0, 1, 0]. uvs: the place of each corner
// in the picture, in metres, if the picture has to run another way (for slats that stand upright).
export function facing(build, pts, want, uvs = null) {
  const [p, q, r] = pts, a = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], c = [r[0] - q[0], r[1] - q[1], r[2] - q[2]];
  const n = [a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]], flip = n[0] * want[0] + n[1] * want[1] + n[2] * want[2] < 0;
  return build.face(flip ? pts.slice().reverse() : pts, null, uvs && (flip ? uvs.slice().reverse() : uvs));
}

// The cross-section of the roof as [v, y] points from the low side to the high side. shape 'gable': two slopes, with a strip of glass
// along the ridge if there is a skylight (its width). 'lean': one slope, down towards the low side.
export function sectionOf(L, { shape = 'gable', eave, ridge, over = 0.5, skylight = 0 }) {
  const vL = L.v0 - over, vR = L.v1 + over, m = (L.v0 + L.v1) / 2, low = FLOOR + eave, high = FLOOR + ridge;
  if (shape === 'lean') return { pts: [[vL, low], [vR, high]], glass: -1 };
  if (!skylight) return { pts: [[vL, low], [m, high], [vR, low]], glass: -1 };
  const k = (high - low) / (m - vL), w = skylight / 2;
  return { pts: [[vL, low], [m - w, high - k * w], [m + w, high - k * w], [vR, low]], glass: 1 };
}

export const heightAt = (pts, v) => {
  for (let i = 1; i < pts.length; i++) if (v <= pts[i][0] || i === pts.length - 1) {
    const [v0, y0] = pts[i - 1], [v1, y1] = pts[i];
    return y0 + ((y1 - y0) * (Math.max(v0, Math.min(v1, v)) - v0)) / (v1 - v0);
  }
  return pts[0][1];
};

// The roof over all of it. o: shape, eave, ridge, over, skylight (see sectionOf), thick, top and under (colours), eaveUnder (another
// colour for the underside near each eave, over eaveShare of the slope, 0.5 if it is missing), edge (the thin fascia), lamp (the colour of
// the tubes) and lamps (the v of each row of tubes), glass (the colour of the skylight). Returns the section, for the walls.
export function* roofOver(t, o) {
  const { b, g, L } = t, [u0, u1] = [-L.long - 0.4, L.long + 0.4], thick = o.thick ?? 0.3;
  const { pts, glass } = sectionOf(L, o);
  for (let i = 1; i < pts.length; i++) {
    const [[va, ya], [vb, yb]] = [pts[i - 1], pts[i]];
    if (i - 1 === glass) {
      g.use(o.glass ?? 0xbfe0ee, KIND.glass, { glow: 0.25 });
      facing(g, [[u0, ya, va], [u1, ya, va], [u1, yb, vb], [u0, yb, vb]], [0, 1, 0]);
      facing(g, [[u0, ya, va], [u1, ya, va], [u1, yb, vb], [u0, yb, vb]], [0, -1, 0]);
      continue;
    }
    b.use(o.top, KIND.panel, { night: 0.05 });
    facing(b, [[u0, ya, va], [u1, ya, va], [u1, yb, vb], [u0, yb, vb]], [0, 1, 0]);
    const under = (color, [v0, y0], [v1, y1]) => {
      b.use(color, KIND.panel, { night: 0.55, lit: 0.04 });
      facing(b, [[u0, y0 - thick, v0], [u1, y0 - thick, v0], [u1, y1 - thick, v1], [u0, y1 - thick, v1]], [0, -1, 0]);
    };
    if (o.eaveUnder) { // the lower part of the slope has its own colour
      const first = ya <= yb, k = o.eaveShare ?? 0.5, vm = first ? va + (vb - va) * k : vb - (vb - va) * k, ym = ya + (yb - ya) * ((vm - va) / (vb - va));
      under(o.eaveUnder, first ? [va, ya] : [vb, yb], [vm, ym]);
      under(o.under, [vm, ym], first ? [vb, yb] : [va, ya]);
    } else under(o.under, [va, ya], [vb, yb]);
    b.use(o.edge ?? o.top, KIND.paint, { night: 0.2 });
    for (const u of [u0, u1]) facing(b, [[u, ya - thick, va], [u, ya, va], [u, yb, vb], [u, yb - thick, vb]], [u < 0 ? -1 : 1, 0, 0]);
    yield;
  }
  b.use(o.edge ?? o.top, KIND.paint, { night: 0.2 });
  for (const [v, y, k] of [[pts[0][0], pts[0][1], -1], [pts.at(-1)[0], pts.at(-1)[1], 1]]) facing(b, [[u0, y - thick, v], [u1, y - thick, v], [u1, y, v], [u0, y, v]], [0, 0, k]);
  // Rows of tubes. They hang a little below the ceiling.
  b.use(o.lamp ?? 0xfff6e4, 0, { glow: 0.95 });
  for (const v of o.lamps ?? []) {
    for (let u = u0 + 3; u < u1 - 3; u += 12) b.box(u, Math.min(u + 11.4, u1 - 3), heightAt(pts, v) - thick - 0.07, heightAt(pts, v) - thick - 0.02, v - 0.07, v + 0.07, 'yxXzZ');
    yield;
  }
  return pts;
}

// The two long walls of the box, from the deck up to the roof. bands: from the bottom up, { y0, y1 (above the rails), color, kind,
// glass: it is a pane (then color is its tint), upright: slats that stand upright, out: how far it stands out, night }. posts: { color, every, y0, y1 } thin
// steel between the panes. People see both sides of every band.
export function* longWalls(t, { bands, posts, pts }, off = 0.1) {
  const { b, g, L, plain } = t, [u0, u1] = [-L.long - 0.4, L.long + 0.4];
  for (const k of [-1, 1]) {
    const v = k < 0 ? L.v0 - off : L.v1 + off;
    for (const band of bands) {
      const top = Math.min(band.y1, heightAt(pts, v) - (band.under ?? 0.32)), x = v + k * (band.out ?? 0);
      if (top <= band.y0) continue;
      if (band.glass) {
        g.use(band.color, KIND.glass, { glow: band.glow ?? 0.03 });
        for (const f of [k, -k]) facing(g, [[u0, band.y0, x], [u1, band.y0, x], [u1, top, x], [u0, top, x]], [0, 0, f]);
      } else if (band.upright) {
        // The louvre picture runs across the surface; turned, its stripes stand upright. One face for the whole wall.
        b.use(band.color, KIND.louver, { night: band.night ?? 0.3, lit: band.lit ?? 0 });
        for (const f of [k, -k]) facing(b, [[u0, band.y0, x], [u1, band.y0, x], [u1, top, x], [u0, top, x]], [0, 0, f], [[0, u0], [0, u1], [top - band.y0, u1], [top - band.y0, u0]]);
      } else {
        b.use(band.color, band.kind ?? KIND.panel, { night: band.night ?? 0.3, lit: band.lit ?? 0 });
        b.box(u0, u1, band.y0, top, Math.min(x, v) - 0.05, Math.max(x, v) + 0.05, band.out ? 'yYzZ' : 'zZ');
      }
    }
    if (posts) {
      b.use(posts.color, KIND.steel, { night: 0.3 });
      const step = plain ? posts.every * 2 : posts.every;
      for (let u = u0 + 1; u < u1; u += step) b.box(u - 0.04, u + 0.04, posts.y0, Math.min(posts.y1, heightAt(pts, v) - 0.3), v - 0.08, v + 0.08, 'xXzZ');
    }
    yield;
  }
}
