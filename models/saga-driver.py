# The driver of the first Proton Saga: a man of 1.66 m in a polo shirt who sits with his back at the seat, both hands on the wheel, his feet at the gas and at the clutch.
# Nobody was copied, he is made of eggs and tubes that grow into each other, see kit_flesh.py. How long his limbs are comes from the usual shares of the height of a body.
# Its places are those of the car: x forward from the middle between the axles, y above the ground, z to the right of the middle of his seat.
# Where he sits was measured in our own car: the cushion, the back, the wheel and the pedals. His eyes are where src/life/carshapes.js has them.
# His hair, brows, eyes and lips are painted by src/life/cabinpaint.js, from the places of the head: HEAD here and there have to be the same.

from math import cos, radians, sin

import bpy
import numpy as np
from kit import details, paint, weak
from kit_cloth import unit
from kit_flesh import ball, bend, cut, fewer, hits, join, limb, mix, onto, patch, skin, slope, smooth, tube, without

# Surfaces of src/life/cabinpaint.js
FLESH, SHIRT, TROUSERS, SHOES = paint("54", 0xA07A63, "flesh"), paint("55", 0x262D3E, "shirt"), paint("55", 0x2B2D33, "trousers"), paint("45", 0x1C1917, "shoes")
WEBBING = paint("44", 0x5D4E47, "belt")

HEAD = (-0.046, 1.108, 0.0)  # between his ears, at the height of his eyes
NOD, TURN = radians(-3), radians(-4)  # he looks a little down at the road, and a little to its middle


def turned(p):
    """Places of the car as places of the head: x to the front, y up, z to his right."""
    q = p - np.array(HEAD)
    x, z = q[:, 0] * cos(TURN) + q[:, 2] * sin(TURN), -q[:, 0] * sin(TURN) + q[:, 2] * cos(TURN)
    return np.stack([x * cos(NOD) + q[:, 1] * sin(NOD), -x * sin(NOD) + q[:, 1] * cos(NOD), z], 1)


# ---------- the head ----------

# How far up his hair begins, by how far around the head from its front, in degrees. src/life/cabinpaint.js has the same list
HAIRLINE = [(0, 0.071), (14, 0.0725), (27, 0.068), (38, 0.054), (48, 0.038), (56, 0.018), (63, -0.01), (68, -0.02), (76, -0.02), (82, -0.004), (89, 0.018), (100, 0.0235), (113, 0.006), (124, -0.03), (140, -0.054), (180, -0.06)]


def hair_at(h):
    """How far above the hairline a place of the head is."""
    around = np.degrees(np.arctan2(np.abs(h[:, 2]), h[:, 0]))
    return h[:, 1] - np.interp(around, *zip(*HAIRLINE))


def bald(p):
    """The head without its ears."""
    h = turned(p)
    half = h.copy()
    half[:, 2] = np.abs(h[:, 2])
    skull = join(0.03, ball(h, (-0.004, 0.032, 0), (0.0965, 0.082, 0.0755)), ball(h, (-0.03, 0.012, 0), (0.068, 0.066, 0.068)))
    face = join(0.026, skull, ball(h, (0.032, -0.036, 0), (0.0615, 0.072, 0.0625)))
    face = join(0.018, face, limb(half, [(0.004, -0.05, 0.0485), (0.036, -0.0805, 0.0375), (0.071, -0.0965, 0.016), (0.0765, -0.098, 0)], [0.0165, 0.0165, 0.0155, 0.0155]))
    face = join(0.024, face, ball(half, (0.05, -0.052, 0.035), (0.026, 0.026, 0.0225)))  # cheeks
    face = join(0.014, face, ball(h, (0.081, -0.098, 0), (0.0145, 0.0125, 0.0185)))  # chin
    face = join(0.028, face, ball(half, (0.0615, -0.024, 0.0415), (0.0205, 0.0155, 0.0195)))  # cheek bones
    face = join(0.014, face, ball(h, (0.0745, -0.068, 0), (0.0235, 0.0275, 0.031)))  # around the mouth
    face = join(0.014, face, limb(half, [(0.0835, 0.0165, 0.006), (0.0795, 0.0195, 0.026), (0.062, 0.018, 0.0465)], [0.0098, 0.0096, 0.0075]))  # brows
    face = join(0.03, face, ball(h, (0.02, -0.088, 0), (0.042, 0.022, 0.034)))  # below the chin
    face = cut(face, ball(half, (0.1035, -0.0015, 0.0315), (0.0205, 0.0115, 0.0185)), 0.012)  # where the eyes lie
    face = join(0.0045, face, ball(half, (0.0735, -0.001, 0.0315), 0.0138))  # eyes, with their lids
    nose = limb(h, [(0.087, 0.009, 0), (0.0945, -0.012, 0), (0.1025, -0.0335, 0), (0.1035, -0.0405, 0)], [0.0074, 0.008, 0.0094, 0.0102])
    face = join(0.0095, face, nose)
    face = join(0.0085, face, ball(half, (0.094, -0.0445, 0.0118), (0.0112, 0.0078, 0.0072)))  # its wings
    lips = join(0.003, limb(half, [(0.0985, -0.0672, 0), (0.0982, -0.0668, 0.006), (0.0935, -0.0694, 0.0155), (0.0845, -0.0726, 0.0245)], [0.0046, 0.005, 0.004, 0.0014]),
                limb(half, [(0.0965, -0.0808, 0), (0.0945, -0.0798, 0.0095), (0.0845, -0.0742, 0.0235)], [0.006, 0.0056, 0.0016]))
    face = join(0.004, face, lips)
    face = cut(face, limb(half, [(0.1065, -0.0738, 0), (0.1025, -0.0737, 0.012), (0.0895, -0.0733, 0.024)], [0.0032, 0.0032, 0.0012]), 0.0026)
    # What the hair adds: more on top than at the sides, nothing where it begins
    much = smooth(-0.004, 0.036, hair_at(h)) * mix(0.004, 0.0145, smooth(0.02, 0.085, h[:, 1] + 0.12 * np.maximum(0, h[:, 0])))
    face = face - much * (1 - smooth(0.02, 0.03, face))
    return face


