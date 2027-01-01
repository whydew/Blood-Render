"""The gnome of gnome.blood made from an empty scene with Blender's own tools. Not Blood: it runs inside Blender, and
unchanged inside Bloodclay, which is a Blender.

blender -b --factory-startup -P gnome.py -- OUTDIR LOOKS HEIGHT [gpu]

Same measures (centimetres: x to his left, y behind him, z up), colours, locks, hairs per lock, studio light, film curve
and cameras. What Blender offers for a shape is used for it: voxel remesh and booleans for the head, the screw modifier
for the tunic, bevelled curves for limbs, hat and trims, a Curves object for the hairs. He is modelled in his waving
pose and has no bones. Prints one line of JSON with the time of each step.
"""
import json
import math
import sys
import time
from math import cos, exp, pi, sin, sqrt, tau

import bpy
import numpy as np
from mathutils import Matrix, Vector

outdir, looks, high, *more = sys.argv[sys.argv.index("--") + 1:]
looks, high = int(looks), int(high)
t0 = time.perf_counter()
for o in list(bpy.data.objects):
    bpy.data.objects.remove(o)
scene, ops = bpy.context.scene, bpy.ops
made, mats, steps, last = [], {}, {}, [t0]


def step(name):
    now = time.perf_counter()
    steps[name], last[0] = round(now - last[0], 2), now


def light(c):
    return [(v / 255 / 12.92 if v <= 10 else ((v / 255 + 0.055) / 1.055) ** 2.4) for v in c]


def stuff(name, color, rough, **more):
    m = mats[name] = bpy.data.materials.new(name)
    b = m.node_tree.nodes["Principled BSDF"]
    for k, v in {"Base Color": [*light(color), 1], "Roughness": rough, **{k.replace("_", " "): v for k, v in more.items()}}.items():
        b.inputs[k].default_value = v
    return m.node_tree, b


stuff("red", (178, 30, 28), 0.82, Sheen_Weight=0.1)
stuff("blue", (44, 84, 140), 0.82, Sheen_Weight=0.1)
stuff("cream", (226, 208, 170), 0.82, Sheen_Weight=0.1)
stuff("trousers", (110, 86, 62), 0.82, Sheen_Weight=0.1)
stuff("beard", (236, 231, 221), 0.82)
stuff("boots", (84, 50, 30), 0.46)
stuff("leather", (44, 27, 18), 0.46)
stuff("gold", (226, 176, 84), 0.3, Metallic=1)
tree, b = stuff("skin", (236, 186, 156), 0.5, Subsurface_Weight=1, Subsurface_Scale=0.25, Subsurface_Radius=(0.37, 0.14, 0.07))
a = tree.nodes.new("ShaderNodeVertexColor")
a.layer_name = "blush"
mix = tree.nodes.new("ShaderNodeMix")
mix.data_type = "RGBA"
mix.inputs[6].default_value, mix.inputs[7].default_value = [*light((236, 186, 156)), 1], [*light((224, 124, 102)), 1]
tree.links.new(a.outputs[0], mix.inputs[0])
tree.links.new(mix.outputs[2], b.inputs["Base Color"])
stuff("white", (215, 200, 190), 0.1)
stuff("iris", (74, 46, 28), 0.1)
stuff("pupil", (5, 4, 4), 0.1)
hair = mats["hair"] = bpy.data.materials.new("hair")
n = hair.node_tree.nodes
n.clear()
h = n.new("ShaderNodeBsdfHairPrincipled")
h.parametrization = "COLOR"
h.inputs["Color"].default_value = (0.80, 0.76, 0.69, 1)
hair.node_tree.links.new(h.outputs[0], n.new("ShaderNodeOutputMaterial").inputs[0])


def keep(o, mat):
    o.data.materials.clear()
    o.data.materials.append(mats[mat])
    made.append(o)
    return o


