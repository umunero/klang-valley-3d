# Helpers for models that are written as scripts, see README.md. Everything else in Blender can be used as well: import bpy.
# Metres. x is ahead, y to the left, z up.

from math import cos, degrees, pi, radians, sin

import bpy


def paint(surface, color, name="", **light):
    """What a thing is made of: the name of a surface, see README.md, and a colour 0xrrggbb. pane: glass one can look through.
    glow: 1 is a lamp. night: light of nearby lamps after dark. lit: light that is always on."""
    m = bpy.data.materials.new(f"{surface} {name}".strip())
    m["surface"], m["color"] = surface, color
    for what, much in light.items():
        m[what] = float(much)
    return m


def shape(name, points, faces, paint):
    """points: [(x, y, z), ...], faces: the numbers of their corners, counter-clockwise when seen from the front."""
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(points, [], faces)
    mesh.materials.append(paint)
    ob = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def box(name, x0, x1, y0, y1, z0, z1, paint):
    points = [(x, y, z) for z in (z0, z1) for x, y in ((x0, y0), (x1, y0), (x1, y1), (x0, y1))]
    return shape(name, points, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], paint)


def slab(name, outline, along, paint):
    """An outline [(x, y, z), ...] that is drawn out along (x, y, z). It may have dents. Counter-clockwise when seen from where it goes."""
    n = len(outline)
    points = [*outline, *[tuple(a + b for a, b in zip(p, along)) for p in outline]]
    return shape(name, points, [tuple(reversed(range(n))), tuple(range(n, 2 * n)), *[(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)]], paint)


def pipe(name, points, radius, paint, bend=0.0, sides=8):
    """A pipe along points. bend: how round its corners are."""
    curve = bpy.data.curves.new(name, "CURVE")
    curve.dimensions, curve.bevel_depth, curve.bevel_resolution, curve.use_fill_caps = "3D", radius, max(0, sides // 2 - 2), True
    line = curve.splines.new("POLY")
    way = arc(points, bend) if bend else points
    line.points.add(len(way) - 1)
    for p, q in zip(line.points, way):
        p.co = (*q, 1)
    curve.materials.append(paint)
    ob = bpy.data.objects.new(name, curve)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def arc(points, r):
    """The same line with round corners. The more it turns, the more steps a corner gets."""
    from mathutils import Vector
    way = [Vector(p) for p in points]
    out = [way[0]]
    for a, b, c in zip(way, way[1:], way[2:]):
        k = min(r, (a - b).length * 0.45, (c - b).length * 0.45)
        p, q = b + (a - b).normalized() * k, b + (c - b).normalized() * k
        steps = max(1, round(degrees((b - a).angle(c - b)) / 20))
        out += [p.lerp(b, t).lerp(b.lerp(q, t), t) for t in (i / steps for i in range(steps + 1))]
    return [tuple(p) for p in [*out, way[-1]]]


def soft(ob, angle=40):
    """Blunt edges look round, edges sharper than the angle stay edges."""
    ob["soft"] = float(angle)
    return ob


def rounded(ob, width, steps=2):
    """Takes the edges off."""
    m = ob.modifiers.new("rounded", "BEVEL")
    m.width, m.segments, m.limit_method, m.angle_limit = width, steps, "ANGLE", radians(30)
    return soft(ob)


def thick(ob, much):
    """Gives a thin sheet a back side. A sheet without one can only be seen from the front."""
    m = ob.modifiers.new("thick", "SOLIDIFY")
    m.thickness = much
    return ob


def row(ob, number, x=0.0, y=0.0, z=0.0):
    """The same thing several times, each one farther by x, y, z."""
    m = ob.modifiers.new("row", "ARRAY")
    m.count, m.use_relative_offset, m.use_constant_offset, m.constant_offset_displace = number, False, True, (x, y, z)
    return ob


def details(*obs):
    """Weak devices leave these out."""
    return home_of("details", obs)


def weak(*obs):
    """Only weak devices get these, in place of something heavy among the details."""
    return home_of("weak", obs)


def home_of(name, obs):
    home = bpy.data.collections.get(name)
    if home is None:
        home = bpy.data.collections.new(name)
        bpy.context.scene.collection.children.link(home)
    for ob in obs:
        for c in list(ob.users_collection):
            c.objects.unlink(ob)
        home.objects.link(ob)
    return obs