def ears(p):
    """They lean out a little."""
    half = turned(p)
    half[:, 2] = np.abs(half[:, 2])
    lean = np.array([[0.94, 0.12, 0.32], [-0.17, 0.98, 0.1], [-0.3, -0.15, 0.94]])
    ear = join(0.005, ball(half, (-0.013, 0.0005, 0.0785), (0.0165, 0.0205, 0.0056), lean), ball(half, (-0.008, -0.024, 0.0765), (0.0095, 0.0145, 0.005), lean))
    return cut(ear, ball(half, (-0.0085, -0.0045, 0.0855), (0.0092, 0.0138, 0.0065), lean), 0.003)


def throat(p):
    q = p.copy()
    q[:, 2] = np.abs(p[:, 2])
    neck = tube(p, [(-0.119, 0.93, 0), (-0.1, 0.985, 0), (-0.074, 1.04, 0), (-0.054, 1.09, 0)], [(0.062, 0.062, 0.066), (0.0565, 0.06, 0.0595), (0.0545, 0.06, 0.057), (0.05, 0.06, 0.056)])
    neck = join(0.016, neck, limb(q, [(-0.04, 0.934, 0.014), (-0.046, 0.985, 0.035), (-0.058, 1.03, 0.048), (-0.066, 1.075, 0.05)], [0.007, 0.008, 0.007, 0.002]))  # the muscles from the breastbone to the ears
    neck = join(0.012, neck, ball(p, (-0.0195, 1.0, 0), (0.0085, 0.012, 0.0075)))
    chest = tube(p, [(-0.044, 0.82, 0), (-0.077, 0.91, 0), (-0.102, 0.95, 0)], [(0.098, 0.05, 0.12), (0.072, 0.05, 0.13), (0.055, 0.05, 0.09)])
    return join(0.03, neck, chest)


def seen_from(h):
    """Places of the head as places of the car, the other way round than turned()."""
    x, y = h[..., 0] * cos(NOD) - h[..., 1] * sin(NOD), h[..., 0] * sin(NOD) + h[..., 1] * cos(NOD)
    return np.stack([x * cos(TURN) - h[..., 2] * sin(TURN), y, x * sin(TURN) + h[..., 2] * cos(TURN)], -1)


# The lines of the face along which its net runs, from below: how high each is in the middle, beside it, at the corner of the mouth or below the eye, at its outer corner, and further out
ACROSS = [0, 0.006, 0.0118, 0.0178, 0.0245, 0.0318, 0.039, 0.0465]  # how far the first lines up are from the middle, the others are told by degrees
AROUND = [37, 46, 57, 70, 84, 99, 116, 136, 158, 180]
LINES = [
    [-0.1075, -0.107, -0.1055, -0.1035, -0.1, -0.096, -0.092, -0.088], [-0.0985, -0.098, -0.0965, -0.0945, -0.0915, -0.088, -0.084, -0.08],
    [-0.0905, -0.0902, -0.089, -0.0868, -0.0835, -0.0825, -0.08, -0.0765], [-0.0865, -0.0862, -0.0845, -0.0815, -0.0772, -0.0775, -0.075, -0.072],
    [-0.0805, -0.0802, -0.0792, -0.0774, -0.0748, -0.0748, -0.0722, -0.069], [-0.0753, -0.0752, -0.0749, -0.0745, -0.0737, -0.0727, -0.07, -0.0665],
    [-0.0739, -0.0738, -0.0737, -0.0736, -0.0731, -0.0708, -0.0678, -0.0643], [-0.0726, -0.0725, -0.0725, -0.0726, -0.0724, -0.0688, -0.0656, -0.062],
    [-0.0655, -0.0642, -0.0653, -0.068, -0.0702, -0.0655, -0.062, -0.0585], [-0.0585, -0.0582, -0.0585, -0.0605, -0.0625, -0.0588, -0.056, -0.053],
    [-0.0535, -0.053, -0.052, -0.0525, -0.0535, -0.05, -0.0475, -0.045], [-0.048, -0.0478, -0.0478, -0.047, -0.0455, -0.043, -0.041, -0.039],
    [-0.0415, -0.0415, -0.0415, -0.0405, -0.0375, -0.0355, -0.034, -0.0325], [-0.032, -0.032, -0.0325, -0.031, -0.0275, -0.0265, -0.026, -0.0255],
    [-0.019, -0.019, -0.0195, -0.0185, -0.0165, -0.0165, -0.017, -0.0175], [-0.0095, -0.0095, -0.0085, -0.0072, -0.0085, -0.009, -0.009, -0.0085],
    [-0.0045, -0.0045, -0.0035, -0.0022, -0.0046, -0.0052, -0.0048, -0.0018], [0.0005, 0.0005, 0.0002, -0.0004, 0.0038, 0.005, 0.0042, 0.0005],
    [0.0065, 0.0062, 0.005, 0.0042, 0.0078, 0.0088, 0.0082, 0.0052], [0.014, 0.0138, 0.0128, 0.0128, 0.0145, 0.0152, 0.0148, 0.013],
    [0.0235, 0.0235, 0.0232, 0.0235, 0.0245, 0.025, 0.0245, 0.0225], [0.04, 0.04, 0.04, 0.04, 0.04, 0.04, 0.0395, 0.038], [0.058, 0.058, 0.058, 0.058, 0.0575, 0.057, 0.056, 0.0545]]


