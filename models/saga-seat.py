# A front seat of the first Proton Saga, after photos of a restored one from 1990 (paultan.org, 28 June 2023, only looked at): light cloth on
# its round sides, a dark herringbone in front, above and on the head rest, thin piping in the seams, and vinyl behind and below.
# How it leans, how thick it is and where the vinyl ends was measured in one of them, from the windows of the car.
# Its places are those of the car: x forward from the middle between the axles, z above the ground. Its middle is at y = 0. The game pushes it back a little.

import bpy
import numpy as np
from kit import details, paint
from kit_cloth import Pad, fill, looks, panels, piping, rim, sheet, simple, soft, table, unit

# Surfaces of src/life/cabinpaint.js
WEAVE, TWEED, VINYL, CORD = paint("46", 0x7D7E7E, "weave"), paint("52", 0x5F5F5E, "tweed"), paint("53", 0x333436, "vinyl"), paint("45", 0x1F1D1C, "cord")


def seat(pad, cloth, list_, flip, cord, rows, cols):
    """The panels of a filled cloth and the piping along its seams."""
    m, last, n = pad.middle, len(cloth) - 1, looks(cloth, flip)
    s, stops = pad.seam_at[0], [0, *pad.row_at, last]
    panels("cloth", pad, cloth, rows, cols, [(0, last, 0, m - s, WEAVE), (0, last, m + s, 2 * m, WEAVE), *[(a, b, m - s, m + s, p) for a, b, p in zip(stops, stops[1:], list_)]], flip)
    for k in (m - s, m + s):
        piping("cord", cloth[rows, k], n[rows, k], cord, CORD, lift=0.001)
    return n


# ---------- the cushion ----------

middle = table((-0.08, 0.452), (0, 0.4495), (0.1, 0.4515), (0.2, 0.46), (0.3, 0.471), (0.38, 0.478), (0.43, 0.476), (0.47, 0.468), (0.52, 0.452))
nose = lambda a: soft(0.4, 0.475, a)  # its front end is rounder and goes down lower
cushion = Pad(
    [(0.492, 0), (0.4895, 0.06), (0.483, 0.12), (0.471, 0.168), (0.449, 0.207), (0.414, 0.234), (0.365, 0.247), (0.28, 0.2505), (0.17, 0.25), (0.09, 0.2435), (0.035, 0.231), (0, 0.21), (-0.022, 0.178), (-0.032, 0.13), (-0.035, 0.06), (-0.035, 0)],
    high=lambda a, s: middle(a) + 0.006 * (1 - np.minimum(1, np.abs(s) / 0.14) ** 2) + 0.017 * soft(0.135, 0.185, np.abs(s)) * (1 - 0.6 * soft(0.28, 0.46, a)) * soft(-0.05, 0.1, a),
    foot=lambda a, s: 0.437 - 0.05 * nose(a), roll=lambda a, s: 0.045 + 0.03 * nose(a),
    seams=[table((-0.08, 0.137), (0.1, 0.139), (0.3, 0.147), (0.45, 0.155), (0.6, 0.158))], rows=[(0.088, None, 0), (0.185, None, 0), (0.283, None, 0)])
lying = lambda p: np.stack([p[:, 0], -p[:, 1], p[:, 2]], 1)
below = fill(cushion, lying)
rows, cols = cushion.keep(2.5, 4.4)
n = seat(cushion, below, [WEAVE, WEAVE, WEAVE, TWEED], False, 0.0029, rows, cols)
line, out = rim(below, n, rows, cols, closed=True)
piping("cord", line, out, 0.0033, CORD, lift=0.0015, closed=True)
# Below it a skirt of vinyl
line, away = np.concatenate([line, line[:1]]), unit(np.concatenate([out, out[:1]]) * [1, 1, 0])
skirt = np.stack([line + away * a + [0, 0, b] for a, b in ((0.0005, 0.001), (0.0015, -0.012), (-0.003, -0.05), (-0.012, -0.085), (-0.03, -0.098))], 1)
sheet("skirt", skirt, looks(skirt, True), VINYL, True)

# ---------- the back ----------

AT, UP, OUT = np.array([0.008, 0.432]), np.array([-0.3697, 0.9291]), np.array([0.9291, 0.3697])


def leaning(at, up, out):
    def world(p):
        q = at + p[:, :1] * up + p[:, 2:] * out
        return np.stack([q[:, 0], -p[:, 1], q[:, 1]], 1)
    return world


