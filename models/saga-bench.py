# The back seat of the first Proton Saga, after the same photos as saga-seat.py: two places with a dark herringbone above and in front, plain
# light cloth between and beside them, thin cords in the seams, and vinyl below. Beside the doors its back comes forward around the arches of the wheels.
# Its seams, its edges and how far it bulges were measured in two photos at once: one from the driver's place, one through the open door behind. The belts of the restored car are not here: the restorers added them.
# Its places are those of the car: x forward from the middle between the axles, z above the ground. Its middle is at y = 0.

import bpy
import numpy as np
from kit import details, paint
from kit_cloth import Pad, every, fill, lengths, looks, panels, piping, rim, sheet, simple, soft, table, unit

# Surfaces of src/life/cabinpaint.js
WEAVE, TWEED, VINYL, CORD, BOARD = (paint(k, c, n) for k, c, n in (("46", 0x7D7E7E, "weave"), ("52", 0x5F5F5E, "tweed"), ("53", 0x333436, "vinyl"), ("45", 0x1F1D1C, "cord"), ("47", 0x292725, "board")))
SEWN, EDGED = 0.0023, 0.0031  # how thick the cords are in a seam and along an edge


def bench(pad, cloth, places, flip, rows, cols):
    """The panels of a filled cloth and the piping along its four seams. places: what the two seats are made of, from near to far."""
    m, last, n = pad.middle, len(cloth) - 1, looks(cloth, flip)
    (a, b), stops = pad.seam_at, [0, *pad.row_at, last]
    plain = [(0, last, 0, m - b, WEAVE), (0, last, m - a, m + a, WEAVE), (0, last, m + b, 2 * m, WEAVE)]
    panels("cloth", pad, cloth, rows, cols, [*plain, *[(p, q, c, c + b - a, what) for c in (m - b, m + a) for p, q, what in zip(stops, stops[1:], places)]], flip)
    for k in (m - b, m - a, m + a, m + b):
        piping("cord", cloth[rows, k], n[rows, k], SEWN, CORD, lift=0.001)
    return n


# ---------- the cushion ----------

FLOOR = 0.302
top = table((-0.92, 0.45), (-0.87, 0.458), (-0.77, 0.472), (-0.67, 0.484), (-0.57, 0.517), (-0.47, 0.541), (-0.41, 0.546), (-0.37, 0.543), (-0.34, 0.535), (-0.3, 0.52))
fall = table((-0.92, 0.008), (-0.7, 0.009), (-0.62, 0.014), (-0.53, 0.018), (-0.44, 0.013), (-0.4, 0.018), (-0.36, 0.026), (-0.3, 0.028))  # so much lower it is at the seams beside the doors
edge = table((-0.92, 0.455), (-0.7, 0.477), (-0.64, 0.476), (-0.59, 0.466), (-0.55, 0.456), (-0.51, 0.457), (-0.475, 0.47), (-0.44, 0.492), (-0.415, 0.507), (-0.38, 0.511), (-0.3, 0.514))  # its hem hangs low at the corners in front
cushion = Pad(
    [(-0.335, 0), (-0.336, 0.08), (-0.338, 0.16), (-0.34, 0.26), (-0.343, 0.35), (-0.354, 0.425), (-0.374, 0.478), (-0.4, 0.518), (-0.436, 0.546), (-0.475, 0.568), (-0.515, 0.598), (-0.555, 0.634), (-0.6, 0.655), (-0.66, 0.661), (-0.76, 0.658), (-0.82, 0.651), (-0.89, 0.643)],  # behind it comes in beside the wheel
    high=lambda a, s: top(a) - fall(a) * np.clip((np.abs(s) - 0.165) / 0.31, 0, 1) ** 1.4 + 0.008 * (1 - soft(0, 0.15, np.abs(s))) + 0.006 * soft(0.48, 0.58, np.abs(s)) + 0.012 * soft(0.48, 0.61, np.abs(s)) * (1 - soft(-0.62, -0.45, a)),
    foot=lambda a, s: edge(a), roll=lambda a, s: 0.04 + 0.014 * soft(-0.45, -0.36, a), cell=0.009,
    seams=[table((-0.92, 0.16), (-0.84, 0.161), (-0.73, 0.166), (-0.67, 0.168), (-0.59, 0.17), (-0.52, 0.165), (-0.457, 0.158), (-0.4, 0.152), (-0.365, 0.15), (-0.34, 0.148), (-0.3, 0.146)),
           table((-0.92, 0.476), (-0.84, 0.478), (-0.708, 0.479), (-0.62, 0.478), (-0.53, 0.475), (-0.465, 0.47), (-0.4, 0.464), (-0.34, 0.462), (-0.3, 0.461))],
    rows=[(-0.774, 0, 1), (-0.677, 0, 1), (-0.568, 0, 1)], start=-0.88)
