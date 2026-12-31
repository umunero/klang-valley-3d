# Helpers for round shapes that grow into each other: a head, a hand, a body in its clothes. See README.md.
# Such a shape is a field: a function that says for many places at once how far they are from the skin, below 0 inside.
# `skin` lays a net where the field is 0, lets Blender take faces away until so many are left, and puts the rest back on the skin.
# Where the net has to follow lines, as in a face, one lays it with `hits` and thins out the rest with `fewer`.
# Places are lists of numbers [n, 3], in the directions of the game: x ahead, y up, z to the right.

import bpy
import numpy as np
from kit_cloth import unit


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def mix(a, b, t):
    return a + (b - a) * t


# ---------- fields ----------

def ball(p, at, r, turn=None):
    """A ball, or with three radii an egg. turn: three directions, along which the radii are measured."""
    q, r = p - np.asarray(at, float), np.broadcast_to(np.asarray(r, float), 3)
    if turn is not None:
        q = q @ np.asarray(turn, float).T
    k = np.linalg.norm(q / r, axis=1)
    return k * (k - 1) / np.maximum(1e-6, np.linalg.norm(q / r ** 2, axis=1))


def limb(p, line, r, fine=5):
    """A round tube through places, with a radius at each."""
    line, r = bend(np.asarray(line, float), fine), bend(np.asarray(r, float)[:, None], fine)[:, 0]
    out = np.full(len(p), np.inf)
    for a, b, ra, rb in zip(line, line[1:], r, r[1:]):
        w = b - a
        t = np.clip((p - a) @ w / (w @ w), 0, 1)
        out = np.minimum(out, np.linalg.norm(p - a - t[:, None] * w, axis=1) - mix(ra, rb, t))
    return out


def tube(p, line, r, side=(0, 0, 1), fine=5):
    """A tube through places that is as thick as told in front, behind and beside: r is [(front, behind, beside), ...]. side: which way beside is, front is a quarter turn from it. No part of the tube may run that way."""
    line, r, side = bend(np.asarray(line, float), fine), bend(np.asarray(r, float), fine), unit(np.asarray(side, float))
    best, at = np.full(len(p), np.inf), np.zeros((len(p), 2))
    for i in range(len(line) - 1):
        a, w = line[i], line[i + 1] - line[i]
        t = np.clip((p - a) @ w / (w @ w), 0, 1)
        d = np.linalg.norm(p - a - t[:, None] * w, axis=1)
        near = d < best
        best[near], at[near, 0], at[near, 1] = d[near], i, t[near]
    out = np.empty(len(p))
    for i in range(len(line) - 1):
        k = at[:, 0] == i
        if not k.any():
            continue
        a, w, t = line[i], line[i + 1] - line[i], at[k, 1:]
        ahead = unit(np.cross(side, w))
        q, m = p[k] - a - t * w, mix(r[i], r[i + 1], t)
        u, v, rest = q @ ahead, q @ side, q @ unit(w)
        ru, rv = np.where(u > 0, m[:, 0], m[:, 1]), m[:, 2]
        far = np.sqrt((u / ru) ** 2 + (v / rv) ** 2 + (rest / np.minimum(ru, rv)) ** 2)
        grow = np.sqrt((u / ru ** 2) ** 2 + (v / rv ** 2) ** 2 + (rest / np.minimum(ru, rv) ** 2) ** 2)
        out[k] = far * (far - 1) / np.maximum(1e-6, grow)
    return out


def bend(points, fine):
    """The same line, round at its places."""
    if len(points) < 3:
        return points
    ends = np.concatenate([[2 * points[0] - points[1]], points, [2 * points[-1] - points[-2]]])
    out = []
    for i in range(1, len(ends) - 2):
        a, b, c, d = ends[i - 1:i + 3]
        for t in np.arange(fine) / fine:
            out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array([*out, points[-1]])


def join(k, *fields):
    """Grown together, k: how round the corner between them is."""
    out = fields[0]
    for f in fields[1:]:
        if k <= 0:
            out = np.minimum(out, f)
            continue
        h = np.clip(0.5 + 0.5 * (f - out) / k, 0, 1)
        out = mix(f, out, h) - k * h * (1 - h)
    return out