def face_net():
    """The places of the head and the neck, from the shoulders to the top, and their triangles: laid along the lines of the face."""
    beside = np.concatenate([np.degrees(np.arctan2(ACROSS, 0.085)), AROUND])
    turns = np.radians(np.concatenate([-beside[:0:-1], beside[:-1]]))  # all around, the one behind only once
    many = len(turns)
    front, back = np.abs(np.degrees(turns)), smooth(20, 120, np.abs(np.degrees(turns)))
    starts, ways = [], []
    def line(at, steep, behind, steep2):
        """One line around: where its rays begin, x and y, and how steep they go up, in front and behind."""
        o, e = np.outer(1 - back, at) + np.outer(back, behind), np.radians(mix(steep, steep2, back))
        starts.append(np.stack([o[:, 0], o[:, 1], 0 * turns], 1))
        ways.append(np.stack([np.cos(turns) * np.cos(e), np.sin(e), np.sin(turns) * np.cos(e)], 1))
    for at, steep, behind, steep2 in (((-0.105, -0.236), -26, (-0.09, -0.185), 28), ((-0.085, -0.17), -28, (-0.085, -0.17), 28), ((-0.07, -0.143), -28, (-0.07, -0.143), 26), ((-0.052, -0.118), -30, (-0.055, -0.118), 22), ((-0.034, -0.092), -36, (-0.042, -0.094), 14),
                                      ((-0.012, -0.075), -52, (-0.035, -0.078), 6), ((0.012, -0.066), -66, (-0.03, -0.069), 2), ((0.038, -0.066), -68, (-0.024, -0.062), 0)):
        line(at, steep, behind, steep2)
    for i, high in enumerate(LINES):
        y = np.interp(front, beside[:8], high)
        t = (i + 1) / len(LINES)
        rest = mix(-0.055, 0.056, t)  # behind they are spread evenly
        y = mix(y, rest, smooth(30, 80, front))
        starts.append(np.stack([0 * y, y, 0 * y], 1))
        ways.append(np.stack([np.cos(turns), 0 * y, np.sin(turns)], 1))
    for steep, low in ((24, 0.04), (40, 0.038), (56, 0.034), (72, 0.03)):
        line((0, low), steep, (0, low), steep)
    start, way = np.array(HEAD) + seen_from(np.array(starts)), seen_from(np.array(ways))
    field = lambda p: join(0.014, bald(p), throat(p))
    p = hits(field, start, way, 0.2)
    top = hits(field, np.array([HEAD]) + seen_from(np.array([[0, 0.03, 0.0]])), seen_from(np.array([[0.0, 1, 0]])), 0.2)
    m = len(p)
    n = np.arange(m * many).reshape(m, many)
    quads = [(n[i, j], n[i + 1, j], n[i + 1, (j + 1) % many], n[i, (j + 1) % many]) for i in range(m - 1) for j in range(many)]
    cap = [(n[-1, j], m * many, n[-1, (j + 1) % many]) for j in range(many)]
    row = np.repeat(np.arange(m), many)
    kept = np.concatenate([((row >= 9) & (row < 8 + len(LINES) - 1) & (np.tile(front, m) < 40)).astype(float), [0]])
    return field, np.concatenate([p.reshape(-1, 3), top]), quads + cap, kept


# ---------- the body in its shirt ----------

SPINE = [(0.066, 0.476, 0), (0.036, 0.55, 0), (0.004, 0.637, 0), (-0.03, 0.735, 0), (-0.056, 0.83, 0), (-0.088, 0.905, 0), (-0.108, 0.948, 0)]
TRUNK = [(0.085, 0.09, 0.158), (0.1, 0.102, 0.165), (0.106, 0.092, 0.152), (0.106, 0.092, 0.156), (0.106, 0.095, 0.165), (0.078, 0.082, 0.15), (0.056, 0.062, 0.085)]
SHOULDER, UPPER, FORE = np.array([-0.071, 0.897, 0.168]), 0.292, 0.246  # his shoulders come forward a little, because he holds the wheel
HUB, LEAN, RIM = np.array([0.396, 0.852, -0.024]), 0.489, 0.1773  # the steering wheel, see src/life/sagalevers.js: RIM is RIM * SIZE there