def ball(at, size, mat=None, turn=0, segments=48, shape=None):
    ops.mesh.primitive_uv_sphere_add(segments=segments, ring_count=segments // 2, radius=1)
    o = bpy.context.object
    if shape:
        for v in o.data.vertices:
            v.co = shape(v.co.copy())
    o.matrix_world = Matrix.Translation(at) @ Matrix.Rotation(math.radians(turn), 4, "Z") @ Matrix.Diagonal((*size, 1))
    ops.object.shade_smooth()
    return keep(o, mat) if mat else o


def apply(o):
    bpy.context.view_layer.objects.active = o
    for m in list(o.modifiers):
        ops.object.modifier_apply(modifier=m.name)


def join(parts):
    ops.object.select_all(action="DESELECT")
    for o in parts:
        o.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    ops.object.convert(target="MESH")
    ops.object.join()
    ops.object.transform_apply(location=True, rotation=True, scale=True)
    return bpy.context.object


def remesh(o, size, smooth):
    m = o.modifiers.new("one", "REMESH")
    m.mode, m.voxel_size, m.use_smooth_shade = "VOXEL", size, True
    m = o.modifiers.new("melt", "SMOOTH")
    m.factor, m.iterations = 0.5, smooth
    apply(o)


def strands(lines, mat, sides=8, cyclic=False, smooth=6, extrude=0.0, bevel=1.0):
    """Each line is a list of (point, radius), drawn as one curve with a round bevel."""
    c = bpy.data.curves.new("c", "CURVE")
    c.dimensions, c.bevel_depth, c.bevel_resolution, c.extrude, c.use_fill_caps = "3D", bevel, sides, extrude, not cyclic
    c.twist_mode = "Z_UP" if extrude else "MINIMUM"
    for line in lines:
        sp = c.splines.new("NURBS" if smooth else "POLY")
        sp.points.add(len(line) - 1)
        for p, (q, r) in zip(sp.points, line):
            p.co, p.radius = (*q, 1), r
        sp.use_cyclic_u, sp.use_smooth = cyclic, True
        if smooth:
            sp.order_u, sp.use_endpoint_u, sp.resolution_u = 4, not cyclic, smooth
    o = bpy.data.objects.new("c", c)
    bpy.context.collection.objects.link(o)
    return keep(o, mat)


def through(pts, n):
    """Catmull-Rom points."""
    p = np.asarray(pts, float)
    p = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    t = np.linspace(0, len(p) - 3, n)
    k = np.minimum(t.astype(int), len(p) - 4)
    f = (t - k)[:, None]
    a, b, c, d = p[k], p[k + 1], p[k + 2], p[k + 3]
    return 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3)


def capped(path, r, tip=0.0):
    """Radii along a path that close it roundly at the end."""
    k = np.linspace(0, 1, len(path))
    return [(Vector(p), (r + (tip - r) * t) * sqrt(max(1e-4, 1 - max(0, (t - 0.72) / 0.28) ** 2))) for p, t in zip(path, k)]


step("start")

# head: eggs in one object, sockets cut out, then a voxel remesh melts them into one skin
parts = [ball((0, 0, 20), (4.1, 3.85, 4.4), segments=96), ball((0, -4.45, 19.2), (1.32, 1.3, 1.2)), ball((0, -3.7, 20.3), (0.6, 0.6, 0.8))]
for g in (1, -1):
    parts += [ball((g * 2.2, -3.0, 18.75), (1.35, 1.2, 1.15)), ball((g * 1.55, -3.3, 21.3), (1.2, 0.5, 0.45))]
head = join(parts)
remesh(head, 0.09, 0)
for g in (1, -1):
    cut = ball((g * 1.5, -4.3, 20.35), (0.88, 0.78, 0.76))
    m = head.modifiers.new("socket", "BOOLEAN")
    m.operation, m.object, m.solver = "DIFFERENCE", cut, "EXACT"
    apply(head)
    bpy.data.objects.remove(cut)
lids = [ball((g * 1.5, -3.5, 20.95), (0.77, 0.7, 0.7)) for g in (1, -1)]
ears = []
for g in (1, -1):
    def ear(q):
        up = max(0, q.z)
        dent = 0.42 * exp(-(q.x ** 2 + q.z ** 2) / 0.55 ** 2) if q.y < 0 else 0
        return Vector((q.x * (1 - 0.6 * up) + 0.8 * up * up, q.y * 0.42 + dent, q.z * (1.8 if q.z > 0 else 1.15)))
    ears.append(ball((g * 4.4, 0.1, 19.6), (g, 1, 1), None, g * -28, shape=ear))
