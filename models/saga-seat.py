# A front seat of the first Proton Saga, after photos of a restored one from 1990 (paultan.org, 28 June 2023, only looked at): light cloth on
# its round sides, a dark herringbone in front, above and on the head rest, thin piping in the seams, and vinyl behind and below.
# How it leans, how thick it is and where the vinyl ends was measured in one of them, from the windows of the car.
# Its places are those of the car: x forward from the middle between the axles, z above the ground. Its middle is at y = 0. The game pushes it back a little.

import bpy
import numpy as np
from kit import details, paint, shape
from kit_cloth import Pad, curve, cut, fill, looks, panels, piping, rim, sheet, simple, soft, table, unit

# Surfaces of src/life/cabinpaint.js
WEAVE, TWEED, VINYL, CORD, THREAD = paint("46", 0x7D7E7E, "weave"), paint("52", 0x5F5F5E, "tweed"), paint("53", 0x333436, "vinyl"), paint("45", 0x1F1D1C, "cord"), paint("47", 0x6B645D, "thread")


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


SHAPE = [(0.543, 0), (0.541, 0.055), (0.535, 0.105), (0.521, 0.148), (0.496, 0.182), (0.457, 0.206), (0.402, 0.223), (0.33, 0.2365), (0.25, 0.2435), (0.165, 0.243), (0.085, 0.2405), (0.03, 0.2365), (-0.045, 0.218)]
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
    [*SHAPE[:-1], (-0.03, 0.224), (-0.062, 0.196), (-0.08, 0.15), (-0.086, 0.08), (-0.086, 0)], high=lambda a, s: -deep(a) + 0.012 * (np.abs(s) / 0.25) ** 2,
    foot=lambda a, s: rim_at(a), roll=lambda a, s: 0.05 - 0.026 * soft(0.44, 0.53, a), cell=0.011)
hull = fill(shell, leaning(AT, UP, OUT), pressure=3, extra=0.003)
rows, cols = shell.keep(3, 3)
# It is sewn together from two pieces, on both seats in the same way: the seam with its light stitches runs down a little to the right of the middle.
# From its left edge to that seam goes a pocket for maps, whose edge hangs down a little. Both were measured on a photo through the open rear door.
n, last, side = looks(hull), len(hull) - 1, hull.shape[1] - 1
high_up, beside, ahead = (hull - [AT[0], 0, AT[1]]) @ [UP[0], 0, UP[1]], -hull[..., 1], (hull - [AT[0], 0, AT[1]]) @ [OUT[0], 0, OUT[1]]
seam = table((-0.12, 0.073), (0.08, 0.072), (0.28, 0.066), (0.41, 0.056), (0.46, 0.051), (0.51, 0.05), (0.56, 0.056))
near = np.arange(shell.middle - 6, shell.middle + 15)
sewn = np.array([np.interp(0, beside[i, near] - seam(high_up[i, near]), near) for i in range(last + 1)])
seam_at = lambda i: np.interp(i, np.arange(last + 1), sewn)
hangs, level = table((-0.26, 0.13), (-0.2, 0.126), (-0.14, 0.138), (-0.07, 0.152), (0, 0.168), (0.1, 0.197)), int(np.argmin(np.abs(high_up[:, shell.middle] - 0.15)))
edge_at = np.array([np.interp(hangs(beside[level, j]) + 0.06 * soft(-0.05, 0.036, ahead[level, j]), high_up[4:-6, j], np.arange(4, last - 5)) for j in range(shell.middle + 12)])
mid = float(seam_at(level))
top = lambda v: np.interp(v * mid, np.arange(len(edge_at)), edge_at)  # the row of the hull at which the pocket ends
dip = lambda far: -0.0016 * np.exp(-(far * 0.011 / 0.0045) ** 2)  # at the seam both pieces go down a little. far: how many cells it is away
left = [c / mid for c in cols if c < mid - 1.2] + [1 - 0.6 / mid, 1]
right = [0, 0.6 / (side - mid)] + [(c - mid) / (side - mid) for c in cols if c > mid + 1.2]
beyond, _ = cut("shell right", hull, n, lambda u, v: (u * last, seam_at(u * last) + v * (side - seam_at(u * last))), lambda u, v: dip(v * (side - mid)), [r / last for r in rows], right, VINYL)
low = level - 1.6
above = lambda u, v: top(v) - 1.6 + u * (last - top(v) + 1.6)
cut("shell left", hull, n, lambda u, v: (above(u, v), v * seam_at(above(u, v))), lambda u, v: dip((1 - v) * mid), [0] + [(r - low) / (last - low) for r in rows if r > low + 1.5], left, VINYL)
stands = lambda u, v: 0.0006 + np.sqrt(np.sin(np.pi * np.clip(v, 0, 1))) * (0.0006 + 0.0062 * soft(0.2, 1, u) - 0.0012 * np.exp(-((u - 0.855) / 0.016) ** 2)) + dip((1 - v) * mid)
pocket, look = cut("pocket", hull, n, lambda u, v: (u * top(v), v * seam_at(u * top(v))), stands, [0, 0.07, 0.25, 0.45, 0.65, 0.82, 0.855, 0.89, 0.96, 1], left, VINYL)
# Its edge is folded over, and behind it one looks into the dark
up = unit(pocket[-1] - pocket[-2])
turns = np.radians([0, 50, 100, 150])[:, None, None]
fold = np.concatenate([pocket[-1] + 0.0017 * (up * np.sin(turns) + look[-1] * (np.cos(turns) - 1)), (pocket[-1] - 0.0034 * look[-1] - 0.012 * up)[None]])
sheet("fold", fold, np.concatenate([up * np.sin(turns) + look[-1] * np.cos(turns), -look[-1:]]), VINYL)
# The stitches lie just beside the seam
line = beyond[2:-1, 0] * 0.45 + beyond[2:-1, 1] * 0.55
far = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))])
spot = lambda t: np.stack([np.interp(t, far, line[:, k]) for k in range(3)], -1)
begin = np.arange(0.004, far[-1] - 0.007, 0.0076)
one, two = spot(begin), spot(begin + 0.0054)
out = np.stack([np.interp(begin, far, q) for q in unit(np.cross(beyond[2:-1, 2] - beyond[2:-1, 0], np.gradient(line, axis=0))).T], -1)
wide = 0.0006 * unit(np.cross(two - one, out))
points = np.stack([one - wide, two - wide, two + wide, one + wide], 1) + (0.0007 * out)[:, None]
shape("stitches", points.reshape(-1, 3), [tuple(range(4 * k, 4 * k + 4)) for k in range(len(points))], THREAD)