class Arm:
    """An arm, s: 1 for the right one, -1 for the left one. at: how far around the wheel his hand holds it, in degrees above the middle."""

    def __init__(self, s, at, out):
        a, up, side = radians(at), np.array([sin(LEAN), cos(LEAN), 0]), np.array([0, 0, 1.0])
        self.s, self.back = s, np.array([-cos(LEAN), sin(LEAN), 0])  # back: from the wheel to the driver
        self.off, self.along = cos(a) * s * side + sin(a) * up, -sin(a) * s * side + cos(a) * up  # away from the hub, and along the rim
        self.rim = HUB + RIM * self.off
        self.wrist = self.on(0.044, 0.078, -0.042)
        root = SHOULDER * [1, 1, s]
        way = self.wrist - root
        far = np.linalg.norm(way)
        a = (UPPER ** 2 - FORE ** 2 + far ** 2) / (2 * far)
        down = np.array([0, -1, 0.0]) + s * out * side
        down = unit(down - way * (down @ way) / far ** 2)
        self.root, self.elbow = root, root + way / far * a + down * np.sqrt(max(0, UPPER ** 2 - a ** 2))

    def on(self, off, back, along=0.0):
        return self.rim + self.off * off + self.back * back + self.along * along

    def around(self, r, degrees, along):
        """A place beside the rim: 0 is outside, 90 towards the driver, -90 in front, 180 inside."""
        return self.on(r * cos(radians(degrees)), r * sin(radians(degrees)), along)

    def hand(self, p):
        out, palm = None, None
        for i, (along, start, r, end) in enumerate(((0.031, -32, 0.0088, -205), (0.0105, -24, 0.0092, -215), (-0.0105, -14, 0.0088, -212), (-0.0295, -2, 0.0077, -196))):
            knuckle = self.around(0.0275, start, along)
            way = [knuckle, *[self.around(0.0149 + r, mix(start, end, t), along - 0.002 * i * t) for t in (0.3, 0.56, 0.8, 1)]]
            finger = limb(p, way, [r * 1.1, r * 1.04, r, r * 0.94, r * 0.84])
            bone = limb(p, [self.wrist + self.along * (0.0125 - 0.0085 * i) + self.off * 0.001, knuckle], [0.0108, 0.0118 - 0.0008 * i])
            palm = bone if palm is None else join(0.011, palm, bone)
            out = finger if out is None else join(0.0025, out, finger)
        out = join(0.007, out, palm)
        out = join(0.012, out, limb(p, [self.wrist + self.along * 0.012, self.on(0.017, 0.043, -0.002), self.on(0.012, 0.029, 0.022)], [0.0102, 0.0165, 0.0135]))  # the ball of the thumb
        out = join(0.008, out, limb(p, [self.wrist, self.on(0.019, 0.034, -0.008), self.on(0.021, 0.013, 0)], [0.0125, 0.0135, 0.0105]))  # nothing is hollow inside
        thumb = limb(p, [self.on(0.013, 0.031, 0.016), self.on(0.005, 0.0275, 0.037), self.on(-0.0045, 0.0262, 0.054), self.on(-0.015, 0.0235, 0.066)], [0.0118, 0.0104, 0.0098, 0.0084])
        return join(0.006, out, thumb)

    def bare(self, p):
        e, w, r = self.elbow, self.wrist, self.root
        fore = tube(p, [e, mix(e, w, 0.28), mix(e, w, 0.7), w, mix(w, self.on(0.024, 0.02), 0.3), mix(w, self.on(0.024, 0.02), 0.62)], [(0.039, 0.041, 0.039), (0.042, 0.042, 0.04), (0.033, 0.032, 0.03), (0.0245, 0.0245, 0.0205), (0.0255, 0.0255, 0.0165), (0.021, 0.021, 0.009)], side=self.flat())
        upper = limb(p, [mix(r, e, 0.45), mix(r, e, 0.8), e], [0.046, 0.0415, 0.0385])
        return join(0.02, join(0.02, fore, upper), self.hand(p))

    def net(self):
        """The arm in rings, from inside the sleeve to the wrist."""
        r, e, w = self.root, self.elbow, self.wrist
        line = bend(np.array([mix(r, e, 0.4), mix(r, e, 0.72), e, mix(e, w, 0.3), mix(e, w, 0.68), mix(e, w, 1.04)]), 3)
        way = unit(np.gradient(line, axis=0))
        side = unit(np.cross(way, np.cross(unit(e - r), unit(w - e))))
        turns = np.linspace(0, 2 * np.pi, 13)[:-1]
        around_ = np.cos(turns)[None, :, None] * side[:, None] + np.sin(turns)[None, :, None] * np.cross(way, side)[:, None]
        grid = hits(self.bare, np.repeat(line[:, None], 12, 1), around_, 0.07)
        grid[-1] = mix(grid[-1], line[-1], 0.12)  # its end goes into the hand
        return grid

    def flat(self):
        """The direction in which his wrist is thin: that in which the back of his hand looks."""
        w, k = self.elbow, self.wrist
        v = unit(k - w)
        n = self.off * 0.94 + self.back * 0.1 + np.array([0, 0.3, 0])
        return unit(n - v * (n @ v))

    def sleeve(self, p):
        r, e = self.root, self.elbow
        return limb(p, [r, mix(r, e, 0.3), mix(r, e, 0.7)], [0.0655, 0.063, 0.062])


right, left = Arm(1, 4, 0.42), Arm(-1, 3, 0.36)


def folds(p):
    """Where the shirt is pressed together: at his waist, and from the arms down to it."""
    along, across = p[:, 1] * 0.9 - p[:, 0] * 0.43, p[:, 2]
    waist = smooth(0.7, 0.6, p[:, 1]) * smooth(0.5, 0.56, p[:, 1])
    way = along * 95 + 9 * across * np.sign(across) + 1.4 * np.sin(across * 31 + 1)
    out = 0.0034 * np.sin(way * 1.5) * waist
    arm = smooth(0.09, 0.14, np.abs(across)) * smooth(0.95, 0.88, p[:, 1]) * smooth(0.72, 0.8, p[:, 1])
    return out + 0.003 * np.sin(along * 120 - np.abs(across) * 90) * arm