head = join([head, *lids, *ears])
remesh(head, 0.09, 12)
keep(head, "skin")
for g in (1, -1):
    c, r = Vector((g * 1.5, -3.55, 20.4)), 0.6
    ball(c, (r, r, r), "white")
    for name, wide, out in (("iris", 0.4375, 0.006), ("pupil", 0.16, 0.012)):
        a = math.asin(wide / r)
        ball(c, (1, 1, 1), name, segments=32, shape=lambda q: (r + out) * Vector((sin(a * (q.z + 1) / 2) * q.x / max(1e-6, math.hypot(q.x, q.y)), -cos(a * (q.z + 1) / 2), sin(a * (q.z + 1) / 2) * q.y / max(1e-6, math.hypot(q.x, q.y)))))
headed = list(made)
step("head")

# legs, boots and soles
for g in (1, -1):
    strands([[(p, 2.2) for p in through([(g * 2.7, 0.2, 8), (g * 2.95, 0.1, 6.2), (g * 3.05, 0.25, 5.1)], 12)]], "trousers")
    boot = join([ball((g * 3.15, 0.7, 1.6), (1.7, 1.6, 1.65)), ball((g * 3.3, -1.3, 1.8), (1.9, 1.8, 1.8)), ball((g * 3.65, -3.3, 1.55), (1.95, 1.65, 1.6)), ball((g * 3.47, -2.3, 1.7), (1.9, 1.7, 1.65)), ball((g * 3.15, 0.5, 2.9), (1.95, 1.9, 2.2))])
    remesh(boot, 0.14, 14)
    for v in boot.data.vertices:
        v.co.z = max(0.05, v.co.z)
    keep(boot, "boots")
    strands([[(p, 1.9 + 0.4 * i / 7) for i, p in enumerate(through([(g * 3.13, 0.42, 2.6), (g * 3.1, 0.3, 3.8), (g * 3.05, 0.25, 5)], 8))]], "boots")
    strands([[((g * 3.05 + 2.2 * cos(k / 24 * tau), 0.25 + 2.2 * sin(k / 24 * tau), 5), 0.52) for k in range(24)]], "boots", 6, True)
    ball((g * 3.4, -1.35, 0.32), (1, 1, 1), "leather", g * 7, 56, lambda q: Vector((q.x * 2.05 * (1 - 0.06 * q.y), q.y * 3.1 if abs(q.y) < 0.6 else math.copysign(1.86 + (abs(q.y) - 0.6) * 2.9, q.y), min(1, max(-1, q.z * 3)) * 0.32)))
step("legs")

# tunic: half an outline, turned by the screw modifier, its hem then pushed into folds
line = through([(0.5, 0, 6.6), (5.4, 0, 6), (6.0, 0, 6.2), (6.05, 0, 7.6), (5.75, 0, 9), (5.5, 0, 10.4), (5.05, 0, 12.6), (4.5, 0, 14.6), (3.5, 0, 16.6), (2, 0, 17.9)], 50)
me = bpy.data.meshes.new("tunic")
me.from_pydata([tuple(p) for p in line], [(i, i + 1) for i in range(49)], [])
tunic = bpy.data.objects.new("tunic", me)
bpy.context.collection.objects.link(tunic)
m = tunic.modifiers.new("turn", "SCREW")
m.steps = m.render_steps = 160
m.use_merge_vertices = m.use_normal_calculate = m.use_smooth_shade = True
apply(tunic)
fold = lambda a: cos(a * 11 + 0.8 * sin(a * 3))
for v in tunic.data.vertices:
    r, a = math.hypot(v.co.x, v.co.y), math.atan2(v.co.y, v.co.x)
    t = min(1, max(0, (10 - v.co.z) / 3.5)) * min(1, r / 5)
    r *= 1 + 0.045 * t * t * (3 - 2 * t) * fold(a)
    v.co.x, v.co.y = r * 1.08 * cos(a), r * sin(a)
