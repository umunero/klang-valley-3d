# The back seat of the first Proton Saga, after the same photos as saga-seat.py: two places with a dark herringbone above and in front, plain
# light cloth between and beside them, piping, and vinyl below. Beside the doors its back comes forward around the arches of the wheels.
# Its places were measured in a photo of it, from the windows and the seams on both sides. The belts of the restored car are not here: the restorers added them.
# Its places are those of the car: x forward from the middle between the axles, z above the ground. Its middle is at y = 0.

import bpy
import numpy as np
from kit import details, paint
from kit_cloth import Pad, every, fill, looks, panels, piping, rim, sheet, simple, soft, table, unit

# Surfaces of src/life/cabinpaint.js
WEAVE, TWEED, VINYL, CORD, BOARD = (paint(k, c, n) for k, c, n in (("46", 0x7D7E7E, "weave"), ("52", 0x5F5F5E, "tweed"), ("53", 0x333436, "vinyl"), ("45", 0x1F1D1C, "cord"), ("47", 0x292725, "board")))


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

FLOOR = 0.302
top = table((-0.92, 0.46), (-0.87, 0.466), (-0.77, 0.485), (-0.67, 0.495), (-0.57, 0.519), (-0.47, 0.546), (-0.41, 0.557), (-0.37, 0.554), (-0.34, 0.545), (-0.3, 0.53))
edge = table((-0.92, 0.43), (-0.7, 0.45), (-0.56, 0.487), (-0.46, 0.518), (-0.39, 0.529), (-0.3, 0.531))
cushion = Pad(
    [(-0.333, 0), (-0.334, 0.08), (-0.336, 0.16), (-0.337, 0.26), (-0.338, 0.34), (-0.345, 0.41), (-0.361, 0.46), (-0.386, 0.506), (-0.42, 0.55), (-0.462, 0.597), (-0.51, 0.631), (-0.57, 0.648), (-0.66, 0.652), (-0.78, 0.65), (-0.89, 0.645)],
    high=lambda a, s: top(a) + 0.01 * (1 - soft(0, 0.16, np.abs(s))) + 0.006 * soft(0.5, 0.6, np.abs(s)) + 0.016 * soft(0.5, 0.63, np.abs(s)) * (1 - soft(-0.66, -0.45, a)),
    foot=lambda a, s: edge(a), roll=lambda a, s: 0.046 + 0.012 * soft(-0.45, -0.36, a), cell=0.009,
    seams=[table((-0.92, 0.16), (-0.84, 0.163), (-0.77, 0.174), (-0.67, 0.179), (-0.59, 0.184), (-0.52, 0.177), (-0.457, 0.17), (-0.4, 0.167), (-0.365, 0.165), (-0.34, 0.158), (-0.3, 0.155)),
           table((-0.92, 0.488), (-0.84, 0.493), (-0.77, 0.5), (-0.67, 0.507), (-0.58, 0.506), (-0.47, 0.504), (-0.37, 0.505), (-0.3, 0.505))],
    rows=[(-0.771, 0, 1), (-0.669, 0, 1), (-0.575, 0, 1)], start=-0.88)
below = fill(cushion, lambda p: np.stack([p[:, 0], -p[:, 1], p[:, 2]], 1))
rows, cols = cushion.keep(2.6, 4.6)
n = bench(cushion, below, [WEAVE, WEAVE, WEAVE, TWEED], False, rows, cols)
line, out = rim(below, n, rows, cols)
piping("cord", line, out, 0.0036, CORD, lift=0.0015)
away = unit(out * [1, 1, 0])
down = (FLOOR - line[:, 2])[:, None] * [0, 0, 1]
skirt = np.stack([line + away * a + down * b for a, b in ((0.0005, 0), (0.0015, 0.06), (-0.003, 0.22), (-0.014, 0.5), (-0.024, 0.75), (-0.034, 1))], 1)
sheet("skirt", skirt, looks(skirt, True), VINYL, True)

# ---------- the back ----------

AT, UP, OUT = np.array([-0.915, 0.448]), np.array([-0.298, 0.9546]), np.array([0.9546, 0.298])


def leaning(p):
    q = AT + p[:, :1] * UP + p[:, 2:] * OUT
    return np.stack([q[:, 0], -p[:, 1], q[:, 1]], 1)


# Above, both places stand out a little higher than what is between and beside them.
SHAPE = [(0.604, 0), (0.604, 0.09), (0.608, 0.13), (0.617, 0.17), (0.622, 0.22), (0.623, 0.32), (0.62, 0.4), (0.612, 0.45), (0.602, 0.49), (0.592, 0.528), (0.573, 0.564), (0.543, 0.595), (0.5, 0.618), (0.44, 0.629), (0.3, 0.632), (0.15, 0.633), (-0.065, 0.633)]
belly = table((-0.08, 0.055), (0, 0.06), (0.1, 0.07), (0.2, 0.076), (0.35, 0.077), (0.45, 0.068), (0.5, 0.06), (0.56, 0.05), (0.64, 0.038))
seat = lambda s: soft(0.16, 0.18, s) * (1 - soft(0.485, 0.505, s))  # 1 where somebody leans, 0 between and beside
arch = table((-0.08, 0.16), (0, 0.166), (0.07, 0.172), (0.15, 0.137), (0.25, 0.076), (0.35, 0.037), (0.44, 0.014), (0.53, 0.004), (0.64, 0))  # how far it comes forward beside the doors
upright = Pad(
    SHAPE, high=lambda a, s: belly(a) + 0.013 * seat(np.abs(s)) * soft(0.495, 0.53, a) + 0.008 * (1 - soft(0, 0.16, np.abs(s))) + 0.008 * soft(0.5, 0.58, np.abs(s)) + arch(a) * np.clip((np.abs(s) - 0.494) / 0.112, 0, 1) ** 1.12,
    foot=lambda a, s: -0.03 + 0 * a, roll=lambda a, s: 0.05 - 0.014 * (1 - soft(0.15, 0.4, a)), cell=0.009,
    seams=[table((-0.08, 0.146), (0, 0.148), (0.15, 0.16), (0.35, 0.172), (0.5, 0.176), (0.64, 0.172)), table((-0.08, 0.488), (0, 0.49), (0.35, 0.49), (0.5, 0.494), (0.64, 0.5))],
    rows=[(0.14, 0, 1), (0.254, 0, 1), (0.355, 0, 1), (0.5, 0, 1)], start=-0.06)
cloth = fill(upright, leaning, flip=True)
rows, cols = upright.keep(2.8, 4.6)
n = bench(upright, cloth, [WEAVE] * 3 + [TWEED] * 2, True, rows, cols)
line, out = rim(cloth, n, rows, cols)
piping("cord", line, out, 0.0036, CORD, lift=0.002)
# Behind it a board. In the car nobody sees it.
board = Pad(SHAPE, high=lambda a, s: -0.05 + 0 * a, foot=lambda a, s: -0.03 + 0 * a, roll=lambda a, s: 0.02 + 0 * a, start=-0.06, cell=0.045)
p = leaning(board.place.reshape(-1, 3)).reshape(board.place.shape)
rows = every(0, len(p) - 1, 3)
sheet("board", p[rows], looks(p)[rows], BOARD)

# ---------- for weak devices ----------

details(*bpy.data.objects)
simple(below, WEAVE, many=(8, 14))
simple(cloth, WEAVE, True, many=(8, 14))
