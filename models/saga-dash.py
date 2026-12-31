# The soft skin of the dashboard of the first Proton Saga and the black shell around its instruments, after photos of a restored one from 1990
# (paultan.org, 28 June 2023, only looked at). Its places were measured on six of them at once: x ahead, y up, z to the right, the side of the driver.
# The skin is one piece from door to door: a roll below the windscreen that becomes a hood over the instruments, and below a long slot a beam that twists at the left vent
# and comes nearer for the vents in the middle and on the right. The vents, the radio and all that has straight edges are made in src/life/sagadash.js.

import numpy as np
from kit import details, paint, weak
from kit_cloth import unit
from kit_flesh import fewer, mix, net, onto, patch, slope, smooth, without

VINYL, LOWER, SEAM, PLASTIC = paint("45", 0x464544, "skin"), paint("45", 0x47413B, "beam"), paint("30", 0x0A0B0C, "seam"), paint("48", 0x1F2226, "shell")  # the lower part and the sides at the doors are brown
MIDDLE = 0.306  # the instruments and their hood are the same on both sides of this


# ---------- tools ----------

def within(r, *fields):
    """What is inside of all of them, with round edges."""
    g = np.stack(fields) + r
    return np.sqrt((np.maximum(g, 0) ** 2).sum(0)) + np.minimum(g.max(0), 0) - r


def grown(r, a, b):
    """Both together, with a round corner between them."""
    return -within(r, -a, -b)


def side(x, y, a, b):
    """How far a place is to the right of the line from a to b, seen with x to the right and y up."""
    dx, dy = b[0] - a[0], b[1] - a[1]
    return ((x - a[0]) * dy - (y - a[1]) * dx) / np.hypot(dx, dy)


def pane(p, at, n):
    """How far a place is in front of a plane."""
    return (p - np.asarray(at, float)) @ unit(np.asarray(n, float))


def along(z, *stops):
    """A soft line through stops that never goes beyond them: a kink in it would be seen in the light on the skin."""
    x, y = np.array(stops, float).T
    d = np.diff(y) / np.diff(x)
    m = np.concatenate([[0], np.where(d[1:] * d[:-1] > 0, 2 * d[1:] * d[:-1] / np.where(d[1:] + d[:-1] == 0, 1, d[1:] + d[:-1]), 0), [0]])
    k = np.clip(np.searchsorted(x, z, "right") - 1, 0, len(d) - 1)
    wide = x[k + 1] - x[k]
    t = np.clip((z - x[k]) / wide, 0, 1)
    return y[k] * (1 + 2 * t) * (1 - t) ** 2 + m[k] * wide * t * (1 - t) ** 2 + y[k + 1] * t * t * (3 - 2 * t) + m[k + 1] * wide * t * t * (t - 1)


# ---------- where its lines run ----------

bow = lambda z: 1 - np.abs(z / 0.64) ** 3  # like the windscreen it comes nearer at both ends
low_lip = lambda z: (0.692 + 0.052 * bow(z), 0.8655 + 0.002 * bow(z))  # the slot for the air to the front
last = lambda z: smooth(0.56, 0.625, np.abs(z))  # beside the doors the padded part ends in a block that stands a little nearer
high_lip = lambda z: (0.694 + 0.057 * bow(z) - 0.007 * last(z), 0.8915 + 0.003 * last(z))
roll = lambda z: (0.7325 + 0.052 * bow(z) - 0.016 * last(z), 0.9235 + 0.0085 * bow(z))  # the upper edge of the roll
beam_top = lambda z: (along(z, (-0.7, 0.6465), (-0.505, 0.6465), (-0.48, 0.6525), (-0.44, 0.667), (-0.41, 0.674), (-0.36, 0.678), (-0.15, 0.6845)), 0.8525 + 0.0147 * np.abs(z))
beam_low = lambda z: (0.6145 + 0 * z, 0.7675 - 0.0175 * np.abs(z))
box_top = lambda z: (along(z, (-0.16, 0.632), (0.51, 0.627), (0.64, 0.6195)), along(z, (-0.16, 0.8535), (0.51, 0.8635), (0.64, 0.8655)))
box_low = lambda z: (along(z, (-0.16, 0.5975), (0.4, 0.5945), (0.64, 0.5945)), along(z, (-0.16, 0.7765), (0.4, 0.7755), (0.64, 0.7815)))


