# Upholstery for the models: cloth that is cut, sewn down along its seams and filled from below. Blender's cloth simulation blows it up
# between the seams, so it gets the small folds that real seats have. See saga-seat.py. Metres.
#
#   pad = Pad(outline, high, foot, roll, seams=[...], rows=[...])     where the cloth lies, as a fine grid
#   cloth = fill(pad, frame)                                          the same grid, filled
#   panels(...), cut(...), piping(...), sheet(...)                    what is seen of it, with far fewer faces
#   simple(cloth, paint)                                              the same for weak devices, with very few

import math

import bpy
import numpy as np
from kit import weak


def soft(a, b, x):
    """0 below a, 1 above b, and smooth between them."""
    t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def curve(points, step=0.004):
    """A smooth line through some places, as places about step apart."""
    p = np.array(points, float)
    q = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    out = [p[0]]
    for i in range(1, len(q) - 2):
        z, a, b, c = q[i - 1:i + 3]
        n = max(2, int(np.linalg.norm(b - a) / step))
        for t in (k / n for k in range(1, n + 1)):
            out.append(0.5 * (2 * a + (b - z) * t + (2 * z - 5 * a + 4 * b - c) * t * t + (3 * a - z - 3 * b + c) * t ** 3))
    return np.array(out)


def table(*points):
    """A number that changes smoothly with another one: (where, how much), ..."""
    c = curve(points, 0.002)
    return lambda x: np.interp(x, c[:, 0], c[:, 1])


def unit(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1), 1e-12)[..., None]