keep(tunic, "blue")
ring = lambda x, y, z, n, r, wave=0: [((x * (1 + wave * fold(k / n * tau)) * cos(k / n * tau), y * (1 + wave * fold(k / n * tau)) * sin(k / n * tau), z), r) for k in range(n)]
strands([ring(6.5, 6.05, 6.2, 132, 0.55, 0.04)], "cream", 8, True, 2)
strands([ring(6.0, 5.55, 10.2, 64, 1)], "leather", 4, True, 3, 0.4, 0.3)
b = 0.23
strands([[((x, -5.9, z), 1) for x, z in ((-1.15, 9.3), (1.15, 9.3), (1.15, 11.1), (-1.15, 11.1))]], "gold", 4, True, 0, 0, b)
strands([[((0, -5.95, 10.2), 1), ((1.1, -5.9, 10.2), 1)]], "gold", 4, False, 0, 0, b)
step("clothes")


# arms and hands
def arm(pts):
    path = through(pts, 26)
    strands([[(Vector(p), 1.95 - 0.35 * i / 25) for i, p in enumerate(path)]], "blue")
    d, end = Vector(path[-1] - path[-3]).normalized(), Vector(path[-1])
    strands([[(end - 0.95 * d, 1.5), (end - 0.75 * d, 1.85), (end + 0.55 * d, 1.85), (end + 0.75 * d, 1.5)]], "cream", 8, smooth=0)


def joined(palm, fingers):
    """Palm and fingers as one skin."""
    c = bpy.data.curves.new("f", "CURVE")
    c.dimensions, c.bevel_depth, c.bevel_resolution, c.use_fill_caps = "3D", 1, 6, True
    for pts, r in fingers:
        line = capped(through(pts, 16), r, r * 0.9)
        sp = c.splines.new("POLY")
        sp.points.add(15)
        for p, (q, w) in zip(sp.points, line):
            p.co, p.radius = (*q, 1), w
    o = bpy.data.objects.new("f", c)
    bpy.context.collection.objects.link(o)
    o = join([palm, o])
    remesh(o, 0.07, 6)
    keep(o, "skin")


arm([(4.0, 0.2, 15.2), (6.6, 0.2, 13.6), (7.6, -1.2, 12.0), (6.5, -4.2, 10.9)])
joined(ball((5.9, -5.3, 10.6), (1.15, 1.2, 1.25), None, 35), [([(5.8, -5.6, z), (4.6, -6.35, z - 0.05), (3.4, -6.45, z - 0.1)], 0.45) for z in (11.5, 10.85, 10.2, 9.55)])
arm([(-4.0, 0.2, 15.2), (-7.0, 0.2, 14.3), (-8.6, 0.0, 16.0), (-8.9, -0.1, 18.4)])
wave = [([(-8.3, -0.3, 19.9), (-7.3, -0.5, 20.5), (-6.8, -0.6, 21.4)], 0.48)]
for i in range(4):
    k, long = i - 1.5, 1.9 if i in (0, 3) else 2.3
    wave.append(([(-9.15 + k * 0.62, -0.2, 20.9), (-9.15 + k * 0.78, -0.3, 21.4 + long * 0.4), (-9.15 + k * 0.95, -0.4, 21.2 + long)], 0.45))
joined(ball((-9.1, -0.2, 20.1), (1.3, 0.8, 1.5)), wave)
step("arms")

# hat: one thick curve that swells and shrinks
before = len(made)
spine = []
way = lambda t: Vector((4.3 * t ** 3, 1.3 * t * t, 22 + 11.6 * t - 2.9 * t ** 4))
for i in range(121):
    t = i / 120
    f = exp(-((t - 0.5) / 0.27) ** 2) * cos(t * 22 * pi)
    r = 4.25 * (1 - 0.985 * t) ** 0.92 * (1 + 0.1 * sin(t * pi)) * (1 + 0.03 * f) + 0.12
    spine.append((way(t), r * (sqrt(max(0.02, 1 - ((t - 0.97) / 0.03) ** 2)) if t > 0.97 else 1)))
strands([spine], "red", 24, smooth=0)
strands([ring(4.25, 4.15, 22.05, 48, 0.68)], "red", 10, True, 3)
step("hat")

# the locks of gnome.blood: the same paths and as many, other chance
rnd = np.random.default_rng(3)
locks = []


def lock(pts, thick, wave):
    p, t, turn = through(pts, 12), np.linspace(0, 1, 12), rnd.random() * tau
    p[:, 0] += np.sin(t * 7.5 + turn) * wave * t
    p[:, 1] += np.cos(t * 6 + turn * 2) * wave * t * 0.5
    locks.append((p, thick))


