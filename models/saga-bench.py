# The back seat of the first Proton Saga, after the same photos as saga-seat.py: two places with a dark herringbone above and in front, plain
# light cloth between and beside them, piping that spreads towards the front, and vinyl below. The belts of the restored car are not here:
# the restorers added them.
# Its places are those of the car: x from the front axle's half way ahead, z above the ground. Its middle is at y = 0.

import bpy
import numpy as np
from kit import details, paint
from kit_cloth import Pad, every, fill, looks, panels, piping, rim, sheet, simple, soft, table, unit

# Surfaces of src/life/cabinpaint.js
WEAVE, TWEED, VINYL, CORD, BOARD = (paint(k, c, n) for k, c, n in (("46", 0x979086, "weave"), ("52", 0x6A6259, "tweed"), ("53", 0x3D3631, "vinyl"), ("45", 0x211D1B, "cord"), ("47", 0x2A2623, "board")))


def bench(pad, cloth, places, flip, rows, cols, first=0):
    """The panels of a filled cloth and the piping along its four seams. places: what the two seats are made of, from near to far. first: the row where the piping begins."""
    m, last, n = pad.middle, len(cloth) - 1, looks(cloth, flip)
    (a, b), stops = pad.seam_at, [0, *pad.row_at, last]
    plain = [(0, last, 0, m - b, WEAVE), (0, last, m - a, m + a, WEAVE), (0, last, m + b, 2 * m, WEAVE)]
    panels("cloth", pad, cloth, rows, cols, [*plain, *[(p, q, c, c + b - a, what) for c in (m - b, m + a) for p, q, what in zip(stops, stops[1:], places)]], flip)
    along = [r for r in rows if r >= first]
    for k in (m - b, m - a, m + a, m + b):
        piping("cord", cloth[along, k], n[along, k], 0.0029, CORD, lift=0.001)
    if first:
        for c, d in ((m - b, m - a), (m + a, m + b)):
            across = [k for k in cols if c <= k <= d]
            piping("cord", cloth[first, across], n[first, across], 0.0029, CORD, lift=0.001)
    return n


# ---------- the cushion ----------

top = table((-0.78, 0.466), (-0.6, 0.486), (-0.45, 0.507), (-0.34, 0.52), (-0.27, 0.522), (-0.21, 0.513), (-0.15, 0.5))
nose = lambda a: soft(-0.33, -0.23, a)  # its front end is rounder and goes down lower
cushion = Pad(
    [(-0.222, 0), (-0.219, 0.06), (-0.205, 0.14), (-0.189, 0.23), (-0.182, 0.33), (-0.186, 0.43), (-0.203, 0.51), (-0.233, 0.572), (-0.276, 0.611), (-0.33, 0.627), (-0.45, 0.63), (-0.6, 0.628), (-0.74, 0.618)],
    high=lambda a, s: top(a) + 0.01 * (1 - soft(0, 0.15, np.abs(s))) + 0.009 * soft(0.47, 0.58, np.abs(s)),
    foot=lambda a, s: 0.462 - 0.03 * nose(a), roll=lambda a, s: 0.046 + 0.026 * nose(a), cell=0.009,
    seams=[table((-0.78, 0.158), (-0.6, 0.15), (-0.5, 0.116), (-0.4, 0.082), (-0.3, 0.067), (-0.15, 0.06)), table((-0.78, 0.44), (-0.6, 0.45), (-0.5, 0.476), (-0.4, 0.505), (-0.3, 0.525), (-0.15, 0.536))],
    rows=[(-0.6, 0, 1), (-0.527, 0, 1), (-0.452, 0, 1)], start=-0.735)
below = fill(cushion, lambda p: np.stack([p[:, 0], -p[:, 1], p[:, 2]], 1))
rows, cols = cushion.keep(2.6, 4.6)
n = bench(cushion, below, [WEAVE, WEAVE, WEAVE, TWEED], False, rows, cols, first=cushion.row_at[0])
line, out = rim(below, n, rows, cols)
piping("cord", line, out, 0.0036, CORD, lift=0.0015)
away = unit(out * [1, 1, 0])
skirt = np.stack([line + away * a + [0, 0, b] for a, b in ((0.0005, 0.001), (0.0015, -0.012), (-0.004, -0.045), (-0.014, -0.085), (-0.03, -0.125))], 1)
sheet("skirt", skirt, looks(skirt, True), VINYL, True)

# ---------- the back ----------

AT, UP, OUT = np.array([-0.695, 0.452]), np.array([-0.3466, 0.938]), np.array([0.938, 0.3466])


def leaning(p):
    q = AT + p[:, :1] * UP + p[:, 2:] * OUT
    return np.stack([q[:, 0], -p[:, 1], q[:, 1]], 1)


# Above, both places stand out a little higher than what is between and beside them.
SHAPE = [(0.506, 0), (0.506, 0.085), (0.512, 0.125), (0.531, 0.165), (0.544, 0.215), (0.547, 0.3), (0.543, 0.375), (0.528, 0.43), (0.508, 0.475), (0.494, 0.52), (0.468, 0.566), (0.424, 0.6), (0.36, 0.619), (0.26, 0.627), (0.12, 0.63), (-0.035, 0.628)]
belly = table((-0.06, 0.05), (0, 0.058), (0.1, 0.073), (0.2, 0.073), (0.3, 0.064), (0.42, 0.054), (0.5, 0.049), (0.62, 0.044))
seat = lambda s: soft(0.13, 0.15, s) * (1 - soft(0.44, 0.46, s))  # 1 where somebody leans, 0 between and beside
upright = Pad(
    SHAPE, high=lambda a, s: belly(a) + 0.013 * seat(np.abs(s)) * soft(0.43, 0.47, a) + 0.008 * (1 - soft(0, 0.13, np.abs(s))) + 0.028 * soft(0.45, 0.6, np.abs(s)) * (1 - 0.6 * soft(0.3, 0.5, a)),
    foot=lambda a, s: -0.03 + 0 * a, roll=lambda a, s: 0.05 + 0 * a, cell=0.009,
    seams=[table((-0.06, 0.128), (0.2, 0.132), (0.42, 0.139), (0.62, 0.142)), table((-0.06, 0.44), (0.2, 0.446), (0.42, 0.455), (0.62, 0.458))],
    rows=[(0.028, 0, 1), (0.117, 0, 1), (0.208, 0, 1), (0.3, 0, 1), (0.437, 0, 1)], start=-0.03)
cloth = fill(upright, leaning, flip=True)
rows, cols = upright.keep(2.8, 4.6)
n = bench(upright, cloth, [WEAVE] * 4 + [TWEED] * 2, True, rows, cols)
line, out = rim(cloth, n, rows, cols)
piping("cord", line, out, 0.0036, CORD, lift=0.002)
# Behind it a board. In the car nobody sees it.
board = Pad(SHAPE, high=lambda a, s: -0.05 + 0 * a, foot=lambda a, s: -0.03 + 0 * a, roll=lambda a, s: 0.02 + 0 * a, start=-0.03, cell=0.045)
p = leaning(board.place.reshape(-1, 3)).reshape(board.place.shape)
rows = every(0, len(p) - 1, 3)
sheet("board", p[rows], looks(p)[rows], BOARD)

# ---------- for weak devices ----------

details(*bpy.data.objects)
simple(below, WEAVE, many=(8, 14))
simple(cloth, WEAVE, True, many=(8, 14))