def shirt(p):
    q = p.copy()
    q[:, 2] = np.abs(p[:, 2])
    body = tube(p, SPINE, [(a + 0.009, b + 0.006, c + 0.01) for a, b, c in TRUNK])
    body = join(0.05, body, ball(q, (0.017, 0.815, 0.07), (0.052, 0.05, 0.062)))  # breast
    body = join(0.045, body, limb(q, [(-0.104, 0.946, 0.05), (-0.092, 0.915, 0.14)], [0.045, 0.053]))
    return join(0.034, body, right.sleeve(p), left.sleeve(p)) - folds(p)


def open_at(p):
    """Below 0 where the shirt is open: around his neck, above a line from his nape to his collar bones, and below his chin."""
    x, y = p[:, 0], p[:, 1]
    neck = np.maximum(tube(p, [(-0.119, 0.93, 0), (-0.1, 0.985, 0), (-0.074, 1.04, 0)], [(0.067, 0.066, 0.07)] * 3), 0.938 - 0.28 * (x + 0.033) - y)
    return np.minimum(neck, np.maximum(np.maximum(np.abs(p[:, 2]) - 0.05 * smooth(0.866, 0.965, y) - 0.001, 0.87 - y), -0.082 - x))


def shirt_net():
    """Its places, laid around him from the hem up to the collar."""
    turns = np.radians([0, 6, 14, 24, 37, 52, 69, 87, 105, 124, 144, 163, 180, -163, -144, -124, -105, -87, -69, -52, -37, -24, -14, -6])
    line = np.array([(x, y) for x, y, _ in SPINE])
    rows = [(0.0, -16), (0.0, -16), (0.045, -18), (0.09, -20), (0.14, -22), (0.19, -24), (0.24, -26), (0.29, -27), (0.335, -28), (0.365, -30)]  # how far up his spine, and how far each ring leans to the front
    far = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(line[1:], axis=0), axis=1))])
    way = unit(line[-2:-1] - line[2:3])[0]
    ahead = np.array([way[1], -way[0]])
    grid = []
    def ring(at, steep):
        e = np.radians(steep) * np.cos(turns) if np.isscalar(steep) else np.radians(steep)
        d = np.stack([np.cos(turns) * np.cos(e) * ahead[0] + np.sin(e) * way[0], np.cos(turns) * np.cos(e) * ahead[1] + np.sin(e) * way[1], np.sin(turns) * np.cos(e)], 1)
        return hits(shirt, np.tile([*at, 0.0], (len(turns), 1)), d, 0.206)
    for i, (up, steep) in enumerate(rows):
        at = [np.interp(up, far, line[1:, k]) for k in (0, 1)]
        p = ring(at, steep)
        grid.append(p + (np.array([*at, 0.0]) - p) * 0.05 if i == 0 else p)  # the first one is the edge that is turned in
    top = np.array(at)
    begin = steep * np.cos(turns)
    low, high = begin + 1, np.full(len(turns), 88.0)
    for _ in range(12):  # how far up each line may go, until the shirt is open
        mid = (low + high) / 2
        free = open_at(ring(top, mid)) > 0
        low, high = np.where(free, mid, low), np.where(free, high, mid)
    for t in (0.2, 0.42, 0.64, 0.84, 1):
        grid.append(ring(top, begin + (low - begin) * t))
    grid.append(grid[-1] + np.array([-0.002, -0.008, 0]) + (np.array([-0.102, 0.95, 0]) - grid[-1]) * 0.05)
    return np.array(grid)


def sleeve_net(arm):
    """A sleeve from the top of the shoulder to its hem, and what one sees inside of that."""
    r, e = arm.root, arm.elbow
    v = unit(e - r)
    u = unit(np.cross(v, [0, 0, 1.0]))
    w, turns = np.cross(v, u), np.linspace(0, 2 * np.pi, 13)[:-1]
    around_ = np.cos(turns)[:, None] * u + np.sin(turns)[:, None] * w
    grid = [hits(shirt, np.tile(mix(r, e, t), (12, 1)), around_ * cos(radians(k)) - v * sin(radians(k)), 0.105) for t, k in ((0.02, 72), (0.02, 40), (0.05, 8), (0.18, 0), (0.31, 0), (0.45, 0), (0.57, 0), (0.66, 0))]
    hem = mix(r, e, 0.66)
    return np.array(grid), np.array([grid[-1], hem + (grid[-1] - hem) * 0.93 - v * 0.002, hem + (grid[-1] - hem) * 0.87 - v * 0.035])


def ringed(grid, closed=True):
    """The corners of the triangles of a net that is laid in rings."""
    m, k = grid.shape[:2]
    n = np.arange(m * k).reshape(m, k)
    out = []
    for i in range(m - 1):
        for j in range(k if closed else k - 1):
            a, b, c, d = n[i, j], n[i + 1, j], n[i + 1, (j + 1) % k], n[i, (j + 1) % k]
            q = grid.reshape(-1, 3)
            out += [(a, b, c), (a, c, d)] if np.linalg.norm(q[a] - q[c]) < np.linalg.norm(q[b] - q[d]) else [(a, b, d), (b, c, d)]
    return out


# ---------- the legs ----------

HIP, THIGH, SHIN = np.array([0.042, 0.52, 0.086]), 0.408, 0.392