def cut(a, b, k=0.0):
    """a without b."""
    return -join(k, -a, b)


# ---------- from a field to a skin ----------

def swift(field, low, n, cell, block=10):
    """The field at all places of a grid. Far from the skin only the middle of each block is looked at: that saves nine tenths of the work, but the field has to be a true distance, or at most half as much again."""
    out = np.empty(tuple(n), np.float32)
    starts = np.stack(np.meshgrid(*[np.arange(0, k, block) for k in n], indexing="ij"), -1).reshape(-1, 3)
    size = np.minimum(starts + block, n) - starts
    middle = field(low + (starts + (size - 1) / 2) * cell)
    near = np.abs(middle) < np.linalg.norm(size, axis=1) / 2 * cell * 1.6
    for (i, j, k), (a, b, c), much in zip(starts[~near], size[~near], middle[~near]):
        out[i:i + a, j:j + b, k:k + c] = much
    for part in np.array_split(np.flatnonzero(near), max(1, near.sum() // 300)):
        inside = [np.stack(np.meshgrid(*[np.arange(s, s + d) for s, d in zip(starts[q], size[q])], indexing="ij"), -1).reshape(-1, 3) for q in part]
        at = np.concatenate(inside)
        out[tuple(at.T)] = field(low + at * cell)
    return out


def net(field, low, high, cell, quick=False):
    """The places and the corners of the faces of a net where the field is 0. quick: see swift()."""
    low, high = np.asarray(low, float), np.asarray(high, float)
    n = np.ceil((high - low) / cell).astype(int) + 1
    if quick:
        f = swift(field, low, n, cell)
    else:
        axes = [low[k] + np.arange(n[k]) * cell for k in range(3)]
        grid = np.stack(np.meshgrid(*axes, indexing="ij"), -1).reshape(-1, 3)
        f = np.concatenate([field(part) for part in np.array_split(grid, max(1, len(grid) // 400000))]).reshape(n)
    inside = f < 0
    total, count = np.zeros((*(n - 1), 3), np.float32 if quick else float), np.zeros(n - 1, np.float32 if quick else float)
    crossed = []
    for k in range(3):
        a, b = [slice(None)] * 3, [slice(None)] * 3
        a[k], b[k] = slice(0, -1), slice(1, None)
        fa, fb = f[tuple(a)], f[tuple(b)]
        spots = np.argwhere(inside[tuple(a)] != inside[tuple(b)])
        t = fa[tuple(spots.T)] / (fa[tuple(spots.T)] - fb[tuple(spots.T)])
        p = spots.astype(float)
        p[:, k] += t
        others = [i for i in range(3) if i != k]
        for da in (0, 1):
            for db in (0, 1):
                c = spots.copy()
                c[:, others[0]] -= da
                c[:, others[1]] -= db
                ok = ((c >= 0) & (c < n - 1)).all(1)
                np.add.at(total, tuple(c[ok].T), p[ok])
                np.add.at(count, tuple(c[ok].T), 1)
        crossed.append((k, spots, inside[tuple(a)][tuple(spots.T)]))
    cells = np.argwhere(count > 0)
    number = np.full(n - 1, -1)
    number[tuple(cells.T)] = np.arange(len(cells))
    places = low + total[tuple(cells.T)] / count[tuple(cells.T)][:, None] * cell
    faces = []
    for k, spots, start in crossed:
        u, v = (k + 1) % 3, (k + 2) % 3
        ring = []
        for du, dv in ((0, 0), (1, 0), (1, 1), (0, 1)):
            c = spots.copy()
            c[:, u] -= du
            c[:, v] -= dv
            ring.append(c)
        ok = np.all([((c >= 0) & (c < n - 1)).all(1) for c in ring], 0)
        quad = np.stack([number[tuple(c[ok].T)] for c in ring], 1)
        quad[~start[ok]] = quad[~start[ok]][:, ::-1]
        faces.append(quad)
    return places, np.concatenate(faces)


def slope(field, p, h=0.0006):
    """Which way a skin looks: where its field grows quickest."""
    return np.stack([field(p + d) - field(p - d) for d in np.eye(3) * h], 1) / (2 * h)


def onto(field, p, steps=3, most=0.004):
    """Puts places back on the skin."""
    for _ in range(steps):
        g = slope(field, p)
        d = field(p)[:, None] * g / np.maximum(0.2, (g * g).sum(1))[:, None]
        far = np.linalg.norm(d, axis=1)[:, None]
        p = p - d * np.minimum(1, most / np.maximum(1e-9, far))
    return p


GAME = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]], float)  # the places of the game in the directions of Blender are p @ GAME


def fewer(p, tri, much, dear=None):
    """Takes triangles away until so many are left. dear: a number for each place: 1 where all of them stay, above 0 where more of them stay than elsewhere."""
    mesh = bpy.data.meshes.new("net")
    mesh.from_pydata([tuple(v) for v in p], [], [tuple(int(i) for i in t) for t in tri])
    ob = bpy.data.objects.new("net", mesh)
    bpy.context.scene.collection.objects.link(ob)
    m = ob.modifiers.new("fewer", "DECIMATE")
    m.ratio, m.use_collapse_triangulate = min(1.0, much / sum(len(t) - 2 for t in tri)), True
    if dear is not None:
        group, much = ob.vertex_groups.new(name="dear"), np.round(np.clip(dear, 0, 1) * 20) / 20
        for v in np.unique(much):
            group.add([int(i) for i in np.flatnonzero(much == v)], 1.0 if v > 0.99 else float(v) * 0.06, "REPLACE")
        m.vertex_group, m.invert_vertex_group, m.vertex_group_factor = "dear", True, 1.0
    done = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(ob)
    bpy.data.meshes.remove(mesh)
    done.calc_loop_triangles()
    p, tri = np.array([v.co for v in done.vertices]), np.array([tuple(t.vertices) for t in done.loop_triangles])
    bpy.data.meshes.remove(done)
    return p, tri


def without(field, p, tri):
    """What is not inside a field."""
    tri = tri[~((field(p) < 0)[tri].all(1))]
    used, tri = np.unique(tri, return_inverse=True)
    return p[used], tri.reshape(-1, 3)


def skin(name, field, low, high, cell, faces, paint, put=None, hidden=None, dear=None):
    """An object where the field is 0, with about so many triangles. hidden: a field, what is inside it is left out.
    dear: a function of places, see fewer(). put: what makes the object, if not patch()."""
    places, quads = net(field, low, high, cell)
    places = onto(field, places, 2, cell)
    p, tri = fewer(places, quads, faces, None if dear is None else dear(places))
    p = onto(field, p, 3, cell)
    if hidden is not None:
        p, tri = without(hidden, p, tri)
    return (put or patch)(name, p, slope(field, p), tri, paint)


def hits(field, start, way, far, step=0.0015):
    """Where lines from inside a shape leave it for the last time: start and way are [.., 3], far: how long they are."""
    shape, start, way = start.shape, start.reshape(-1, 3), unit(way.reshape(-1, 3))
    out = np.full(len(start), 0.0)
    high = np.full(len(start), far)
    todo = np.arange(len(start))
    for t in np.arange(far, 0, -step):
        inside = field(start[todo] + way[todo] * t) < 0
        out[todo[inside]], high[todo[inside]] = t, t + step
        todo = todo[~inside]
        if not len(todo):
            break
    for _ in range(12):
        t = (out + high) / 2
        inside = field(start + way * t[:, None]) < 0
        out, high = np.where(inside, t, out), np.where(inside, high, t)
    return (start + way * out[:, None]).reshape(shape)


def patch(name, p, look, tri, paint, laid=None):
    """An object from places of the game, the way each looks, and the corners of its triangles. laid: where the places lie on a cloth or a belt, across and along it, in metres."""
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([tuple(v) for v in p @ GAME], [], [tuple(int(i) for i in t) for t in tri])
    mesh.materials.append(paint)
    mesh.polygons.foreach_set("use_smooth", [True] * len(mesh.polygons))
    mesh.normals_split_custom_set_from_vertices([tuple(v) for v in unit(look) @ GAME])
    if laid is not None:
        corners = np.empty(len(mesh.loops), int)
        mesh.loops.foreach_get("vertex_index", corners)
        mesh.uv_layers.new(name="cloth").data.foreach_set("uv", laid[corners].reshape(-1))
    ob = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(ob)
    return ob