# ---------- the head rest ----------

# Its form was measured on two photos through the open door, its width on four. Its back and its flat sides are one piece of vinyl. A band of cloth goes over its top, down its front and under it.
WIDE, ROUND, BULGE = 0.1055, 0.04, 0.012  # half its width up to the piping, how round the corners behind are, and how far cloth and vinyl bulge
straight = leaning(np.array([-0.2274, 1.0414]), np.array([-0.2588, 0.9659]), np.array([0.9659, 0.2588]))
# One of its sides, (ahead, up) from its middle: the piping from above over the front to below, and its rear edge from below, which goes over into the back
SIDE = [(0.012, 0.0845), (0.024, 0.0822), (0.036, 0.0768), (0.047, 0.067), (0.0543, 0.054), (0.0562, 0.038), (0.0515, 0.012), (0.0425, -0.02), (0.031, -0.053), (0.0225, -0.071), (0.0125, -0.0805), (0.001, -0.0838), (-0.016, -0.084), (-0.036, -0.0825)]
REAR = [(-0.058, -0.0825), (-0.056, -0.062), (-0.05, -0.029), (-0.044, -0.002), (-0.036, 0.024), (-0.025, 0.05), (-0.01, 0.0845)]


def along(points, *corners):
    """A line as a function of how far one has gone on it, 0 to 1. With corners: its pieces between them, each as such a function."""
    c = curve(points, 0.001)
    d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))])
    cut = [0, *[d[np.argmin(np.linalg.norm(c - q, axis=1))] for q in corners], d[-1]]
    piece = lambda a, b: lambda t: np.stack([np.interp(a + (b - a) * np.asarray(t, float), d, c[:, k]) for k in (0, 1)], -1)
    return [piece(a, b) for a, b in zip(cut, cut[1:])], d[-1]