class Leg:
    """s: 1 for the right one. ankle: where it ends, wide: how far his knee is turned out, in degrees, sole: how steep his foot stands."""

    def __init__(self, s, ankle, wide, sole):
        self.s, self.ankle, self.hip = s, np.array(ankle), HIP * [1, 1, s]
        way = self.ankle - self.hip
        far = np.linalg.norm(way)
        a, v = (THIGH ** 2 - SHIN ** 2 + far ** 2) / (2 * far), way / far
        up = unit(np.array([0, 1.0, 0]) - v * v[1])
        out = unit(np.cross(v, up)) * s
        self.knee = self.hip + v * a + np.sqrt(THIGH ** 2 - a ** 2) * (cos(radians(wide)) * up + sin(radians(wide)) * out)
        t = radians(sole)
        self.ahead, self.up = unit(np.array([cos(t), sin(t), 0.12 * s])), np.array([-sin(t), cos(t), 0])
        self.up = unit(self.up - self.ahead * (self.up @ self.ahead))

    def cloth(self, p):
        h, k, a = self.hip, self.knee, self.ankle
        leg = limb(p, [h, mix(h, k, 0.45), mix(h, k, 0.86), k], [0.086, 0.076, 0.0645, 0.0615])
        shin = limb(p, [k, mix(k, a, 0.25), mix(k, a, 0.65), mix(k, a, 0.93)], [0.0605, 0.0615, 0.0555, 0.0525])
        leg = join(0.022, leg, shin)
        # Folds behind and beside the knee, and above the shoe
        d, e = np.linalg.norm(p - k, axis=1), np.linalg.norm(p - a, axis=1)
        w = p @ unit(a - k)
        return leg - 0.0035 * np.sin(w * 150 + p[:, 2] * 40) * smooth(0.12, 0.05, d) - 0.0035 * np.sin(w * 170 - p[:, 0] * 50) * smooth(0.13, 0.06, e)

    def foot(self, forward, high, side=0.0):
        """A place in the shoe: from below his ankle forward, and above the sole."""
        return self.ankle + self.ahead * forward + self.up * (high - 0.092) + np.array([0, 0, 1.0]) * side

    def shoe(self, p):
        f, s = self.foot, self.s
        body = join(0.03, limb(p, [f(-0.028, 0.045), f(0.03, 0.05), f(0.1, 0.034, 0.004 * s), f(0.158, 0.026, 0.002 * s), f(0.182, 0.024, -0.002 * s)], [0.036, 0.04, 0.042, 0.04, 0.03]), limb(p, [f(-0.012, 0.07), self.ankle + unit(self.knee - self.ankle) * 0.022], [0.036, 0.035]))  # around his ankle it goes up into the leg of the trousers
        return np.maximum(body, -((p - self.foot(0, 0)) @ self.up))


# The balls of his feet lie on the gas and on the clutch, his right heel on the mat, see PEDALS in src/life/sagacabin.js
legs = Leg(1, (0.6011, 0.3932, 0.1935), 19, 55.6), Leg(-1, (0.5915, 0.4222, -0.008), 43, 48.2)


def trousers(p):
    seat = tube(p, SPINE[:3], [(0.066, 0.09, 0.15), (0.07, 0.096, 0.155), (0.08, 0.084, 0.142)])
    return join(0.024, seat, legs[0].cloth(p), legs[1].cloth(p))


# ---------- the belt he wears ----------

LOOP, BUCKLE, BOLT = np.array([-0.2069, 1.0606, 0.2297]), np.array([0.0975, 0.54, -0.2865]), np.array([-0.0635, 0.4, 0.3105])  # see belts() in src/life/sagacabin.js and buckles() in sagaconsole.js
WAY = np.array([0.6245, 0.7569, -0.1957])  # how the buckle stands
WIDE, OVER = 0.047, 0.0038


def seat(p):
    """About where the seat is: the belt goes around its edge."""
    q = np.abs(p - [0.155, 0.4, 0]) - [0.2, 0.034, 0.217]
    cushion = np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(1), 0) - 0.025
    x, y = p[:, 0] + 0.0583, p[:, 1] - 0.4319  # its back leans by 15 degrees, see models/saga-seat.py
    up, out = -0.2588 * x + 0.9659 * y, 0.9659 * x + 0.2588 * y
    q = np.stack([np.abs(up - 0.284) - 0.248, np.abs(out + 0.0375) - 0.0425, np.abs(p[:, 2]) - 0.213], 1)
    back = np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(1), 0) - 0.025
    q = np.abs(p - [-0.15, 1.066, 0]) - [0.03, 0.055, 0.1]  # its head rest
    back = np.minimum(back, np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(1), 0) - 0.034)
    # The cover at its side, see src/life/sagacovers.js: a long one, and a round one over the hinge
    q = np.abs(p - [0.14, 0.38, 0.24]) - [0.172, 0.048, 0.018]
    long = np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(1), 0) - 0.012
    q = np.stack([np.hypot(p[:, 0] + 0.0805, p[:, 1] - 0.4005) - 0.052, np.abs(p[:, 2] - 0.25) - 0.028], 1)
    hinge = np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(1), 0) - 0.0145
    return np.min([cushion, back, long, hinge], axis=0)


def sunk(p):
    """Below 0 for what one cannot see because it is deep in the seat."""
    back = np.interp(p[:, 1], (0.46, 0.5, 0.54, 0.58, 0.62, 0.66, 0.7, 0.74, 0.78, 0.82, 0.86, 0.9, 0.94, 0.97), (-0.045, -0.054, -0.052, -0.066, -0.085, -0.096, -0.119, -0.127, -0.131, -0.137, -0.148, -0.168, -0.214, -0.26))
    cushion = np.interp(p[:, 0], (-0.02, 0.04, 0.1, 0.16, 0.22, 0.28, 0.31, 0.34, 0.37), (0.43, 0.45, 0.467, 0.483, 0.498, 0.515, 0.519, 0.516, 0.502))
    return np.minimum(np.maximum(p[:, 1] - cushion + 0.014, p[:, 0] - 0.37), np.maximum(p[:, 0] - back + np.interp(p[:, 1], (0.555, 0.6), (0.001, 0.014)), np.abs(p[:, 2]) - 0.19))