def slot(p):
    x, y, z = p.T
    low, high = low_lip(z), high_lip(z)
    floor, roof = side(x, y, low, (low[0] + 0.1, low[1] - 0.016)), side(x, y, (high[0] + 0.1, high[1] - 0.0165), (high[0], high[1] - 0.0045))
    ends = np.abs(z) - 0.632 + (y - 0.87) * 0.5
    return within(0.003, floor, roof, ends)


# The planes of the vents: their middle, which way is right and which is up, half their size
VENTS = [((0.6335, 0.8105, -0.5645), (0.06, 0, 1), (0.32, 1, 0), 0.0625, 0.0362), ((0.6145, 0.8165, -0.0265), (0, 0, 1), (0.46, 1, 0), 0.1012, 0.0303), ((0.6085, 0.8215, 0.5715), (-0.06, 0, 1), (0.385, 1, 0), 0.0505, 0.0305)]


def holes(p):
    out = np.full(len(p), 1.0)
    for at, right, up, wide, high in VENTS:
        right, up = unit(np.array(right, float)), unit(np.array(up, float))
        q = p - np.array(at)
        u, v, w = q @ right, q @ up, q @ np.cross(right, up)
        out = np.minimum(out, np.maximum(within(0.0075, np.abs(u) - wide, np.abs(v) - high), np.abs(w) - 0.03))
    return out


def shell_sides(p):
    """How far a place is outside of the walls beside the instruments."""
    x, y, z = p.T
    return (np.abs(z - MIDDLE) - 0.204 - 0.15 * (x - 0.605) + 0.12 * (y - 0.82)) / 1.018


gap = lambda x: 0.9425 - 0.52 * (x - 0.643)  # below it the shell, above it the hood


# ---------- the skin ----------

def beam(p):
    x, y, z = p.T
    top, low, near, foot = beam_top(z), beam_low(z), box_top(z), box_low(z)
    face = side(x, y, top, low)
    left = -(z + 0.1565 + 0.16 * (y - 0.85))
    box = within(0.0095, side(x, y, near, foot), left)
    front = grown(0.013, face, box)
    # Its top goes from the slot to the edge in front: in the middle and on the right it is flatter
    t, lip = smooth(-0.185, -0.125, z), low_lip(z)
    edge = mix(top[0], near[0], t), mix(top[1], near[1], t)
    out = within(0.012, front, side(x, y, lip, edge))
    under = mix(low[0], foot[0], t), mix(low[1], foot[1], t)
    out = within(0.0105, out, side(x, y, under, (under[0] + 0.1, under[1] - along(z, (-0.16, 0.018), (0.1, 0.026), (0.5, 0.05)))))
    return within(0.013, out, np.abs(z) - 0.655)


def above_glass(p):
    """How far a place is above a line 5 mm below the windscreen, whose plane stands in src/life/sagalight.js."""
    x, y, z = p.T
    return 0.82 * (y + 0.0065 - (1.2577 - 0.13 * z * z - 0.58 * x) / 0.8146)