for i in range(460):
    a = (rnd.random() * 2 - 1) * 1.85
    side, row, r1, r2, b = abs(a) / 1.85, i / 460, rnd.random(), rnd.random(), a * 0.62
    x, y, z = 3.75 * sin(a), -3.7 * cos(a) + 0.1, 16.6 + 1.5 * row + 2.9 * side ** 3
    wide, low = 5 + 0.9 * row, 8.9 + 3.7 * (row * 0.75 + 0.25 * r1) + 4.3 * side ** 1.5
    tip = np.array((wide * 0.82 * sin(b) + (r2 - 0.5) * 0.7, -(wide + 0.9) * cos(b), low))
    puff = np.array((x * 1.27, y * 1.3 - 0.25, z - 1.3))
    lock([(x, y, z), puff, puff + (tip - puff) * 0.52 + 0.5 * np.array((sin(b), -cos(b), 0)), tip], 0.42 + 0.14 * r2, 0.28)
for i in range(230):
    a, r, q = 1.75 + 2.78 * rnd.random(), rnd.random(), rnd.random()
    lock([(f * sin(a), 0.1 - f * cos(a), z) for f, z in ((3.6, 22.2), (4.3 + 0.3 * r, 20.4), (4.5 + 0.4 * r, 18.3), (4.6 + 0.7 * r, 15.9 - 1.9 * q))], 0.5 + 0.12 * r, 0.25)
for i in range(150):
    a, r, row = (rnd.random() * 2 - 1) * 0.95, rnd.random(), i / 150
    z, b = 17 + 1.5 * row, 0.7 * a
    lock([(3.4 * sin(a), -3.6 * cos(a), z), (4.6 * sin(a), -5.1 * cos(a), z - 1.1), (5 * sin(b), -5.9 * cos(b), 13.9 + 0.8 * row), (4.3 * sin(b) + r - 0.5, -6.2 * cos(b), 10.4 + 2.2 * r)], 0.42 + 0.12 * r, 0.28)
for i in range(34):
    g, k, r = 1 - i % 2 * 2, i // 2 / 16, rnd.random()
    lock([(g * (0.1 + 0.5 * k), -4.75 - 0.35 * k, 18.25 - 0.3 * r), (g * (1.5 + 0.3 * r), -5.35 - 0.25 * k, 17.95 - 0.8 * k), (g * (3.2 + 0.4 * r), -5.1 - 0.2 * k, 17.1 - 0.9 * k), (g * (4.7 + 0.6 * r), -4.5, 17.25 - 0.7 * k + 0.4 * r)], 0.4, 0.1)
for i in range(26):
    g, k, r = 1 - i % 2 * 2, i // 2 / 12, rnd.random()
    x = 0.55 + 1.5 * k
    lock([(g * x, -4 + 0.45 * k * k, 21.55 + 0.2 * r - 0.25 * k), (g * (x + 0.5), -4.4 + 0.5 * k * k, 21.8 + 0.2 * r - 0.35 * k), (g * (x + 1.2), -4.05 + 0.7 * k * k, 21.5 + 0.25 * r - 0.5 * k)], 0.27, 0.05)
EACH = 44
hairs, t = [], np.linspace(0, 1, 12)
for p, thick in locks:
    a, r, far = rnd.random(EACH) * tau, np.sqrt(rnd.random(EACH)), 0.86 + 0.14 * rnd.random(EACH)
    d = np.gradient(p, axis=0)
    d /= np.linalg.norm(d, axis=1)[:, None]
    s = np.cross(d, (0.3, 0.9, 0.1))
    s /= np.linalg.norm(s, axis=1)[:, None]
    u = np.cross(d, s)
    for q in range(EACH):
        x = t * far[q]
        at = lambda v: np.stack([np.interp(x, t, v[:, k]) for k in range(3)], 1)
        w = (thick * (0.45 + 0.9 * np.sqrt(x) * (1 - x)) * np.maximum(0.06, 1 - x ** 3) * r[q])[:, None]
        hairs.append(at(p) + w * (at(s) * np.cos(a[q] + 1.2 * x)[:, None] + at(u) * np.sin(a[q] + 1.2 * x)[:, None]))
