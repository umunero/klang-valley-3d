# A front seat of the first Proton Saga, after photos of a restored one from 1990 (paultan.org, 28 June 2023, only looked at): light cloth on
# its round sides, a dark herringbone in front, above and on the head rest, thin piping in the seams, and vinyl behind and below.
# Its form was measured on two of them, through the open front door: the brown lines of the dark cloth can be followed on both, so one knows where each of them lies.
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


def stitches(name, line, out, every, long, begin=0.004):
    """Light stitches along a line, so far from one to the next, and so long. out: where the surface looks there."""
    far = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))])
    spot = lambda t, q: np.stack([np.interp(t, far, q[:, k]) for k in range(3)], -1)
    at = np.arange(begin, far[-1] - long - 0.002, every)
    one, two, up = spot(at, line), spot(at + long, line), unit(spot(at, out))
    wide = 0.0006 * unit(np.cross(up, two - one))
    points = np.stack([one - wide, two - wide, two + wide, one + wide], 1) + (0.0007 * up)[:, None]
    shape(name, points.reshape(-1, 3), [tuple(range(4 * k, 4 * k + 4)) for k in range(len(points))], THREAD)


# ---------- the cushion ----------

# It rises to the front, by 15 degrees, and its round sides stand high above its middle, except in front
middle = table((-0.12, 0.38), (0, 0.4115), (0.075, 0.434), (0.15, 0.4565), (0.2, 0.4705), (0.277, 0.4895), (0.32, 0.504), (0.362, 0.5125), (0.39, 0.515), (0.42, 0.513), (0.447, 0.507), (0.475, 0.497))
above = table((-0.12, 0.028), (0, 0.034), (0.05, 0.039), (0.1, 0.0435), (0.15, 0.046), (0.2, 0.045), (0.24, 0.042), (0.28, 0.036), (0.324, 0.025), (0.372, 0.013), (0.41, 0.003), (0.44, -0.004), (0.48, -0.006))
below_it = table((-0.12, 0.44), (0, 0.4525), (0.06, 0.4585), (0.12, 0.465), (0.15, 0.469), (0.22, 0.4785), (0.283, 0.487), (0.33, 0.4915), (0.38, 0.4915), (0.403, 0.4895), (0.42, 0.4845), (0.432, 0.479), (0.4385, 0.471), (0.447, 0.468), (0.48, 0.466))  # the piping
nose = lambda a: soft(0.36, 0.43, a)
cushion = Pad(
    [(0.461, 0), (0.4595, 0.07), (0.4545, 0.14), (0.4485, 0.184), (0.438, 0.211), (0.4225, 0.23), (0.4, 0.2425), (0.36, 0.249), (0.29, 0.2505), (0.17, 0.25), (0.08, 0.2435), (0.02, 0.231), (-0.02, 0.21), (-0.045, 0.178), (-0.056, 0.13), (-0.06, 0.06), (-0.06, 0)],
    high=lambda a, s: middle(a) + 0.002 * (1 - np.minimum(1, np.abs(s) / 0.14) ** 2) + above(a) * soft(0.137, 0.197, np.abs(s)),
    foot=lambda a, s: below_it(a), roll=lambda a, s: 0.046 - 0.014 * nose(a),
    seams=[table((-0.12, 0.139), (0.1, 0.141), (0.3, 0.147), (0.45, 0.152), (0.6, 0.154))], rows=[(0.075, None, 0), (0.176, None, 0, 0.35), (0.277, None, 0, 0.3)])
lying = lambda p: np.stack([p[:, 0], -p[:, 1], p[:, 2]], 1)
below = fill(cushion, lying)
rows, cols = cushion.keep(2.5, 4.4)
n = seat(cushion, below, [WEAVE, WEAVE, WEAVE, TWEED], False, 0.0029, rows, cols)
line, out = rim(below, n, rows, cols, closed=True)
piping("cord", line, out, 0.0033, CORD, lift=0.0015, closed=True)
# Below it a skirt of vinyl that goes in further down, with light stitches along its upper edge
line, away = np.concatenate([line, line[:1]]), unit(np.concatenate([out, out[:1]]) * [1, 1, 0])
down = lambda low, inwards: np.concatenate([(line + away * inwards)[:, :2], np.minimum(line[:, 2] - 0.02, low)[:, None]], 1)
skirt = np.stack([line + away * 0.0005 + [0, 0, 0.001], line + away * 0.0015 - [0, 0, 0.012], down(0.44, -0.006), down(0.427, -0.0155), down(0.414, -0.0265), down(0.4025, -0.041), down(0.396, -0.06)], 1)
sheet("skirt", skirt, looks(skirt, True), VINYL, True)
stitches("skirt stitches", line * 0.62 + skirt[:, 1] * 0.38 + away * 0.0006, away, 0.0048, 0.0031)

# ---------- the back ----------