def upper(p):
    x, y, z = p.T
    lip, ridge = high_lip(z), roll(z)
    out = within(0.0095, side(x, y, ridge, lip), y - ridge[1] + 0.02 * (x - ridge[0]))
    # Along the glass it is a step higher, not quite as far as its ends
    glass = above_glass(p)
    step = within(0.004, side(x, y, (ridge[0] + 0.041, ridge[1] + 0.0145), (ridge[0] + 0.0185, ridge[1])), glass, np.abs(z) - 0.572)
    # It ends in the hollow of the slot, and beside that in the beam
    out = np.maximum(grown(0.004, np.maximum(out, glass), step), mix(0.877, 0.86, smooth(0.6, 0.622, np.abs(z))) - y)
    # At the doors it ends in a wall that leans in a little, round above. Below the edge its face goes down steeply to the beam
    nose = (0.6745 + 0.31 * (y - 0.8695) - x) / 1.047 - 0.06 * (1 - last(z))
    end = (np.abs(z) - 0.6415 - 0.38 * (0.9 - y)) / 1.07
    return np.maximum.reduce([within(0.005, out, nose), within(0.005, np.maximum(out, nose), end), within(0.014, y - ridge[1] + 0.02 * (x - ridge[0]), end)])


def hood(p):
    x, y, z = p.T
    s = np.abs(z - MIDDLE)
    top = (y - 0.9785 + 0.16 * (x - 0.61) + 0.012 * np.minimum(s / 0.18, 1.2) ** 2) / 1.013
    flank = pane(np.stack([x, y, s], 1), (0.669, 0.928, 0.2), (-0.06, 0.42, 0.907))
    out = within(0.026, top, flank)
    # The lip, and below it a hollow band that goes back to the instruments, down to a narrow rim on the black shell
    out = within(0.0045, out, 0.6015 - x, side(x, y, (0.603, 0.9665), (0.6395, 0.9455)))
    rim = within(0.0015, flank + 0.002, 0.6345 - x, y - gap(x) - 0.0042)
    return np.maximum.reduce([grown(0.0075, out, rim), (gap(x) - y) / 1.127, above_glass(p)])


def body(p):
    x, y, z = p.T
    out = grown(0.005, beam(p), upper(p))
    out = np.maximum(out, x - along(np.abs(z), (0, 0.86), (0.45, 0.84), (0.66, 0.79)))
    out = within(0.0065, out, -slot(p))
    return within(0.0034, out, -holes(p))


def skin_field(p):
    x, y, z = p.T
    # The shell stands in the skin. What is left out for it is a little wider than itself.
    stand = np.maximum.reduce([shell_sides(p) - 0.0012, y - gap(x), 0.7985 - y - 0.35 * np.maximum(0, x - 0.6)])
    out = np.maximum(body(p), -stand)
    return grown(0.0025, out, hood(p))


def unseen_skin(p):
    x, y, z = p.T
    inside = np.maximum.reduce([shell_sides(p) + 0.006, 0.632 - x, y - gap(x) + 0.004, 0.806 - y])
    front, back = 0.7815 - x, np.maximum(y - 0.884, 0.7815 - x)
    return np.minimum.reduce([inside, np.maximum(front, y - 0.893), back, 0.812 - x + 0.6 * np.maximum(0, y - 0.9)])


# ---------- the shell ----------

def front_of(p):
    """How far ahead the front of the shell is: beside the instruments it has two steps with switches, those on the right look outwards."""
    y, z = p[:, 1], p[:, 2]
    plain = 0.585 + 0.57 * (y - 0.836)
    steps = np.interp(y, [0.836, 0.8455, 0.8825, 0.8935, 0.929, 0.943], [0.587, 0.5975, 0.6095, 0.6195, 0.6375, 0.6455])
    right = np.maximum(0, z - MIDDLE - 0.168)
    return np.where(y < 0.836, 0.585 + 0.5 * (0.836 - y), mix(plain, steps, smooth(0.16, 0.168, np.abs(z - MIDDLE)))) + 0.36 * right


def recess(p):
    x, y, z = p.T
    top, low = side(x, y, (0.746, 0.9025), (0.6415, 0.9392)), side(x, y, (0.585, 0.8375), (0.715, 0.8065))
    return within(0.002, top, low, np.abs(z - MIDDLE) - 0.1595 - 0.02 * (0.9 - y), 0.3 - x)