class Pad:
    """The cloth of a cushion that is the same on both sides. Its places are (along, across, up); a frame brings them into the world.

    outline: the right half of what one sees from above, [(along, across), ...]: from the middle of its far end around to the near one.
    start: where it ends there, open, because something hides it. Without it the outline goes on to the middle of the near end.
    high, foot, roll: how high it is at a place, how high its edge is, and how round it goes down to that, as functions of (along, across).
    seams: where it is sewn along its length, as functions of along, the nearest to the middle first.
    rows: where it is sewn across, [(along, seam, seam), ...]: from which seam to which one, None is the middle or the edge. With a fourth number, below 1, it is only a crease, so much of one."""

    def __init__(self, outline, high, foot, roll, seams=(), rows=(), start=None, cell=0.0075, valley=0.006, width=0.009, dent=0.0045):
        self.high, self.seams, self.rows, self.valley, self.width, self.dent, self.open = high, seams, rows, valley, width, dent, start is not None
        right = curve(outline)
        line = np.vstack([right[::-1] * [1, -1], right[1:]])  # from its left end over the far end to its right end
        if start is None:
            line = line[:-1]
            way = unit(np.roll(line, -1, 0) - np.roll(line, 1, 0))
        else:
            way = unit(np.gradient(line, axis=0))
        inner = np.stack([-way[:, 1], way[:, 0]], 1)
        if np.sum((line.mean(0) - line) * inner) < 0:
            inner = -inner
        self.line, self.inner, self.r, self.f = line, inner, roll(line[:, 0], line[:, 1]), foot(line[:, 0], line[:, 1])
        # The edge of the cloth before it is bent down. A corner of the grid lies where that edge has turned by half.
        edge = line - inner * ((math.pi / 2 - 1) * self.r)[:, None]
        turn = np.abs(way[:, 0]) - np.abs(way[:, 1])
        middle = (line[:, 0].max() + line[:, 0].min()) / 2
        corner = lambda far: edge[np.argmin(np.where((edge[:, 1] > 0) & ((edge[:, 0] > middle) == far), np.abs(turn), 9)), 0]
        far, near = corner(True), corner(False) if start is None else start
        side_line = edge[edge[:, 1] > 0]
        side_line = side_line[np.argsort(side_line[:, 0])]
        side = lambda a: np.interp(np.clip(a, near, far), side_line[:, 0], side_line[:, 1])

        # Columns: so many from the middle to each seam and to the edge
        mid = (near + far) / 2
        stops = [0.0, *[float(s(mid)) for s in seams], float(side(mid))]
        many = [max(2, round((b - a) / cell)) for a, b in zip(stops, stops[1:])]
        marks = [(k, i / n) for k, n in enumerate(many) for i in range(n)] + [(len(many) - 1, 1.0)]
        self.middle, self.seam_at = len(marks) - 1, [sum(many[:k + 1]) for k in range(len(seams))]

        def across(mark, a):
            k, t = mark
            low, top = seams[k - 1](a) if k else 0.0, seams[k](a) if k < len(seams) else side(a)
            return low + (top - low) * t

        ends = [self.reach(lambda a: across(q, a), far, 1) for q in marks]
        begins = [start if start is not None else self.reach(lambda a: across(q, a), near, -1) for q in marks]
        knots = [min(begins), *[r[0] for r in rows], max(ends)]
        lines = [max(2, round((b - a) / cell)) for a, b in zip(knots, knots[1:])]
        self.row_at = [sum(lines[:k + 1]) for k in range(len(rows))]
        flat = np.zeros((sum(lines) + 1, len(marks), 2))
        for j, q in enumerate(marks):
            stop = [begins[j], *[r[0] for r in rows], ends[j]]
            a = np.concatenate([p + (e - p) * np.arange(n) / n for p, e, n in zip(stop, stop[1:], lines)] + [[ends[j]]])
            flat[:, j] = np.stack([a, [across(q, v) for v in a]], 1)
        self.flat = np.concatenate([(flat * [1, -1])[:, :0:-1], flat], 1)
        self.place = self.bend(self.flat)

    def reach(self, across, a, way):
        """Where a column meets the edge of the cloth, going on from a."""
        inside = lambda v: self.deep(np.array([[v, across(v)]]))[0] > 1e-5
        last = a
        while inside(a):
            last, a = a, a + way * 0.002
        for _ in range(24):
            half = (a + last) / 2
            last, a = (half, a) if inside(half) else (last, half)
        return last

    def nearest(self, q):
        parts = np.array_split(q, max(1, len(q) // 1500))
        k = np.concatenate([np.argmin(((p[:, None] - self.line[None]) ** 2).sum(2), 1) for p in parts])
        return k, ((q - self.line[k]) * self.inner[k]).sum(1)

    def deep(self, q):
        """How far a place of the flat cloth is from its edge."""
        k, d = self.nearest(q)
        return d + (math.pi / 2 - 1) * self.r[k]

    def bend(self, flat):
        """Lays the flat cloth over the form."""
        q = flat.reshape(-1, 2)
        k, d = self.nearest(q)
        r = self.r[k]
        t = np.clip((d + (math.pi / 2 - 1) * r) / r, 0, math.pi / 2)
        p = q + self.inner[k] * np.where(t < math.pi / 2, r * (1 - np.cos(t)) - d, 0)[:, None]
        top, s = self.high(p[:, 0], p[:, 1]), np.abs(p[:, 1])
        for seam in self.seams:
            top = top - self.valley * np.exp(-(np.abs(s - seam(p[:, 0])) / self.width) ** 1.4)
        for a, lo, hi, *much in self.rows:
            wide = (soft(0, 0.014, s - self.seams[lo](a)) if lo is not None else 1) * (1 - soft(-0.014, 0, s - self.seams[hi](a)) if hi is not None else 1)
            top = top - self.dent * (much[0] if much else 1) * wide * np.exp(-(np.abs(p[:, 0] - a) / self.width) ** 1.3)
        return np.concatenate([p, (self.f[k] + (top - self.f[k]) * np.sin(t))[:, None]], 1).reshape(*flat.shape[:2], 3)

    def sewn(self):
        """Which places are sewn down: the edge and the seams."""
        pin = np.zeros(self.place.shape[:2], bool)
        pin[[0, -1]] = pin[:, [0, -1]] = True
        for c in self.seam_at:
            pin[:, [self.middle - c, self.middle + c]] = True
        for r, (_, lo, hi, *much) in zip(self.row_at, self.rows):
            if much:
                continue
            a, b = 0 if lo is None else self.seam_at[lo], self.seam_at[hi]
            pin[r, self.middle + a:self.middle + b + 1] = pin[r, self.middle - b:self.middle - a + 1] = True
        return pin

    def keep(self, rows, cols):
        """Which rows and columns of the fine grid are enough: about every so many, those at the seams, and more where the edge is round."""
        last, near = len(self.place) - 1, (1, 3)
        stops, marks = [0, *self.row_at, last], [0, *self.seam_at, self.middle]
        half = {k for a, b in zip(marks, marks[1:]) for k in every(a, b, cols)} | {k + d for k in self.seam_at for d in (-2, 2)} | {self.middle - d for d in near}
        lines = {k for a, b in zip(stops, stops[1:]) for k in every(a, b, rows)} | {last - d for d in near} | ({0} if self.open else set(near))
        return sorted(lines), sorted({self.middle + s * k for k in half for s in (-1, 1)})


def every(a, b, step):
    """Whole numbers from a to b, about step apart, with both ends."""
    n = max(1, round((b - a) / step))
    return [round(a + (b - a) * i / n) for i in range(n + 1)]


def grid(m, n, flip=False):
    """The faces of a sheet of m rows with n places each."""
    faces = [(i * n + j, i * n + j + 1, (i + 1) * n + j + 1, (i + 1) * n + j) for i in range(m - 1) for j in range(n - 1)]
    return [f[::-1] for f in faces] if flip else faces


def fill(pad, frame, flip=False, pressure=4.0, extra=0.006, frames=40, stiff=30.0, bend=0.4):
    """Fills it from below. frame: from its places into the world. flip: its rows and columns go around the other way there.
    extra: how much more cloth there is than the form needs, 0.006 is 6 mm for every metre: more makes it rounder and gives it more folds."""
    m, n = pad.place.shape[:2]
    mesh = bpy.data.meshes.new("cloth")
    mesh.from_pydata([tuple(p) for p in frame(pad.place.reshape(-1, 3))], [], grid(m, n, flip))
    ob, scene = bpy.data.objects.new("cloth", mesh), bpy.context.scene
    scene.collection.objects.link(ob)
    ob.vertex_groups.new(name="sewn").add([int(i) for i in np.flatnonzero(pad.sewn().reshape(-1))], 1.0, "REPLACE")
    cloth = ob.modifiers.new("cloth", "CLOTH")
    c = cloth.settings
    c.quality, c.mass, c.air_damping, c.vertex_group_mass = 10, 0.15, 3, "sewn"
    c.tension_stiffness, c.compression_stiffness, c.shear_stiffness, c.bending_stiffness = stiff, stiff, stiff * 0.4, bend
    c.tension_damping, c.compression_damping, c.shear_damping = 10, 10, 10
    c.use_pressure, c.uniform_pressure_force, c.shrink_min, c.effector_weights.gravity = True, pressure, -extra, 0
    cloth.collision_settings.use_collision = False
    cloth.point_cache.frame_start, cloth.point_cache.frame_end = 1, frames
    for f in range(1, frames + 1):
        scene.frame_set(f)
    done = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    out = np.empty(m * n * 3)
    done.vertices.foreach_get("co", out)
    bpy.data.objects.remove(ob)
    scene.frame_set(1)
    return out.reshape(m, n, 3)


def looks(p, flip=False):
    """The direction in which a sheet looks at each of its places."""
    w = np.cross(np.gradient(p, axis=1), np.gradient(p, axis=0))
    return unit(-w if flip else w)


def sheet(name, p, n, paint, flip=False, flat=None):
    """A sheet as an object: its places, and the direction in which it looks at each of them. flat: where they lay on the cloth, (along, across):
    then its weave follows the cloth, also around an edge."""
    m, k = p.shape[:2]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([tuple(v) for v in p.reshape(-1, 3)], [], grid(m, k, flip))
    mesh.materials.append(paint)
    mesh.polygons.foreach_set("use_smooth", [True] * len(mesh.polygons))
    mesh.normals_split_custom_set_from_vertices([tuple(v) for v in n.reshape(-1, 3)])
    if flat is not None:
        corners = np.empty(len(mesh.loops), int)
        mesh.loops.foreach_get("vertex_index", corners)
        mesh.uv_layers.new(name="cloth").data.foreach_set("uv", flat.reshape(-1, 2)[corners][:, ::-1].reshape(-1))
    ob = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def between(p, i, j):
    """Places of a sheet, also between its rows and columns: i and j may be broken numbers."""
    a, b = (np.clip(np.floor(k).astype(int), 0, n - 2) for k, n in zip((i, j), p.shape))
    u, v = (i - a)[..., None], (j - b)[..., None]
    return (p[a, b] * (1 - u) + p[a + 1, b] * u) * (1 - v) + (p[a, b + 1] * (1 - u) + p[a + 1, b + 1] * u) * v


def cut(name, cloth, n, where, lift, u, v, paint, flip=False):
    """A piece that is cut out of a filled cloth and lies on it. where: (along, across), 0 to 1 -> row and column of the cloth, broken numbers.
    lift: how far it stands out there. u, v: which places of the piece are kept. It looks its own way at its edge: so there is a crease at a seam."""
    def at(a, b):
        i, j = where(a, b)
        return between(cloth, i, j) + between(n, i, j) * lift(a, b)[..., None]
    u, v, h = *np.meshgrid(u, v, indexing="ij"), 0.004
    a0, a1, b0, b1 = np.maximum(0, u - h), np.minimum(1, u + h), np.maximum(0, v - h), np.minimum(1, v + h)
    way = np.cross((at(u, b1) - at(u, b0)) / (b1 - b0)[..., None], (at(a1, v) - at(a0, v)) / (a1 - a0)[..., None])
    p, look = at(u, v), unit(-way if flip else way)
    sheet(name, p, look, paint, flip)
    return p, look


def lengths(pad, p):
    """Where each place of a filled pad lies on its cloth when that is measured along the cloth itself: for a pad that is far from flat. Otherwise its weave would be drawn out on what is steep."""
    m, flat = pad.middle, pad.flat
    along, across = (np.concatenate([np.zeros_like(d[:1]), np.cumsum(d, 0)]) for d in (np.linalg.norm(np.diff(p, axis=0), axis=2), np.linalg.norm(np.diff(p, axis=1), axis=2).T))
    across = across.T
    return np.stack([flat[:1, :, 0] + along * np.sign(flat[-1, m, 0] - flat[0, m, 0]), (across - across[:, m:m + 1]) * np.sign(flat[0, -1, 1] - flat[0, 0, 1])], 2)


def panels(name, pad, p, rows, cols, list_, flip=False):
    """Cuts a filled pad into its panels, and keeps only some rows and columns. list_: [(row, row, column, column, paint), ...].
    Each panel looks its own way, also at its edge: so there is a crease at every seam."""
    out = []
    for i, (a, b, c, d, paint) in enumerate(list_):
        n, at = looks(p[a:b + 1, c:d + 1], flip), np.ix_([r - a for r in rows if a <= r <= b], [k - c for k in cols if c <= k <= d])
        out.append(sheet(f"{name} {i}", p[a:b + 1, c:d + 1][at], n[at], paint, flip, pad.flat[a:b + 1, c:d + 1][at]))
    return out


def rim(p, n, rows, cols, closed=False):
    """The edge of a sheet, and where it looks there: from its near left corner over the far end to the near right one, closed: and back again."""
    way = [(r, 0) for r in rows] + [(len(p) - 1, k) for k in cols[1:-1]] + [(r, p.shape[1] - 1) for r in reversed(rows)]
    way += [(0, k) for k in reversed(cols[1:-1])] if closed else []
    return np.array([p[q] for q in way]), np.array([n[q] for q in way])


def piping(name, line, out, r, paint, sides=3, reach=100, lift=0.0, closed=False, calm=0):
    """The round cord that is sewn into a seam: only what stands out of it. line: its places, out: where it stands out at each of them.
    calm: how often that is smoothed, where a cloth turns away so quickly that the cord would be twisted."""
    # A cord cannot bend more sharply than it is thick, or it would fold over itself: no places closer than that, and its corners are eased
    keep = [0]
    for k in range(1, len(line)):
        if np.linalg.norm(line[k] - line[keep[-1]]) > 2.4 * r:
            keep.append(k)
    if not closed and keep[-1] != len(line) - 1:
        keep[-1 if len(keep) > 2 else len(keep):] = [len(line) - 1]
    line, out = line[keep], unit(out[keep])
    for _ in range(3):
        before, after = np.roll(line, 1, 0), np.roll(line, -1, 0)
        bend = np.clip(1.6 * (1 - (unit(line - before) * unit(after - line)).sum(1)), 0, 0.5)[:, None]
        if not closed:
            bend[[0, -1]] = 0
        line, out = line * (1 - bend) + (before + after) / 2 * bend, unit(out * (1 - bend) + (np.roll(out, 1, 0) + np.roll(out, -1, 0)) / 2 * bend)
    for _ in range(calm):
        out = unit(out + 0.5 * (np.roll(out, 1, 0) + np.roll(out, -1, 0)))
    way = unit(np.roll(line, -1, 0) - np.roll(line, 1, 0)) if closed else unit(np.gradient(line, axis=0))
    out = unit(out - way * (out * way).sum(1)[:, None])
    side = np.cross(way, out)
    dirs = [out * math.cos(t) + side * math.sin(t) for t in (math.radians(reach * (2 * k / sides - 1)) for k in range(sides + 1))]
    n = np.stack(dirs, 1)
    p = (line + out * lift)[:, None] + n * r
    if closed:
        p, n = np.concatenate([p, p[:1]]), np.concatenate([n, n[:1]])
    return sheet(name, p, n, paint, flip=bool(np.dot(np.cross(p[0, 1] - p[0, 0], p[1, 0] - p[0, 0]), n[0, 0]) < 0))


def simple(p, paint, flip=False, many=(9, 9)):
    """A filled cloth with very few faces and without seams, for weak devices."""
    at = np.ix_(every(0, p.shape[0] - 1, (p.shape[0] - 1) / many[0]), every(0, p.shape[1] - 1, (p.shape[1] - 1) / many[1]))
    return weak(sheet("simple", p[at], looks(p, flip)[at], paint, flip))
