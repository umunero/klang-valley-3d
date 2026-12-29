// The free bus of Smart Selangor in Shah Alam, which Rapid KL drives: the body of the Higer in yellow, orange and crimson that run into each other. After photos of three buses of the
// lines SA04 and SA05. Its rear is on none of them: it is made in the same colours. The coats of arms on its sides are left out.

import { matt, paint } from './fittings.js';
import { CORNER, EDGE, LINE, PANEL, bus, like } from './higer.js';
import { word } from './letters.js';
import { both, rect, round, stroke, at } from './skin.js';

const CRIMSON = [0xa8, 0x18, 0x30], ORANGE = [0xc2, 0x4a, 0x18], GOLD = [0xd6, 0x8a, 0x1a], YELLOW = paint(0xd8b010), RED = paint(0xa8161e), INK = matt(0xeeefef);
const mixed = (a, b, t) => { const s = Math.max(0, Math.min(1, t)), [r, g, c] = a.map((v, i) => Math.round(v + (b[i] - v) * s)); return (r << 16) | (g << 8) | c; };
// How orange the sides are: at both ends and low down more than in the middle.
const SHARE = { [-1]: [[-6, 0.35], [-3.4, 0.45], [-0.95, 0.9], [-0.9, 0.1], [2.4, 0.15], [4, 0.5], [6, 1]], 1: [[-6, 0.45], [-3.5, 0.2], [0.5, 0.05], [2.6, 0.2], [4.2, 0.55], [6, 1]] };
const sides = () => ({ ...paint(0xb02a26), fade: ([x, y, z]) => mixed(CRIMSON, ORANGE, at(SHARE[z < 0 ? -1 : 1], x) + (0.9 - y) * 0.45) });
const front = () => ({ ...paint(0xc96a16), fade: ([, y]) => mixed(ORANGE, GOLD, (y - 0.55) / 0.4) });

// The upper edge of the black windows goes up and down in steps, from the front to the rear.
const TOP = {
  left: [[5.5, 2.8], [3.6, 2.84], [3.45, 2.77], [1.7, 2.77], [1.55, 2.69], [-1.28, 2.69], [-1.45, 2.75], [-2.87, 2.75], [-3.02, 2.7], [-5.86, 2.7]],
  right: [[5.72, 2.84], [3.13, 2.84], [2.75, 2.8], [1.2, 2.8], [0.97, 2.69], [-1.65, 2.69], [-1.8, 2.75], [-3.1, 2.75], [-3.2, 2.69], [-5.86, 2.69]],
};
const LOW = [[-5.86, 1.53], [-4.95, 1.53], [-4.6, LINE]];
const rim = (x, n, r = 0.63) => Array.from({ length: n + 1 }, (_, i) => [x + Math.cos((i / n) * Math.PI) * r, 0.47 + Math.sin((i / n) * Math.PI) * r]);