cd = bpy.data.hair_curves.new("hairs")
cd.add_curves([12] * len(hairs))
cd.points.foreach_set("position", np.concatenate(hairs).astype(np.float32).ravel())
cd.points.foreach_set("radius", np.tile(0.045 / 2 / 4 * (0.2 + 0.8 * np.minimum(1, (1 - t) / 0.3)), len(hairs)).astype(np.float32))
cd.materials.append(hair)
ho = bpy.data.objects.new("hairs", cd)
bpy.context.collection.objects.link(ho)
strands([[((0, -3, 17), 1.5), ((0, -3.8, 15), 2.1), ((0, -4.6, 13), 1.8), ((0, -5.0, 11.2), 0.8)]], "beard", 12)
made[-1].scale = (1.45, 0.62, 1)
made[-1].location = (0, -1.55, 0)
step("hair")

# his head leans a little
lean = Matrix.Translation((0, 0.2, 17.4)) @ Matrix.Rotation(math.radians(-5), 4, "Y") @ Matrix.Translation((0, -0.2, -17.4))
bpy.context.view_layer.update()
for o in [*headed, *made[before:], ho]:
    o.matrix_world = lean @ o.matrix_world

# one mesh; how red the skin is goes into a colour on its points
gnome = join(made)
gnome.name = "gnome"
co = np.empty(len(gnome.data.vertices) * 3, np.float32)
gnome.data.vertices.foreach_get("co", co)
co = co.reshape(-1, 3) @ np.array(lean.inverted())[:3, :3].T + np.array(lean.inverted())[:3, 3]
far = lambda p, w: np.exp(-(((co * (1, 1, 1) if p[0] == 0 else np.abs(co) * (1, 0, 1) + co * (0, 1, 0)) - p) ** 2).sum(1) / w ** 2)
red = np.clip(far((2.4, -3.9, 18.9), 1.3) * 0.7 + far((0, -5.6, 19.1), 1.4) * 0.85 + far((5.2, 0.5, 21.4), 1.2) * 0.5, 0, 1)
gnome.data.color_attributes.new("blush", "FLOAT_COLOR", "POINT").data.foreach_set("color", np.repeat(red, 4).astype(np.float32))
gnome.data.calc_loop_triangles()
tris = len(gnome.data.loop_triangles)
step("join")
built = time.perf_counter() - t0

# the studio of studio.blood: light from all round that turns with the camera, paper, and no perspective
W, H = 512, 256
sky = bpy.data.images.new("studio", W, H, float_buffer=True, is_data=True)
scene.world = bpy.data.worlds.new("studio")
nt = scene.world.node_tree
tex = nt.nodes.new("ShaderNodeTexEnvironment")
tex.image = sky
nt.links.new(tex.outputs[0], nt.nodes["Background"].inputs[0])


def box(c, at, sharp):
    at = np.array(at) / np.linalg.norm(at)
    return np.exp((c @ at - 1) * sharp)


def studio(r, u, d):
    """The same formula as `studio_light`, and 1 on a surface that faces the camera."""
    # where each pixel of an equirectangular picture looks in Blender
    px = (np.arange(W) + 0.5) / W
    py = (np.arange(H) + 0.5) / H
    phi, th = np.meshgrid(-(px - 0.5) * tau, (py - 0.5) * pi)
    w = np.stack([np.cos(th) * np.cos(phi), np.cos(th) * np.sin(phi), np.sin(th)], -1)
    c = np.stack([w @ np.array(r), w @ np.array(u), w @ np.array(d)], -1)
    key, fill, top, rim = box(c, (-0.5, 0.52, 0.69), 7) * 2.7, box(c, (0.62, 0.22, 0.75), 4) * 0.8, box(c, (0.05, 0.95, -0.1), 4) * 0.75, box(c, (0.25, 0.45, -0.85), 6) * 0.9
    s = 0.47 + 0.12 * c[..., 1]
    rgb = np.stack([key + fill + top + rim + s * 1.02, key * 0.955 + fill * 0.965 + top * 0.985 + rim * 0.96 + s * 0.96, key * 0.9 + fill * 0.93 + top * 0.97 + rim * 0.92 + s * 0.88], -1)
    area = np.cos(th) * (tau / W) * (pi / H)
    rgb *= pi / (rgb[..., 1] * np.maximum(0, c[..., 2]) * area).sum()
    sky.pixels.foreach_set(np.concatenate([rgb, np.ones((H, W, 1))], -1).astype(np.float32).ravel())
    sky.update()


