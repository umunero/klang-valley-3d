# Runs inside Blender, started by build-models.mjs: makes or opens one model and writes it down for the game.
#   blender --background --python scripts/export-model.py -- <models/name.py or .blend> <result.json> <plain=0,tile=1,...> [picture.png]

import base64
import json
import math
import os
import runpy
import struct
import sys
import traceback

import bpy
from mathutils import Matrix, Vector

sys.dont_write_bytecode = True  # no __pycache__ next to kit.py
SOURCE, RESULT, NAMES, *LOOK = sys.argv[sys.argv.index("--") + 1:]
KINDS = {name: int(number) for name, number in (pair.split("=") for pair in NAMES.split(","))}
SOLID = {"MESH", "CURVE", "SURFACE", "FONT", "META"}


def srgb(v):
    v = min(1.0, max(0.0, v))
    return round(255 * (v * 12.92 if v <= 0.0031308 else 1.055 * v ** (1 / 2.4) - 0.055))


def look_of(material, owner):
    """The colour, the surface and the light of a material, and whether one can look through it."""
    if material is None:
        raise ValueError(f'"{owner}" has a face without a material.')
    word = str(material.get("surface", material.name)).split(".")[0].split()[0].lower()
    pane = word == "pane"
    kind = KINDS["glass"] if pane else int(word) if word.isdigit() else KINDS.get(word)
    if kind is None:
        raise ValueError(f'The material "{material.name}" of "{owner}" has to begin with the name of a surface: pane, {", ".join(KINDS)}.')
    light = {k: round(float(material[k]), 3) for k in ("glow", "night", "lit", "tint") if material.get(k)}
    color = material.get("color")
    if color is None:  # made by hand: the colour that was chosen in Blender
        main = next((n for n in material.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None) if material.node_tree else None
        r, g, b = (main.inputs["Base Color"].default_value if main else material.diffuse_color)[:3]
        color = srgb(r) << 16 | srgb(g) << 8 | srgb(b)
        strength = main.inputs["Emission Strength"].default_value if main else 0
        if strength and "glow" not in light:
            light["glow"] = round(min(1.0, strength), 3)
    return (int(color), kind, json.dumps(light, sort_keys=True)), pane


def in_one_piece(places, normal, round_):
    """Flat and without dents: then the game may cut the face like a cake."""
    if len(places) == 3:
        return True
    if len(places) > 120:
        return False
    middle = sum(places, Vector()) / len(places)
    if not round_ and max(abs((p - middle).dot(normal)) for p in places) > 0.002:
        return False
    cakes = [(places[i - 1] - places[0]).cross(places[i] - places[0]) for i in range(2, len(places))]
    if any(c.dot(normal) < 0.5 * c.length for c in cakes):  # folded: no soft direction would suit both sides of the fold
        return False
    return all((places[i - 1] - places[i - 2]).cross(places[i] - places[i - 1]).dot(normal) > -1e-7 for i in range(len(places)))


def faces_of(ob, matrix):
    mesh = ob.to_mesh()
    if mesh is None or not mesh.polygons:
        ob.to_mesh_clear()
        return
    mesh.transform(matrix)
    if matrix.determinant() < 0:
        mesh.flip_normals()
    if ob.get("soft") is not None:  # kit.soft(): round where the edge is blunt, sharp elsewhere
        mesh.polygons.foreach_set("use_smooth", [True] * len(mesh.polygons))
        mesh.set_sharp_from_angle(angle=math.radians(ob["soft"]))
    mesh.calc_loop_triangles()
    cut = {}
    for t in mesh.loop_triangles:
        cut.setdefault(t.polygon_index, []).append(tuple(t.loops))
    looks, laid = mesh.corner_normals, mesh.uv_layers.get("cloth")  # laid: where each place of a cloth lay when it was still flat, in metres, see kit_cloth.py
    slots = [s.material for s in ob.material_slots] or [None]
    for p in mesh.polygons:
        loops, normal = tuple(p.loop_indices), p.normal.copy()
        round_ = mesh.has_custom_normals or any(looks[i].vector.dot(normal) < 0.9995 for i in loops)
        place = {i: mesh.vertices[mesh.loops[i].vertex_index].co.copy() for i in loops}
        whole = in_one_piece([place[i] for i in loops], normal, round_)
        for part in [loops] if whole else cut.get(p.index, []):
            yield slots[min(p.material_index, len(slots) - 1)], [place[i] for i in part], [looks[i].vector.copy() for i in part] if round_ else None, [tuple(laid.data[i].uv) for i in part] if laid else None
    ob.to_mesh_clear()


def wanted(ob, weak):
    """The collection "details" is not for weak devices, the collection "weak" only for them."""
    homes = {c.name.split(".")[0] for c in ob.users_collection}
    return "details" not in homes if weak else "weak" not in homes


def everything(weak):
    """All faces that can be seen, sorted by the look they have. Blender's z is up, in the game it is y, and z goes to the south."""
    groups, seen = {}, bpy.context.evaluated_depsgraph_get()
    game = lambda v: (v.x, v.z, -v.y)
    for one in seen.object_instances:
        ob = one.object
        if ob.type not in SOLID or not one.show_self or not wanted(ob.original, weak) or (one.parent and not wanted(one.parent.original, weak)):
            continue
        for material, places, looks, laid in faces_of(ob, one.matrix_world.copy()):
            paint, pane = look_of(material, ob.name)
            groups.setdefault((not laid, pane, paint), []).append(([game(p) for p in places], looks and [game(d) for d in looks], laid))
    return groups


def lighten():
    """For weak devices: no rounded edges, coarser curves, and pipes with six sides at most."""
    for ob in bpy.data.objects:
        for m in ob.modifiers:
            if m.type == "BEVEL":
                m.show_viewport = m.show_render = False
            elif m.type == "SUBSURF":
                m.levels = max(0, m.levels - 1)
        if ob.type in {"CURVE", "FONT", "SURFACE"}:
            ob.data.bevel_resolution, ob.data.resolution_u = min(ob.data.bevel_resolution, 1), max(1, ob.data.resolution_u // 2)
    bpy.context.view_layer.update()


def pack(groups):
    if not groups:
        raise ValueError("There is nothing to see in this model.")
    spots = [p for faces in groups.values() for places, *_ in faces for p in places]
    low = [min(p[k] for p in spots) for k in range(3)]
    size = [max(p[k] for p in spots) - low[k] for k in range(3)]
    step = max(0.0005, math.ceil(max(size) / 65535 * 1e6) / 1e6)
    known, points, flat, counts, corners, dirs, paints, parts = {}, [], [], [], [], [], [], []
    # A skin, where every face is round, tells for each point which way it looks, 250 times as fine as a corner does: on what shines one would see the steps
    skin, ways = all(looks for faces in groups.values() for _, looks, _ in faces), []
    triangles = 0
    for (_, pane, paint), faces in sorted(groups.items()):  # cloth comes first: "flat" is only as long as it has points
        if paint not in paints:
            paints.append(paint)
        number = 0
        for places, looks, laid in faces:
            at = [tuple(round((p[k] - low[k]) / step) for k in range(3)) for p in places]
            keep = [i for i in range(len(at)) if at[i] != at[i - 1]]
            at = [(p, tuple(round(v * 4 / step) for v in laid[i]) if laid else None, None) for i, p in enumerate(at)]
            if len(keep) < 3 or area([places[i] for i in keep]) < 1e-7:
                continue
            if looks:
                looks = in_front([at[i][0] for i in keep], {i: tuple(Vector(looks[i]).normalized()) for i in keep})  # where faces were joined, some are too short
            for i in keep:
                if skin:
                    at[i] = (*at[i][:2], tuple(round(v * 8191) * 4 for v in looks[i]))
                if at[i] not in known:
                    known[at[i]] = len(known)
                    points.extend(at[i][0])
                    flat.extend(at[i][1] or ())
                    ways.extend(at[i][2] or ())
                corners.append(known[at[i]])
                if looks and not skin:
                    dirs.extend(max(-127, min(127, round(v * 127))) for v in looks[i])
            counts.append(len(keep) | (128 if looks else 0))
            number += 1
            triangles += len(keep) - 2
        if number:
            parts.append([paints.index(paint), number, int(pane)])
    if len(known) > 65535:
        raise ValueError(f"{len(known)} points are too many, 65,535 are possible.")
    text = lambda form, numbers: base64.b64encode(struct.pack(f"<{len(numbers)}{form}", *numbers)).decode()
    return {
        "size": [round(v, 2) for v in size], "triangles": triangles, "low": [round(v, 5) for v in low], "step": step,
        "paints": [[color, kind, json.loads(light)] for color, kind, light in paints], "parts": parts,
        "points": text("H", points), "counts": text("B", counts), "corners": text("H", corners), "dirs": text("b", dirs), **({"ways": text("h", ways)} if ways else {}), **({"flat": text("h", flat)} if flat else {}),
    }


def in_front(at, looks):
    """No soft direction may look behind its own face, as they do at the end of a thin cord: the light would come from the wrong side."""
    keys, spots = list(looks), [Vector(p) for p in at]
    cakes = [(0, i - 1, i) for i in range(2, len(at))]
    normals = [(c, n.normalized()) for c in cakes if (n := (spots[c[1]] - spots[c[0]]).cross(spots[c[2]] - spots[c[0]])).length > 0]
    for _ in range(3):
        for c, n in normals:
            for i in c:
                way = Vector(looks[keys[i]])
                if (low := way.dot(n)) < 0.02:
                    looks[keys[i]] = tuple((way + n * (0.04 - low)).normalized())
    return looks


def area(p):
    total = Vector()
    for i in range(2, len(p)):
        total += (Vector(p[i - 1]) - Vector(p[0])).cross(Vector(p[i]) - Vector(p[0]))
    return total.length / 2


def picture(path, made, weak):
    """The model from its four sides in one picture, and from a little above, to look at without starting the game."""
    long, high, wide = made["size"]
    middle = Vector((made["low"][0] + long / 2, -made["low"][2] - wide / 2, made["low"][1] + high / 2))
    room = max(math.hypot(long, wide), high * 0.8) * 1.04
    scene, every = bpy.data.scenes.new("look"), bpy.data.collections.new("every side")
    for ob in bpy.context.view_layer.objects:
        if ob.visible_get() and wanted(ob, weak):
            every.objects.link(ob)
            for m in ob.modifiers:
                m.show_render = m.show_viewport
                if m.type == "SUBSURF":
                    m.render_levels = m.levels
    for m in {s.material for ob in bpy.data.objects for s in ob.material_slots if s.material}:
        (color, *_), pane = look_of(m, m.name)
        m.diffuse_color = (*[((color >> k & 255) / 255) ** 2.2 for k in (16, 8, 0)], 0.35 if pane else 1)
    for i in range(4):
        side = bpy.data.objects.new(f"side {i}", None)
        side.instance_type, side.instance_collection = "COLLECTION", every
        side.matrix_world = Matrix.Translation(((i - 1.5) * room, 0, 0)) @ Matrix.Rotation(math.radians(-60 + 90 * i), 4, "Z") @ Matrix.Translation(-middle)
        scene.collection.objects.link(side)
    lens = bpy.data.cameras.new("look")
    lens.type, lens.ortho_scale, lens.clip_end = "ORTHO", room * 4, 1e5
    scene.camera = bpy.data.objects.new("look", lens)
    scene.camera.matrix_world = Matrix.Rotation(math.radians(72), 4, "X") @ Matrix.Translation((0, 0, room * 20))
    scene.collection.objects.link(scene.camera)
    scene.render.engine = "BLENDER_WORKBENCH"
    scene.render.resolution_x, scene.render.resolution_y, scene.render.resolution_percentage = 1600, 520, 100
    scene.view_settings.view_transform, scene.view_settings.exposure = "Standard", 0.8
    shading = scene.display.shading
    shading.light, shading.color_type, shading.show_shadows, shading.show_cavity = "STUDIO", "MATERIAL", True, True
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True, scene=scene.name)
    bpy.data.scenes.remove(scene)
    bpy.data.collections.remove(every)


def main():
    if bpy.app.version < (4, 1):
        raise RuntimeError(f"Blender {bpy.app.version_string} is too old, it has to be 4.1 or newer.")
    if SOURCE.endswith(".blend"):
        bpy.ops.wm.open_mainfile(filepath=os.path.abspath(SOURCE), load_ui=False)
    else:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        sys.path.insert(0, os.path.dirname(os.path.abspath(SOURCE)))
        runpy.run_path(SOURCE, run_name="__main__")
    bpy.context.view_layer.update()
    made = {"blender": bpy.app.version_string}
    for name in ("full", "weak"):
        weak = name == "weak"
        if weak:
            lighten()
        made[name] = pack(everything(weak))
        if LOOK:
            try:
                picture(os.path.abspath(LOOK[0]).replace(".png", "-weak.png" if weak else ".png"), made[name], weak)
            except Exception as err:  # a computer without a graphics chip cannot paint, but the model is fine
                made["no picture"] = str(err)
    return made


try:
    answer = main()
except BaseException as err:
    traceback.print_exc()
    answer = {"error": str(err) or type(err).__name__, "where": traceback.format_exc()}
with open(RESULT, "w", encoding="utf-8") as f:
    json.dump(answer, f)
