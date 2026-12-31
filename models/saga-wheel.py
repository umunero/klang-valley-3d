# The soft parts of the steering wheel of the first Proton Saga, after photos of a restored one from 1990 (paultan.org, 28 June 2023, only looked at):
# one of its two spokes, which goes around the rim with a cover of its own, and the bar in the middle. The rim itself is a plain ring and is made in src/life/sagadash.js,
# which also turns all of this to where the wheel is. Here the wheel stands upright around the origin: x away from the driver, y up, z to the right.

import numpy as np
from kit import details, paint, weak
from kit_cloth import unit
from kit_flesh import fewer, mix, net, onto, patch, slope, smooth, without

PLASTIC, SKIN = paint("48", 0x5F5852, "spoke"), paint("45", 0x514B46, "bar")
RIM, THICK = 0.1748, 0.014  # to the middle of its rim, and how thick that is: the same as in src/life/sagadash.js


def within(r, *fields):
    """What is inside of all of them, with round edges."""
    g = np.stack(fields) + r
    return np.sqrt((np.maximum(g, 0) ** 2).sum(0)) + np.minimum(g.max(0), 0) - r


def grown(r, a, b):
    """Both together, with a round corner between them."""
    return -within(r, -a, -b)


def soft_line(points, fine=6):
    """A round line through points, by the rule of Catmull and Rom."""
    p = np.array([points[0], *points, points[-1]], float)
    t = np.linspace(0, 1, fine, endpoint=False)[:, None]
    parts = [0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3) for a, b, c, d in zip(p, p[1:], p[2:], p[3:])]
    return np.concatenate([*parts, p[-1:]])


def outside(x, y, ring):
    """How far a place is outside of a ring of points that goes around against the clock, less than 0 in it."""
    a, b = ring, np.roll(ring, -1, 0)
    far, inside = np.full(len(x), 1e9), np.zeros(len(x), bool)
    for (ax, ay), (bx, by) in zip(a, b):
        dx, dy = bx - ax, by - ay
        t = np.clip(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, 1)
        far = np.minimum(far, (x - ax - t * dx) ** 2 + (y - ay - t * dy) ** 2)
        inside ^= ((ay > y) != (by > y)) & (x < ax + (y - ay) * dx / (dy or 1e-12))
    return np.where(inside, -1, 1) * np.sqrt(far)


# The right spoke: its outer and its inner edge from the top of the bar to the rim, across and up. It begins upright beside the bar and sweeps out to four o'clock.
OUTER = [(0.0332, 0.0552), (0.0402, 0.0549), (0.0502, 0.052), (0.0562, 0.0455), (0.0594, 0.034), (0.0622, 0.0185), (0.065, 0.003), (0.0685, -0.012), (0.0735, -0.0255), (0.0798, -0.0352), (0.0876, -0.0424), (0.0974, -0.0484), (0.11, -0.0542), (0.1265, -0.0605), (0.1425, -0.0672), (0.158, -0.0735)]
INNER = [(0.0296, 0.0512), (0.0297, 0.0435), (0.0301, 0.0315), (0.0304, 0.0155), (0.0308, -0.004), (0.0316, -0.026), (0.0328, -0.0485), (0.0346, -0.0655), (0.0385, -0.0772), (0.0455, -0.0868), (0.0606, -0.0965), (0.081, -0.106), (0.0985, -0.1152), (0.1145, -0.1245)]
RING = np.concatenate([soft_line(INNER), soft_line(OUTER)[::-1]])
# How far its face is in front of the middle of the rim, so far to the side
FACE = np.array([(0.028, -0.0125), (0.036, -0.0112), (0.05, -0.0104), (0.06, -0.0082), (0.0713, -0.005), (0.0853, -0.0006), (0.1037, 0.0052), (0.12, 0.0098), (0.135, 0.0126), (0.152, 0.014), (0.2, 0.014)])
FINE = np.linspace(0.02, 0.2, 73)
FACED = np.convolve(np.pad(np.interp(FINE, *FACE.T), 4, "edge"), np.array([1, 2, 3, 4, 5, 4, 3, 2, 1]) / 25, "valid")
HIGH, LOW = np.radians(-24.6), np.radians(-44.6)  # between these its cover goes around the rim


def ring(p, thick):
    x, y, z = p.T
    return np.hypot(np.hypot(y, z) - RIM, x / 0.985) - thick


def spoke(p):
    x, y, z = p.T
    w, face = -x, np.interp(z, FINE, FACED)
    edge = outside(z, y, RING)
    # Beside the bar its edge is narrower than on the other side
    round_ = mix(0.0034, 0.0062, smooth(0.034, 0.05, z))
    top = (w - face) / 1.04 - 0.0016 * np.clip(1 + edge / 0.02, 0, 1) ** 2  # it is hardly bulged
    g = np.stack([edge + round_, top + round_])
    slab = np.sqrt((np.maximum(g, 0) ** 2).sum(0)) + np.minimum(g.max(0), 0) - round_
    slab = np.maximum(slab, face - 0.0205 - w)
    cover = within(0.0011, ring(p, THICK + 0.0011), -z * np.sin(HIGH) + y * np.cos(HIGH), z * np.sin(LOW) - y * np.cos(LOW))
    return grown(0.011, cover, slab)


BAR = np.array([(-0.0316, -0.061), (0.0316, -0.061), (0.0281, 0.0565), (-0.0281, 0.0565)])


def bar(p):
    x, y, z = p.T
    w = -x
    # Its lower end is bent back, the other edges are narrow and round
    side = np.abs(z) - (0.0281 + (0.0565 - y) * 0.0298)
    front = within(0.0092, w + 0.0021, -0.0615 - y)
    out = within(0.0036, front, side)
    return np.maximum(within(0.0026, out, y - 0.0566), -0.036 - w)


def unseen_bar(p):
    return 0.0345 - p[:, 0]


def looks(p, tri, field):
    """Which way each place looks: as its field says, but beside a round edge large faces count more than small ones, so that they stay flat."""
    a, b, c = (p[tri[:, k]] for k in range(3))
    n = np.cross(b - a, c - a)
    n *= np.linalg.norm(n, axis=1)[:, None] ** 0.5
    out = np.zeros_like(p)
    for k in range(3):
        np.add.at(out, tri[:, k], n)
    true, out = unit(slope(field, p, 0.0006)), unit(out + 1e-12)
    same = (out * true).sum(1)[:, None]
    return np.where(same > 0.4, unit(mix(out, true, smooth(0.95, 0.985, same))), true)


def make(name, field, unseen, low, high, cell, much, little, stuff):
    p, quads = net(field, low, high, cell, True)
    p = onto(field, p, 3, cell)
    tri = np.concatenate([quads[:, [0, 1, 2]], quads[:, [0, 2, 3]]])
    if unseen:
        p, tri = without(unseen, p, tri)
    for number, home in ((much, details), (little, weak)):
        q, t = fewer(p, tri, number)
        q = onto(field, q, 3, cell)
        home(patch(name, q, looks(q, t, field), t, stuff))


make("spoke", spoke, None, (-0.022, -0.158, 0.024), (0.036, 0.062, 0.2), 0.0014, 1500, 500, PLASTIC)
make("bar", bar, unseen_bar, (-0.002, -0.068, -0.037), (0.04, 0.061, 0.037), 0.0011, 700, 240, SKIN)