SHAPE = [(0.543, 0), (0.541, 0.055), (0.535, 0.105), (0.521, 0.148), (0.496, 0.182), (0.457, 0.206), (0.402, 0.223), (0.33, 0.2365), (0.25, 0.2435), (0.165, 0.243), (0.085, 0.235), (0.02, 0.222), (-0.045, 0.205)]
belly = table((-0.06, 0.05), (0, 0.056), (0.07, 0.064), (0.145, 0.067), (0.225, 0.06), (0.315, 0.05), (0.405, 0.041), (0.46, 0.032), (0.5, 0.018), (0.56, -0.01))
# Where cloth and vinyl meet: at its sides far in front, at its top on the rear edge
rim_at = table((-0.12, 0.036), (0.2, 0.036), (0.273, 0.033), (0.333, 0.027), (0.411, 0.016), (0.465, -0.002), (0.505, -0.022), (0.532, -0.058), (0.56, -0.074))
upright = Pad(
    SHAPE, high=lambda a, s: belly(a) + 0.005 * (1 - np.minimum(1, np.abs(s) / 0.13) ** 2) + 0.022 * soft(0.12, 0.18, np.abs(s)) * (1 - 0.6 * soft(0.42, 0.54, a)),
    foot=lambda a, s: rim_at(a), roll=lambda a, s: 0.044 + 0.012 * soft(0.44, 0.53, a),
    seams=[table((-0.06, 0.143), (0.09, 0.141), (0.27, 0.136), (0.405, 0.127), (0.495, 0.119), (0.63, 0.112))], rows=[(0.085, None, 0), (0.175, None, 0), (0.268, None, 0), (0.4, None, 0)], start=-0.04)
behind = fill(upright, leaning(AT, UP, OUT), flip=True)
rows, cols = upright.keep(2.6, 4.4)
n = seat(upright, behind, [WEAVE, WEAVE, WEAVE, TWEED, TWEED], True, 0.0029, rows, cols)
line, out = rim(behind, n, rows, cols)
piping("cord", line, out, 0.0042, CORD, lift=0.002)
# Its shell: one piece of vinyl around its back and its sides, round at its lower end too
deep = table((-0.1, 0.066), (0, 0.074), (0.1, 0.077), (0.25, 0.073), (0.4, 0.076), (0.56, 0.08))
shell = Pad(
    [*SHAPE[:-1], (-0.035, 0.203), (-0.07, 0.17), (-0.083, 0.12), (-0.086, 0.06), (-0.086, 0)], high=lambda a, s: -deep(a) + 0.012 * (np.abs(s) / 0.25) ** 2,
    foot=lambda a, s: rim_at(a), roll=lambda a, s: 0.05 - 0.026 * soft(0.44, 0.53, a), cell=0.011)
hull = fill(shell, leaning(AT, UP, OUT), pressure=3, extra=0.003)
rows, cols = shell.keep(3, 3)
sheet("shell", hull[np.ix_(rows, cols)], looks(hull)[np.ix_(rows, cols)], VINYL)

# ---------- the head rest ----------

# Measured through the windows in six photos from outside: 22 cm wide, flat above, and so low that it nearly lies on the back
straight = leaning(np.array([-0.2148, 1.02]), np.array([-0.1444, 0.9895]), np.array([0.9895, 0.1444]))
FORM = [(0.082, 0), (0.0815, 0.052), (0.079, 0.081), (0.0715, 0.0965), (0.056, 0.1035), (0.022, 0.1065), (-0.022, 0.1085), (-0.05, 0.108), (-0.068, 0.1015), (-0.078, 0.085), (-0.081, 0.055), (-0.081, 0)]
meet = table((-0.1, -0.046), (-0.079, -0.041), (-0.071, -0.01), (-0.052, 0.011), (-0.02, 0.022), (0.011, 0.024), (0.042, 0.017), (0.063, 0), (0.077, -0.028), (0.095, -0.043))  # its cloth and its vinyl, in the same way
pillow = Pad(FORM, high=lambda a, s: 0.0565 - 0.9 * np.maximum(0, np.abs(a) - 0.02) ** 2 - 0.35 * s * s, foot=lambda a, s: meet(a), roll=lambda a, s: 0.03 + 0 * a)
head = fill(pillow, straight, flip=True, extra=0.004)
rows, cols = pillow.keep(2.8, 2.8)
n = looks(head, True)
sheet("pillow", head[np.ix_(rows, cols)], n[np.ix_(rows, cols)], TWEED, True, pillow.flat[np.ix_(rows, cols)])
piping("cord", *rim(head, n, rows, cols, closed=True), 0.0038, CORD, lift=0.0015, closed=True, calm=3)
rear = Pad(FORM, high=lambda a, s: -0.0505 + 0.3 * s * s, foot=lambda a, s: meet(a), roll=lambda a, s: 0.028 - 0.015 * soft(0.046, 0.078, np.abs(a)), cell=0.009)
cloth = fill(rear, straight, extra=0.004)
rows, cols = rear.keep(2.5, 2.5)
sheet("rear", cloth[np.ix_(rows, cols)], looks(cloth)[np.ix_(rows, cols)], VINYL)

# ---------- for weak devices ----------

details(*bpy.data.objects)
for p, stuff, flip in ((below, WEAVE, False), (behind, WEAVE, True), (hull, VINYL, False), (head, TWEED, True)):
    simple(p, stuff, flip)
