# A front seat of the first Proton Saga, after photos of a restored one from 1990 (paultan.org, 28 June 2023, only looked at): light cloth on
# its round sides, a dark herringbone in front, above and on the head rest, thin piping in the seams, and vinyl behind and below.
# Its places are those of the car: x from the front axle's half way ahead, z above the ground. Its middle is at y = 0.

import bpy
import numpy as np
from kit import details, paint
from kit_cloth import Pad, fill, looks, panels, piping, rim, sheet, simple, soft, table, unit

# Surfaces of src/life/cabinpaint.js
WEAVE, TWEED, VINYL, CORD = paint("46", 0x979086, "weave"), paint("52", 0x6A6259, "tweed"), paint("53", 0x3D3631, "vinyl"), paint("45", 0x211D1B, "cord")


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
    seams=[table((-0.08, 0.137), (0.1, 0.139), (0.3, 0.147), (0.45, 0.155), (0.6, 0.158))], rows=[(0.055, None, 0), (0.185, None, 0), (0.315, None, 0)])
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

AT, UP, OUT = np.array([0.008, 0.432]), np.array([-0.3225, 0.9466]), np.array([0.9466, 0.3225])


def leaning(at, up, out):
    def world(p):
        q = at + p[:, :1] * up + p[:, 2:] * out
        return np.stack([q[:, 0], -p[:, 1], q[:, 1]], 1)
    return world


SHAPE = [(0.602, 0), (0.6, 0.055), (0.594, 0.105), (0.58, 0.148), (0.554, 0.182), (0.513, 0.206), (0.455, 0.223), (0.375, 0.2365), (0.28, 0.2435), (0.18, 0.243), (0.09, 0.235), (0.02, 0.222), (-0.045, 0.205)]
belly = table((-0.06, 0.05), (0, 0.056), (0.08, 0.064), (0.16, 0.067), (0.25, 0.06), (0.35, 0.048), (0.45, 0.038), (0.55, 0.03), (0.66, 0.027))
upright = Pad(
    SHAPE, high=lambda a, s: belly(a) + 0.005 * (1 - np.minimum(1, np.abs(s) / 0.13) ** 2) + 0.022 * soft(0.12, 0.18, np.abs(s)) * (1 - 0.85 * soft(0.32, 0.54, a)),
    foot=lambda a, s: -0.032 + 0 * a, roll=lambda a, s: 0.052 + 0 * a,
    seams=[table((-0.06, 0.143), (0.1, 0.141), (0.3, 0.136), (0.45, 0.127), (0.55, 0.119), (0.7, 0.112))], rows=[(0.1, None, 0), (0.2, None, 0), (0.3, None, 0), (0.44, None, 0)], start=-0.04)
behind = fill(upright, leaning(AT, UP, OUT), flip=True)
rows, cols = upright.keep(2.6, 4.4)
n = seat(upright, behind, [WEAVE, WEAVE, WEAVE, TWEED, TWEED], True, 0.0029, rows, cols)
line, out = rim(behind, n, rows, cols)
piping("cord", line, out, 0.0036, CORD, lift=0.002)
# Its shell: one piece of vinyl, round at its lower end too
deep = table((-0.1, 0.05), (0, 0.06), (0.1, 0.066), (0.22, 0.067), (0.35, 0.061), (0.48, 0.051), (0.62, 0.042))
shell = Pad(
    [*SHAPE[:-1], (-0.035, 0.203), (-0.07, 0.17), (-0.083, 0.12), (-0.086, 0.06), (-0.086, 0)], high=lambda a, s: -deep(a) + 0.012 * (np.abs(s) / 0.25) ** 2,
    foot=lambda a, s: -0.032 + 0 * a, roll=lambda a, s: 0.034 + 0 * a, cell=0.011)
hull = fill(shell, leaning(AT, UP, OUT), pressure=3, extra=0.003)
rows, cols = shell.keep(3, 3)
sheet("shell", hull[np.ix_(rows, cols)], looks(hull)[np.ix_(rows, cols)], VINYL)

# ---------- the head rest ----------

straight = leaning(np.array([-0.2214, 1.127]), np.array([-0.2201, 0.9755]), np.array([0.9755, 0.2201]))
FORM = [(0.107, 0), (0.1055, 0.048), (0.096, 0.088), (0.069, 0.117), (0.025, 0.131), (-0.022, 0.1345), (-0.064, 0.129), (-0.089, 0.108), (-0.0985, 0.072), (-0.1, 0.03), (-0.1, 0)]
pillow = Pad(FORM, high=lambda a, s: 0.055 - 0.16 * a * a - 0.35 * s * s, foot=lambda a, s: -0.036 + 0 * a, roll=lambda a, s: 0.043 + 0 * a)
head = fill(pillow, straight, flip=True, extra=0.004)
rows, cols = pillow.keep(2.8, 2.8)
n = looks(head, True)
sheet("pillow", head[np.ix_(rows, cols)], n[np.ix_(rows, cols)], TWEED, True, pillow.flat[np.ix_(rows, cols)])
piping("cord", *rim(head, n, rows, cols, closed=True), 0.0032, CORD, lift=0.001, closed=True)
rear = Pad(FORM, high=lambda a, s: -0.053 + 0 * a, foot=lambda a, s: -0.036 + 0 * a, roll=lambda a, s: 0.024 + 0 * a, cell=0.01)
cloth = fill(rear, straight, extra=0.004)
rows, cols = rear.keep(2.5, 2.5)
sheet("rear", cloth[np.ix_(rows, cols)], looks(cloth)[np.ix_(rows, cols)], VINYL)

# ---------- for weak devices ----------

details(*bpy.data.objects)
for p, stuff, flip in ((below, WEAVE, False), (behind, WEAVE, True), (hull, VINYL, False), (head, TWEED, True)):
    simple(p, stuff, flip)