export const selangor = {
  id: 'selangor', name: 'Smart Selangor bus in Shah Alam, Higer KLQ6129G', ...like,
  make: (pen, lod) => bus(pen, lod, {
    base: paint(0xb2401a), plate: 'RAPID 436', route: ['SA05', 'SMK BUKIT'], unit: 0xa8161e, cover: 0xd9dbda, seats: 0x2f4a7a,
    band: { left: [...TOP.left, ...LOW, [5.5, LINE]], right: [...TOP.right, ...LOW, [5.72, LINE]] },
    colours(skin) {
      const far = lod === 2, cuts = lod ? [-6.1, -0.92, 2.4, 6.1] : [-6.1, -3.4, -0.92, 2.4, 4.1, 6.1];
      skin.band(EDGE - 0.3, 9, RED);
      // The sides in pieces, so that the colours can run.
      cuts.slice(1).forEach((x, i) => { skin.cut('sides', rect(cuts[i], x, 0.2, LINE + 0.25), sides()); });
      skin.cut('rear', rect(-1.3, 1.3, 0.7, 1.7), { ...paint(0xb02a26), fade: ([, y]) => mixed(ORANGE, CRIMSON, (y - 0.7) / 0.9) });
      skin.cut('rear', rect(-1.3, 1.3, 1.7, 2.9), RED);
      // The front: yellow above and at the corners, the panel orange.
      skin.cut('top', rect(5.35, 6.2, -1.4, 1.4), YELLOW);
      skin.cut('sides', [[5.0, EDGE + 0.02], [4.7, 3.2], [6.1, 3.2], [6.1, 0.95], [5.5, 0.95], [5.5, EDGE - 0.02]], YELLOW);
      skin.cut('front', both(CORNER), { ...paint(0xc97010), fade: ([, y]) => mixed(ORANGE, [0xd8, 0xa0, 0x10], (y - 0.7) / 0.45) });
      skin.cut('front', PANEL, front());
      skin.cut('front', [[-0.79, 1.075], [0.79, 1.075], [0.72, 0.985], [0.6, 0.96], [-0.6, 0.96], [-0.72, 0.985]], { hex: 0xb4babd, kind: 29 });
      if (far) return;
      for (const side of ['left', 'right']) skin.cut(side, stroke(TOP[side].map(([x, y]) => [Math.max(x, -5.75), y + 0.035]), 0.07), YELLOW);
      for (const x of [3.35, -2.75]) skin.cut('sides', stroke(rim(x, lod ? 5 : 10), 0.11), YELLOW);
    },
    letters(skin) {
      if (lod === 2) return;
      const yellow = (where, points, wide = 0.055) => skin.lay(where, stroke(points, wide), YELLOW);
      yellow('left', [[2.68, 0.45], [0.6, 0.45]]);
      yellow('left', [[-0.92, 1.2], [-1.2, 1.27], [-3.3, 1.27], [-3.5, 1.22], [-4.5, 1.22], [-4.7, 1.3]]);
      yellow('right', [[2.66, 0.45], [-0.75, 0.45], [-1.55, 1.27], [-2.6, 1.27]], 0.07);
      yellow('right', [[-1.3, 0.35], [-1.95, 1.27]], 0.13);
      yellow('right', [[5.5, 0.45], [4.05, 0.45]]);
      yellow('right', [[-3.4, 1.27], [-4.5, 1.27], [-4.85, 1.46], [-5.8, 1.46]]);
      if (lod) return;
      for (const where of ['left', 'right']) {
        const way = where === 'left' ? -1 : 1, x = where === 'left' ? 2.25 : 0.75;
        skin.lay(where, word(where, 'BAS', [x, 1.12], 0.15, { slant: 0.2, bold: 0.14 }), matt(0x17181a));
        skin.lay(where, word(where, 'SMART Selangor', [x + way * 0.42, 1.12], 0.13, { bold: 0.2, gap: 0.12, narrow: 0.8 }), INK);
        skin.lay(where, word(where, where === 'left' ? 'SHAH ALAM BANDAR RAYA RENDAH KARBON 2035' : 'SHAH ALAM MESRA PENGANGKUTAN AWAM 2035', [where === 'left' ? -1.5 : -4.95, 2.83], 0.105, { bold: 0.18, narrow: 0.85 }), INK);
        [0x2f7a3c, 0xc07a1a, 0xd9d9d4, 0xb84a1a, 0x23262a].forEach((hex, i) => skin.lay(where, rect(...(where === 'left' ? [1.35 - i * 0.16, 1.48 - i * 0.16] : [-0.9 + i * 0.16, -0.77 + i * 0.16]), 2.81, 2.93), matt(hex)));
      }
      // The small red sign with a bus on the front panel.
      skin.lay('front', rect(-0.125, 0.125, 0.66, 0.92, 0.03, 2), matt(0xb0162c), { out: 0.008 });
      skin.lay('front', [rect(-0.075, 0.075, 0.75, 0.87, 0.02, 2), round(-0.05, 0.74, 0.02, 8), round(0.05, 0.74, 0.02, 8), rect(-0.09, 0.09, 0.685, 0.7)], INK, { out: 0.011 });
      skin.lay('front', rect(-0.055, 0.055, 0.8, 0.85), matt(0xb0162c), { out: 0.014 });
    },
  }),
};