def film3(c):
    f = lambda x: np.clip((x * 0.77 * (2.51 * x * 0.77 + 0.03)) / (x * 0.77 * (2.43 * x * 0.77 + 0.59) + 0.14), 0, 1)
    l = np.maximum(1e-5, c @ np.array((0.3, 0.59, 0.11)))[..., None]
    return np.clip(f(c) * 0.45 + c * f(l) / l * 0.55, 0, 1)


scene.render.engine = "CYCLES"
cy = scene.cycles
cy.samples, cy.use_adaptive_sampling, cy.use_denoising, cy.denoiser = looks, False, True, "OPENIMAGEDENOISE"
scene.render.film_transparent = True
scene.render.image_settings.file_format = "OPEN_EXR"
scene.render.image_settings.color_depth = "32"
if more:
    p = bpy.context.preferences.addons["cycles"].preferences
    p.compute_device_type = "OPTIX"
    p.refresh_devices()
    for d in p.devices:
        d.use = d.type == "OPTIX"
    cy.device = "GPU"
cam = bpy.data.cameras.new("lens")
cam.type, cam.sensor_fit, cam.clip_end = "ORTHO", "VERTICAL", 500
lens = scene.camera = bpy.data.objects.new("lens", cam)
bpy.context.collection.objects.link(lens)
scene.render.resolution_x, scene.render.resolution_y = high * 4 // 5, high
times = {}
for name, yaw, pitch, mid, tall in (("front", 0, 0, 62, 138), ("back", 205, 4, 62, 138), ("face", -12, 2, 78, 48)):
    mid, tall, a, p = mid / 4, tall / 4, math.radians(yaw), math.radians(pitch)
    d = Vector((-sin(a) * cos(p), -cos(a) * cos(p), sin(p)))
    r = (-d).cross(Vector((0, 0, 1))).normalized()
    u = d.cross(r)
    studio(r, u, d)
    cam.ortho_scale = tall
    lens.matrix_world = Matrix.Translation(Vector((0, 0, mid)) + d * 100) @ Matrix((r, u, d)).transposed().to_4x4()
    scene.render.filepath = f"{outdir}/{name}.exr"
    t1 = time.perf_counter()
    ops.render.render(write_still=True)
    times[name] = round(time.perf_counter() - t1, 2)
    im = bpy.data.images.load(f"{outdir}/{name}.exr")
    w, h = im.size
    px = np.empty(w * h * 4, np.float32)
    im.pixels.foreach_get(px)
    px = px.reshape(h, w, 4)
    scale = h / (tall * 4)
    yy, xx = np.mgrid[0:h, 0:w]
    dx, dy = (xx - w / 2) / (scale * 26), ((h - 1 - yy) - (h / 2 + 62 * scale)) / (scale * 2.6)
    q = 0.26 * np.exp(-(dx * dx + dy * dy) * 1.6)[..., None]
    paper = np.array((0.973, 0.853, 0.691)) * (1 - q * np.array((1, 1.05, 1.1)))
    al = px[..., 3:]
    c = film3(px[..., :3] / np.maximum(al, 1e-4)) * al + paper * (1 - al)
    c = np.where(c <= 0.0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - 0.055)
    out = bpy.data.images.new("out", w, h)
    out.colorspace_settings.name = "Non-Color"
    out.pixels.foreach_set(np.concatenate([c, np.ones((h, w, 1))], -1).astype(np.float32).ravel())
    out.filepath_raw, out.file_format = f"{outdir}/{name}.png", "PNG"
    out.save()
ops.wm.save_as_mainfile(filepath=f"{outdir}/gnome.blend")
print("GNOME", json.dumps({"version": bpy.app.version_string, "triangles": tris, "points": len(gnome.data.vertices), "hairs": len(hairs), "built": round(built, 2), "steps": steps, "render": times}))