# It leans back by 15 degrees, as on the photos
AT, UP, OUT = np.array([0.0117, 0.4319]), np.array([-0.2588, 0.9659]), np.array([0.9659, 0.2588])


def leaning(at, up, out):
    def world(p):
        q = at + p[:, :1] * up + p[:, 2:] * out
        return np.stack([q[:, 0], -p[:, 1], q[:, 1]], 1)
    return world


def back(p):
    """The places of its cloth and of its shell in the car. Its upper end goes over to the rear in a bow, and there a little down again."""
    q = p.copy()
    q[:, 0] -= 10 * soft(0.42, 0.5, p[:, 0]) * np.maximum(0, -0.03 - p[:, 2]) ** 2
    return leaning(AT, UP, OUT)(q)


SHAPE = [(0.5625, 0), (0.5615, 0.07), (0.558, 0.13), (0.551, 0.168), (0.538, 0.196), (0.517, 0.2155), (0.484, 0.2275), (0.44, 0.235), (0.36, 0.242), (0.31, 0.248), (0.26, 0.2535), (0.21, 0.2555), (0.16, 0.254), (0.1, 0.2485), (0.042, 0.241), (-0.045, 0.226)]
# How far in front it is along its middle, in its two long seams, along the round sides and in the piping between cloth and vinyl, each from below to above:
# it bulges at the small of the back and again at the shoulders, with a waist between them where the dark cloth begins
belly = table((-0.08, -0.095), (-0.03, -0.06), (0, -0.035), (0.03, -0.012), (0.052, 0.004), (0.082, 0.018), (0.123, 0.0285), (0.163, 0.033), (0.2, 0.029), (0.24, 0.0195), (0.281, 0.0095), (0.308, 0.0105), (0.347, 0.0175), (0.387, 0.0235), (0.421, 0.0245), (0.451, 0.021), (0.479, 0.014), (0.506, 0.003), (0.53, -0.012), (0.56, -0.035))
valley = table((-0.08, -0.092), (-0.03, -0.059), (0, -0.037), (0.03, -0.014), (0.05, -0.001), (0.08, 0.009), (0.12, 0.0165), (0.16, 0.018), (0.2, 0.0142), (0.24, 0.007), (0.285, -0.0035), (0.32, -0.001), (0.35, 0.0037), (0.39, 0.0078), (0.42, 0.0092), (0.45, 0.0074), (0.48, 0.003), (0.506, -0.004), (0.53, -0.018), (0.56, -0.04))
sides = table((-0.08, -0.05), (0, -0.002), (0.047, 0.025), (0.08, 0.042), (0.111, 0.0525), (0.154, 0.056), (0.198, 0.0495), (0.249, 0.04), (0.292, 0.029), (0.347, 0.0255), (0.397, 0.021), (0.436, 0.011), (0.473, 0.002), (0.508, -0.01), (0.535, -0.028), (0.56, -0.05))
rim_at = table((-0.12, -0.03), (-0.04, -0.012), (0, 0.002), (0.042, 0.0155), (0.07, 0.0235), (0.11, 0.0312), (0.165, 0.0357), (0.215, 0.0355), (0.265, 0.031), (0.312, 0.0215), (0.358, 0.01), (0.408, 0.0012), (0.453, -0.0105), (0.477, -0.0225), (0.49, -0.0335), (0.505, -0.046), (0.525, -0.063), (0.54, -0.074), (0.56, -0.083))
SEAM = table((-0.08, 0.142), (0.05, 0.144), (0.1, 0.1465), (0.18, 0.1485), (0.24, 0.152), (0.29, 0.1555), (0.33, 0.16), (0.4, 0.1635), (0.46, 0.1655), (0.5, 0.166), (0.545, 0.163), (0.63, 0.155))


def before(a, s):
    """How far in front the cloth of the back is."""
    s, q = np.abs(s), SEAM(a)
    return np.where(s < q, belly(a) + (valley(a) - belly(a)) * np.minimum(1, s / q) ** 2.4, valley(a) + (sides(a) - valley(a)) * soft(0, 0.05, s - q))


upright = Pad(SHAPE, high=before, foot=lambda a, s: rim_at(a), roll=lambda a, s: 0.036 + 0.014 * soft(0.44, 0.53, a), seams=[SEAM], rows=[(0.066, None, 0, 0.7), (0.19, None, 0), (0.285, None, 0, 0.4)], valley=0.005, start=-0.04)
behind = fill(upright, back, flip=True)
rows, cols = upright.keep(2.6, 4.4)
n = seat(upright, behind, [WEAVE, WEAVE, WEAVE, TWEED], True, 0.0029, rows, cols)
line, out = rim(behind, n, rows, cols)
piping("cord", line, out, 0.0042, CORD, lift=0.002)
# Its shell of vinyl goes around its back and its sides. It is thicker below, and ends in a hem that is tucked under
deep = table((-0.1, 0.1), (0, 0.107), (0.05, 0.107), (0.1, 0.102), (0.16, 0.093), (0.22, 0.085), (0.3, 0.079), (0.4, 0.078), (0.48, 0.084), (0.56, 0.095))
shell = Pad(
    [*SHAPE[:-1], (0.028, 0.236), (0.017, 0.224), (0.012, 0.2), (0.011, 0.14), (0.011, 0.07), (0.011, 0)], high=lambda a, s: -deep(a) + 0.012 * (np.abs(s) / 0.25) ** 2,
    foot=lambda a, s: rim_at(a), roll=lambda a, s: 0.05 - 0.026 * soft(0.44, 0.53, a) - 0.03 * soft(0.05, 0.02, a), rows=[(0.036, None, None, -0.4)], cell=0.011)
