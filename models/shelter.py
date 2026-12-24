# The example, see README.md: a small shelter with a curved roof, a back wall of glass, a bench and a lamp. It looks along x.

from kit import box, details, paint, pi, pipe, row, rounded, shape, sin, soft, thick

STEEL = paint("steel", 0xB9BEC2)
ROOF = paint("panel", 0xE8ECEC, night=0.3)
WOOD = paint("paint", 0x9B6B3F, "wood", night=0.2)
GLASS = paint("pane", 0xA9C8D0, glow=0.05)
LAMP = paint("plain", 0xFFF4DC, "lamp", glow=1)

LONG = 4.0  # along y


def high(x):
    """The roof is a wave from the back (x = -0.9) to the front (x = 1.1)."""
    s = (x + 0.9) / 2.0
    return 2.45 + 0.28 * sin(pi * (0.12 + 0.95 * s)) + 0.1 * s


STEPS = 14
wave = [-0.9 + 2.0 * i / STEPS for i in range(STEPS + 1)]
points = [(x, y, high(x)) for x in wave for y in (-LONG / 2, LONG / 2)]
soft(thick(shape("roof", points, [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(STEPS)], ROOF), 0.05))

# Two pipes stand at the back and follow the roof to the front, where another one runs along.
row(pipe("posts", [(-0.6, -1.6, 0), *[(x, -1.6, high(x) - 0.1) for x in (-0.6, -0.1, 0.4, 0.95)]], 0.045, STEEL, bend=0.3), 2, y=3.2)
pipe("edge", [(0.95, -1.9, high(0.95) - 0.09), (0.95, 1.9, high(0.95) - 0.09)], 0.03, STEEL)

# Glass between the posts. One can look through it, so it needs no back side.
shape("back", [(-0.6, -1.5, 0.25), (-0.6, 1.5, 0.25), (-0.6, 1.5, 2.1), (-0.6, -1.5, 2.1)], [(0, 1, 2, 3)], GLASS)

# The bench: boards with round edges.
row(rounded(box("seat", -0.42, -0.3, -1.3, 1.3, 0.42, 0.46, WOOD), 0.012), 3, x=0.14)
box("beam", -0.6, 0.02, -0.03, 0.03, 0.36, 0.42, STEEL)

# Small things that weak devices leave out.
details(
    row(box("feet", -0.68, -0.52, -1.68, -1.52, 0, 0.015, STEEL), 2, y=3.2),
    row(pipe("clamps", [(-0.6, -1.53, 0.5), (-0.6, -1.47, 0.5)], 0.025, STEEL), 2, z=1.3),
    box("lamp", -0.1, 0.1, -1.2, 1.2, high(0) - 0.09, high(0) - 0.06, LAMP),
)