below = fill(cushion, lambda p: np.stack([p[:, 0], -p[:, 1], p[:, 2]], 1))
rows, cols = cushion.keep(2.6, 4.6)
n = bench(cushion, below, [WEAVE, WEAVE, WEAVE, TWEED], False, rows, cols)
line, out = rim(below, n, rows, cols)
piping("cord", line, out, EDGED, CORD, lift=0.0015)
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
SHAPE = [(0.604, 0), (0.604, 0.09), (0.608, 0.13), (0.617, 0.17), (0.622, 0.22), (0.623, 0.32), (0.62, 0.4), (0.613, 0.46), (0.606, 0.51), (0.598, 0.55), (0.584, 0.59), (0.558, 0.625), (0.53, 0.64), (0.5, 0.65), (0.45, 0.657), (0.36, 0.661), (0.2, 0.662), (0.05, 0.661), (-0.03, 0.657), (-0.065, 0.654)]
belly = table((-0.08, 0.08), (0.03, 0.093), (0.125, 0.0975), (0.23, 0.092), (0.335, 0.079), (0.48, 0.0655), (0.585, 0.0505), (0.64, 0.04))
inner = table((-0.08, 0.157), (0.125, 0.16), (0.3, 0.162), (0.475, 0.165), (0.64, 0.163))
outer = table((-0.08, 0.466), (0.125, 0.469), (0.22, 0.473), (0.33, 0.482), (0.42, 0.487), (0.5, 0.491), (0.64, 0.497))
rise = table((-0.08, 0.024), (0.1, 0.02), (0.16, 0.02), (0.22, 0.013), (0.33, 0.009), (0.42, -0.001), (0.486, -0.008), (0.55, -0.013), (0.6, -0.017), (0.64, -0.018))  # how much further out it is at the seams beside the doors
middle = table((-0.08, -0.018), (0.1, -0.017), (0.15, -0.014), (0.2, -0.018), (0.3, -0.018), (0.4, -0.02), (0.5, -0.018), (0.64, -0.01))  # and how much less far between the two places
HOLLOW = 0.015  # where one leans it is hollow: a belt that lies across it shows that
# Its edge beside the doors: how far that comes forward around the wheel, and how far it is from the middle
side = table((-0.08, 0.2215), (-0.025, 0.2206), (0.0165, 0.2157), (0.1, 0.1875), (0.1705, 0.1653), (0.22, 0.146), (0.265, 0.1246), (0.31, 0.106), (0.352, 0.0878), (0.393, 0.0734), (0.434, 0.0622), (0.4745, 0.0538), (0.5023, 0.0489), (0.53, 0.0398), (0.558, 0.0254), (0.6, 0), (0.64, -0.03))
wide = table((-0.08, 0.654), (0, 0.66), (0.2, 0.662), (0.36, 0.661), (0.45, 0.657), (0.5, 0.65), (0.53, 0.64), (0.558, 0.625), (0.6, 0.58), (0.64, 0.56))
seat = lambda s: soft(0.15, 0.175, s) * (1 - soft(0.475, 0.5, s))  # 1 where somebody leans, 0 between and beside


def full(a, s):
    s, low, far = np.abs(s), outer(a), wide(a)
    u = np.clip((s - low) / (far - low), 0, 1)
    leant = belly(a) + rise(a) * np.clip((s - 0.165) / (low - 0.165), 0, 1) + 0.012 * seat(s) * (1 - soft(0.38, 0.48, s)) * soft(0.485, 0.52, a) + middle(a) * (1 - soft(0.02, 0.15, s))
    leant = leant - HOLLOW * soft(0.165, 0.26, s) * (1 - soft(0.42, 0.485, s)) * (1 - soft(0.45, 0.5, a))
    beside = (belly(a) + rise(a) - 0.006) * (1 - u) + side(a) * u + BULGE * 4 * u * (1 - u) + 0.006 * (1 - soft(0, 0.12, u))
    return np.where(s > low, beside, leant)


BULGE = 0.006  # what is filled into it makes the rest
upright = Pad(
    SHAPE, high=full, foot=lambda a, s: -0.03 + (side(a) + 0.03) * soft(0.5, 0.6, np.abs(s)), roll=lambda a, s: 0.05 - 0.034 * soft(0.52, 0.61, np.abs(s)), cell=0.009,
    seams=[inner, outer], rows=[(0.124, 0, 1), (0.231, 0, 1), (0.337, 0, 1), (0.49, 0, 1)], start=-0.06)
cloth = fill(upright, leaning, flip=True)
upright.flat = lengths(upright, cloth)  # beside the doors it comes forward so far that the weave has to follow it
rows, cols = upright.keep(2.8, 4.6)
n = bench(upright, cloth, [WEAVE] * 3 + [TWEED] * 2, True, rows, cols)
line, out = rim(cloth, n, rows, cols)
piping("cord", line, out, EDGED, CORD, lift=0.0015)
# Behind that cord, beside the doors, a dark side: one sees it where the felt over the wheel ends
for k, turn in ((0, False), (-1, True)):
    q = cloth[rows, k]
    flank = np.stack([q - np.array([OUT[0], 0, OUT[1]]) * d - np.array([0, np.sign(q[0, 1]), 0]) * w for d, w in ((0.0005, 0.0005), (0.012, 0.014), (0.05, 0.03))], 1)
    sheet("flank", flank, looks(flank, turn), VINYL, turn)
# Behind it a board. In the car nobody sees it. It ends 3 cm further in, where that side does, or it would stand in the housing of the wheel
board = Pad([(a, s - 0.03 * soft(0.3, 0.45, s)) for a, s in SHAPE], high=lambda a, s: -0.05 + 0 * a, foot=lambda a, s: -0.03 + 0 * a, roll=lambda a, s: 0.02 + 0 * a, start=-0.06, cell=0.045)
p = leaning(board.place.reshape(-1, 3)).reshape(board.place.shape)
rows = every(0, len(p) - 1, 3)
sheet("board", p[rows], looks(p)[rows], BOARD)

# ---------- for weak devices ----------

details(*bpy.data.objects)
simple(below, WEAVE, many=(8, 14))
simple(cloth, WEAVE, True, many=(8, 14))