hull = fill(shell, back, pressure=3, extra=0.003)
rows, cols = shell.keep(3, 3)
# It is sewn together from two pieces, on both seats in the same way: the seam with its light stitches runs down on the right, where the long seam of the cloth is too.
# From its left edge to that seam goes a pocket for maps. Both were measured on a photo through the open rear door, on both seats.
n, last, side = looks(hull), len(hull) - 1, hull.shape[1] - 1
high_up, beside, ahead = (hull - [AT[0], 0, AT[1]]) @ [UP[0], 0, UP[1]], -hull[..., 1], (hull - [AT[0], 0, AT[1]]) @ [OUT[0], 0, OUT[1]]
seam = table((-0.12, 0.135), (0.02, 0.146), (0.08, 0.156), (0.15, 0.161), (0.25, 0.162), (0.35, 0.157), (0.42, 0.15), (0.48, 0.144), (0.52, 0.134), (0.56, 0.12))
near = np.arange(shell.middle, shell.middle + 20)
sewn = np.array([np.interp(0, beside[i, near] - seam(high_up[i, near]), near) for i in range(last + 1)])
seam_at = lambda i: np.interp(i, np.arange(last + 1), sewn)
hangs, level = table((-0.26, 0.262), (-0.2, 0.251), (-0.1, 0.247), (0, 0.251), (0.1, 0.259), (0.18, 0.264)), int(np.argmin(np.abs(high_up[:, shell.middle] - 0.25)))
edge_at = np.array([np.interp(hangs(beside[level, j]) + 0.05 * soft(-0.05, 0.036, ahead[level, j]), high_up[4:-6, j], np.arange(4, last - 5)) for j in range(shell.middle + 20)])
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
stitches("stitches", line, np.cross(beyond[2:-1, 2] - beyond[2:-1, 0], np.gradient(line, axis=0)), 0.0076, 0.0054)
hem = hull[shell.row_at[0], 2:-2]
stitches("hem stitches", hem, n[shell.row_at[0], 2:-2], 0.0076, 0.0054)

# ---------- the head rest ----------

# Its form was measured on two photos through the open door: they show its piping, its rear edge and its outline. Its back and its sides are one piece of vinyl. A band of cloth goes over its top, down its front and under it.
WIDE, ROUND, BULGE = 0.117, 0.077, 0.018  # half its width up to the piping, how round the corners behind are, and how far cloth and vinyl bulge
straight = leaning(np.array([-0.1522, 1.0663]), np.array([-0.1664, 0.986]), np.array([0.986, 0.1664]))
# One of its sides, (ahead, up) from its middle: the piping from above over the front to below, and its rear edge from below, which goes over into the back
SIDE = [(0.0118, 0.0728), (0.0217, 0.0725), (0.0335, 0.0696), (0.0448, 0.0635), (0.0541, 0.0555), (0.0602, 0.0471), (0.0632, 0.0379), (0.0633, 0.0299), (0.062, 0.0204), (0.0581, 0.005), (0.0532, -0.0125), (0.0472, -0.0301), (0.0408, -0.0491), (0.0345, -0.066), (0.0266, -0.0793), (0.017, -0.0881), (0.0059, -0.0923), (-0.0098, -0.093), (-0.0246, -0.0918), (-0.0364, -0.0893), (-0.0438, -0.0856)]
REAR = [(-0.0658, -0.0856), (-0.0605, -0.0666), (-0.0515, -0.0349), (-0.0435, -0.0096), (-0.035, 0.0142), (-0.0245, 0.0396), (-0.0102, 0.0728)]


def along(points, *corners):
    """A line as a function of how far one has gone on it, 0 to 1. With corners: its pieces between them, each as such a function."""
    c = curve(points, 0.001)
    d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))])
    cut = [0, *[d[np.argmin(np.linalg.norm(c - q, axis=1))] for q in corners], d[-1]]
    piece = lambda a, b: lambda t: np.stack([np.interp(a + (b - a) * np.asarray(t, float), d, c[:, k]) for k in (0, 1)], -1)
    return [piece(a, b) for a, b in zip(cut, cut[1:])], d[-1]


(over, front, under), _ = along(SIDE, (0.0541, 0.0555), (0.0266, -0.0793))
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