def shell_field(p):
    x, y, z = p.T
    front = (front_of(p) - x) / 1.12
    under = 0.8005 - y - 0.12 * (x - 0.6)
    walls = shell_sides(p)
    out = within(0.0055, front, walls)
    out = within(0.006, out, under)
    out = np.maximum(out, within(0.014, walls, under))
    out = within(0.0012, out, (y - gap(x) + 0.0011) / 1.127)
    return within(0.0016, np.maximum(out, x - 0.775), -recess(p))


def unseen_shell(p):
    x, y, z = p.T
    beside = np.abs(z - MIDDLE)
    below = np.maximum(y - 0.8035 + 0.12 * (x - 0.6), 0.63 - x)
    above = np.maximum(gap(x) - 0.0045 - y, 0.656 - x)
    in_beam = np.maximum.reduce([y - 0.853, 0.645 - x, 0.19 - beside])
    behind_dials = np.maximum(0.7335 + 0.328 * (y - 0.845) - x, beside - 0.168)
    return np.minimum.reduce([0.768 - x, below, above, in_beam, behind_dials])


# ---------- from the fields to the net ----------

def looks(p, tri, field):
    """Which way each place looks: as its field says, but beside a round edge large faces count more than small ones, so that they stay flat."""
    a, b, c = (p[tri[:, k]] for k in range(3))
    n = np.cross(b - a, c - a)
    n *= np.linalg.norm(n, axis=1)[:, None] ** 0.5
    out = np.zeros_like(p)
    for k in range(3):
        np.add.at(out, tri[:, k], n)
    true, out = unit(slope(field, p, 0.0008)), unit(out + 1e-12)
    same = (out * true).sum(1)[:, None]
    return np.where(same > 0.4, unit(mix(out, true, smooth(0.95, 0.985, same))), true)


def make(name, field, unseen, low, high, cell, much, little, stuff, others=()):
    p, quads = net(field, low, high, cell, True)
    p = onto(field, p, 3, cell)
    tri = np.concatenate([quads[:, [0, 1, 2]], quads[:, [0, 2, 3]]])
    p, tri = without(unseen, p, tri)
    for number, home in ((much, details), (little, weak)):
        q, t = fewer(p, tri, number)
        q = onto(field, q, 3, cell)
        n = looks(q, t, field)
        for i, (mine, own) in enumerate(others):
            pick = mine(q[t].mean(1), unit(np.cross(q[t[:, 1]] - q[t[:, 0]], q[t[:, 2]] - q[t[:, 0]])))
            home(patch(name + str(i + 2), q, n, t[pick], own))
            t = t[~pick]
        home(patch(name, q, n, t, stuff))


make("skin", skin_field, unseen_skin, (0.585, 0.735, -0.665), (0.9, 0.99, 0.665), 0.0021, 7200, 1500, VINYL, ((lambda p, n: (beam(p) < upper(p)) | (np.abs(p[:, 2]) > 0.632) & (np.abs(n[:, 2]) > 0.7), LOWER),))
make("shell", shell_field, unseen_shell, (0.575, 0.785, 0.085), (0.785, 0.955, 0.54), 0.0015, 2700, 700, PLASTIC)

# A thin joint between the padded part and the block at its end, as the open door shows it
for i, s in enumerate((-1, 1)):
    way = np.linspace(0, 1, 9)[:, None]
    line = mix(np.array([0.69, 0.899, 0.62 * s]), np.array([0.722, 0.929, 0.62 * s]), way)
    p = onto(skin_field, np.concatenate([line + [0, 0, 0.0004], line - [0, 0, 0.0004]]), 6, 0.0021)
    n = unit(slope(skin_field, p, 0.0008))
    k = np.arange(8)
    details(patch(f"seam{i}", p + n * 0.0005, n, np.concatenate([np.stack([k, k + 1, k + 10], 1), np.stack([k, k + 10, k + 9], 1)]), SEAM))