def body(p):
    return join(0.012, shirt(p), trousers(p))


def tight(solid, a, b, bow):
    """The shortest way from a to b around something. bow: on which side of it."""
    t = np.linspace(0, 1, 9)[:, None]
    p = mix(a, b, t) + np.sin(np.pi * t) * np.array(bow)
    for finer in range(4):  # first with few places, then with twice as many
        if finer:
            p = np.stack([p, np.concatenate([(p[:-1] + p[1:]) / 2, p[-1:]])], 1).reshape(-1, 3)[:-1]
        for _ in range(50):
            p = eased(solid, p, 2)
    return p


def eased(solid, p, often):
    p = p.copy()
    p[1:-1] = (p[:-2] + p[2:]) / 2
    for _ in range(often):
        p[1:-1] += (np.clip(-solid(p), 0, 0.03)[:, None] * unit(slope(solid, p, 0.004)))[1:-1]
    return p


def strap(ways, first, last, many, leaf):
    """A belt that is pulled tight over his body, along ways [(from, to, bow), ...]. first, last: the direction across it at its ends. leaf: places of his collar."""
    def solid(p):
        """His body, the collar that lies on it, and the seat."""
        beside = np.sqrt(((p[:, None] - leaf[None]) ** 2).sum(2).min(1))
        return np.minimum(body(p) - 0.0075 * smooth(0.034, 0.018, beside), seat(p)) - OVER

    p = np.concatenate([tight(solid, *way)[k > 0:] for k, way in enumerate(ways)])
    for _ in range(60 if len(ways) > 1 else 0):  # it is not bent where two of them meet
        p = eased(solid, p, 1)
    far = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))])
    at = np.linspace(0, far[-1], many)
    p = np.stack([np.interp(at, far, p[:, k]) for k in range(3)], 1)
    way = unit(np.gradient(p, axis=0))
    n = unit(slope(solid, p, 0.006))
    side = np.cross(way, n)
    for end, hold in ((0, first), (-1, last)):
        near = np.exp(-(np.abs(at - at[end]) / 0.07) ** 2)[:, None]
        hold = np.array(hold, float)
        side = side * (1 - near) + near * hold * np.sign(side[many // 4 if end == 0 else -many // 4] @ hold)
    side = unit(side - way * (side * way).sum(1)[:, None])
    across = np.array([-0.5, -0.17, 0.17, 0.5]) * WIDE
    grid = p[:, None] + side[:, None] * across[None, :, None]
    q = grid.reshape(-1, 3)
    for _ in range(4):
        q = q + np.maximum(0, -solid(q))[:, None] * unit(slope(solid, q, 0.004))
    grid = q.reshape(grid.shape)
    look = unit(np.cross(np.gradient(grid, axis=1), np.gradient(grid, axis=0)))
    if (look[many // 2, 1] @ n[many // 2]) < 0:
        look = -look
    laid = np.stack(np.broadcast_arrays(across[None], at[:, None]), -1)
    return grid, look, laid


def belt(patch):
    """From the loop at the pillar over the middle of his shoulder to the buckle, and from there over his hips to the sill."""
    shoulder = np.array([-0.04, 0.985, 0.112])
    shoulder = shoulder - (shirt(shoulder[None]) - OVER) * unit(slope(shirt, shoulder[None], 0.004))[0]
    leaf = collar_net()[2:].reshape(-1, 3)
    chest = strap([(LOOP, shoulder, (0, 0.03, 0)), (shoulder, BUCKLE + WAY * 0.03, (0.2, 0.05, 0))], (0.498, 0, 0.867), (0.772, -0.637, 0), 27, leaf)  # the loop turns to where he pulls: WORN in src/life/sagacabin.js
    lap = strap([(BUCKLE + WAY * 0.03, BOLT, (0.14, 0.2, 0))], (0.772, -0.637, 0), (1, 0, 0), 20, leaf)
    for grid, look, laid in (chest, lap):
        many, tri, p, n = len(grid), np.array(ringed(grid, False)), grid.reshape(-1, 3), look.reshape(-1, 3)
        a, b, c = (p[tri[:, k]] for k in range(3))
        back = (np.cross(b - a, c - a) * n[tri[:, 0]]).sum(1) < 0
        tri[back] = tri[back][:, ::-1]
        patch("belt", p + n * 0.0007, n, tri, WEBBING, laid.reshape(-1, 2))
        # One sees its back too where it does not lie on him: towards its ends
        row = np.arange(many).repeat(4)
        free = (np.minimum(body(p), seat(p)) > 0.009) | (row < many * 0.2) | (row > many * 0.72)
        patch("belt", p - n * 0.0007, -n, tri[free[tri].all(1)][:, ::-1], WEBBING, laid.reshape(-1, 2))


# ---------- all of it ----------

def around(places, more):
    q = np.array(places)
    return q.min(0) - more, q.max(0) + more


def turned_out(field, p, tri):
    """All triangles so that one sees them from outside."""
    a, b, c = (p[[t[k] for t in tri]] for k in range(3))
    back = (np.cross(b - a, c - a) * slope(field, (a + b + c) / 3)).sum(1) < 0
    return [t[::-1] if k else t for t, k in zip(tri, back)]


def build(patch, parts=("head", "arms", "shirt", "legs", "shoes", "collar", "belt")):
    below = lambda p: np.minimum(np.maximum(shirt(p) + 0.012, 0.016 - open_at(p)), sunk(p))  # what the shirt or the seat hides
    if "head" in parts:
        field, p, tri, kept = face_net()
        p, tri = fewer(p, tri, 1800, kept)
        p, tri = without(below, onto(field, p, 2, 0.002), tri)
        patch("head", p, slope(field, p), tri, FLESH)
        for s in (-1, 1):
            low, high = around(np.array(HEAD) + seen_from(np.array([[-0.032, -0.042, s * 0.066], [0.01, 0.026, s * 0.092]])), 0.004)
            skin("ear", ears, low, high, 0.0014, 96, FLESH, patch, hidden=lambda p: bald(p) + 0.004)
    for arm in (right, left) if "arms" in parts else ():
        grid = arm.net()
        p = grid.reshape(-1, 3)
        patch("arm", p, slope(arm.bare, p), turned_out(arm.bare, p, ringed(grid)), FLESH)
        low, high = around([arm.wrist, arm.on(0.034, 0, -0.03), arm.on(0.02, 0.02, 0.07), arm.on(-0.022, -0.025, -0.035)], 0.034)
        up = unit(arm.elbow - arm.wrist)
        into = lambda name, p, look, *more: patch(name, p - unit(look) * (0.0025 * smooth(-0.002, 0.006, (p - arm.wrist) @ up))[:, None], look, *more)  # and that begins in the arm
        skin("hand", arm.bare, low, high, 0.0022, 640, FLESH, into, hidden=lambda p: (arm.wrist - p) @ up + 0.004)
    if "shirt" in parts:
        for grid in (shirt_net(), sleeve_net(right)[0], sleeve_net(left)[0]):
            p = grid.reshape(-1, 3)
            p, tri = without(sunk, p, np.array(turned_out(shirt, p, ringed(grid))))
            patch("shirt", p, slope(shirt, p, 0.004), tri, SHIRT)
        for arm in (right, left):
            p = sleeve_net(arm)[1].reshape(-1, 3)
            patch("shirt", p, -slope(shirt, p, 0.004), [t[::-1] for t in turned_out(shirt, p, ringed(p.reshape(3, -1, 3)))], SHIRT)
    if "legs" in parts:
        skin("legs", trousers, (-0.06, 0.36, -0.36), (0.64, 0.82, 0.36), 0.0065, 560, TROUSERS, patch, hidden=below)
    for leg in legs if "shoes" in parts else ():
        low, high = around([leg.foot(-0.03, 0), leg.foot(0.2, 0.05), leg.foot(0, 0.13)], 0.055)
        skin("shoe", leg.shoe, low, high, 0.005, 110, SHOES, patch)
    if "collar" in parts:
        collar(patch)
    if "belt" in parts:
        belt(patch)


def collar_net():
    """It stands up around his neck, is folded over and lies on the shirt, with two points in front."""
    edge = shirt_net()[-2]
    edge = np.concatenate([edge[1:], edge[:0]])  # from beside the opening in front around his neck to its other side
    axis, foot = unit(np.array([0.34, 0.94, 0])), np.array([-0.105, 0.955, 0])
    out = edge - foot
    out = unit(out - (out @ axis)[:, None] * axis)
    front = smooth(0.25, 0.95, out[:, 0] * axis[1] - out[:, 1] * axis[0])[:, None]
    hand = np.sign(edge[:, 2:])
    high, wide = mix(0.024, 0.004, front), mix(0.041, 0.056, front)
    leaf = unit(out * (1 - front) + (np.array([0.32, -0.86, 0]) + hand * [0, 0, 0.62]) * front - axis * 0.55 * (1 - front))
    n = unit(slope(shirt, edge, 0.004))
    leaf = unit(leaf - 0.85 * (leaf * n).sum(1)[:, None] * n)  # along the shirt
    fold = edge + axis * high + out * 0.004
    on = lambda p, much: onto(lambda q: shirt(q) - much, p, 8, 0.01)
    lifted = lambda p, much: np.where((shirt(p) < much)[:, None], on(p, much), p)
    rows = [edge - axis * 0.004, fold - out * 0.0025, fold + axis * 0.0012, lifted(fold + leaf * wide * 0.4, 0.007), on(fold + leaf * wide, 0.0035), on(fold + leaf * wide, 0.0005)]
    return np.array(rows)


def collar(patch):
    grid = collar_net()
    look = unit(np.cross(np.gradient(grid, axis=1), np.gradient(grid, axis=0)))
    middle = grid.shape[1] // 2
    look = -look if look[3, middle, 0] > 0 else look  # behind him it looks to the back
    p, n = grid.reshape(-1, 3), look.reshape(-1, 3)
    tri = ringed(grid, False)
    a, b, c = (p[[t[k] for t in tri]] for k in range(3))
    back = (np.cross(b - a, c - a) * n[[t[0] for t in tri]]).sum(1) < 0
    patch("collar", p, n, [t[::-1] if k else t for t, k in zip(tri, back)], SHIRT)


# ---------- made here ----------

def lighter(name, p, look, tri, paint, laid=None):
    """The same for weak devices, with fewer triangles."""
    q, few = fewer(p, tri, len(tri) * 0.45)
    one = np.array([((p - v) ** 2).sum(1).argmin() for v in q])
    weak(patch(name, p[one], np.asarray(look)[one], few, paint, None if laid is None else laid[one]))


def both(name, p, look, tri, *more):
    details(patch(name, p, look, tri, *more))
    lighter(name, p, look, tri, *more)


build(both)