(over, front, under), _ = along(SIDE, (0.0435, 0.071), (0.0195, -0.0745))
(whole,), far = along(SIDE)
(behind_it,), _ = along(REAR)
turn = np.radians([90, 67.5, 45, 22.5, 0])
across = np.concatenate([(WIDE - ROUND + ROUND * np.sin(turn)), (WIDE - ROUND) * np.array([0.55, 0])])  # from the piping to the middle
step = 0.034 * np.concatenate([1 - np.cos(turn), [0, 0]])
mirror = lambda q, sign: np.concatenate([q, (q * sign)[:, -2::-1]], 1)  # the other half of a sheet that ends in the middle

# The vinyl: rows from below, columns from the piping on its right side backwards, and across its back
rows = np.array([0, 0.05, 0.16, 0.33, 0.5, 0.67, 0.84, 0.95, 1])[:, None]
c, edge_, back = np.array([0, 0.34, 0.68]), front(1 - rows), behind_it(rows)
end = back + [0.022, 0]
low, high_ = under(c)[None], over(1 - c)[None]
corner = lambda p, q: p[None, None] * (1 - c)[None, :, None] + q[None, None] * c[None, :, None]
flank = edge_ * (1 - c)[None, :, None] + end * c[None, :, None] + low * (1 - rows)[..., None] + high_ * rows[..., None] - corner(under(0), under(1)) * (1 - rows)[..., None] - corner(over(1), over(0)) * rows[..., None]
out_ = WIDE + 0.01 * (c * (1 - c))[None] * np.sin(np.pi * rows)
belly_ = 1 - np.minimum(1, across / (WIDE - ROUND)) ** 2
tail = np.stack([back[..., 0] - BULGE + step[None] - 0.004 * belly_[None] * np.sin(np.pi * rows), back[..., 1] + (0.007 * rows ** 4 - 0.004 * (1 - rows) ** 4) * (1 - (across / WIDE) ** 2)[None]], -1)
half = np.concatenate([np.concatenate([flank, out_[..., None]], 2), np.concatenate([tail, np.broadcast_to(across[None, :, None], (*tail.shape[:2], 1))], 2)], 1)
hood = mirror(half, [1, 1, -1])[..., [1, 2, 0]]
hood = straight(hood.reshape(-1, 3)).reshape(hood.shape)
sheet("rear", hood, looks(hood, True), VINYL, True)
# The cloth: rows from above behind over the front to below behind, columns like those of the back, so that both have the same edge there
u = np.concatenate([[0, 0.035, 0.08], np.linspace(0.14, 0.86, 12), [0.92, 0.965, 1]])
line, ahead_ = whole(u), unit(whole(np.minimum(1, u + 0.01)) - whole(np.maximum(0, u - 0.01)))
away = np.stack([-ahead_[:, 1], ahead_[:, 0]], 1)
band = line[:, None] + away[:, None] * (BULGE * (0.4 + 0.6 * np.sqrt(np.sin(np.pi * np.clip(u, 0, 1)))))[:, None, None] * (1 - (across / WIDE) ** 4)[None, :, None]
for k, w in ((-1, 1 - soft(0, 0.2, u)), (0, soft(0.8, 1, u))):
    band = band + w[:, None, None] * (tail[k] - band[0 if k else -1])[None]
half = np.concatenate([band, np.broadcast_to(across[None, :, None], (*band.shape[:2], 1))], 2)
head = mirror(half, [1, 1, -1])[..., [1, 2, 0]]
head = straight(head.reshape(-1, 3)).reshape(head.shape)
laid = np.stack([np.broadcast_to(-far * u[:, None], head.shape[:2]), np.broadcast_to(np.concatenate([across, -across[-2::-1]])[None], head.shape[:2])], 2)
n = looks(head, True)
sheet("pillow", head, n, TWEED, True, laid)
piping("cord", *rim(head, unit(n + 0.9 * unit(head - head.mean((0, 1)))), range(len(head)), range(head.shape[1]), closed=True), 0.0029, CORD, lift=0.0012, closed=True, calm=2)

# ---------- for weak devices ----------

details(*bpy.data.objects)
for p, stuff, flip in ((below, WEAVE, False), (behind, WEAVE, True), (hull, VINYL, False), (head, TWEED, True)):
    simple(p, stuff, flip)
