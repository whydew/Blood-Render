"""Cycles' side of bench.blood. Not Blood: it runs inside Blender's own Python.

blender -b --factory-startup -P cycles.py -- prepare scene.txt scene.blend   the same triangles, normals, lens and light
blender -b scene.blend -P cycles.py -- shot looks seed threads out.exr [gpu] one picture, this is what gets timed
blender -b --factory-startup -P cycles.py -- film a.exr [b.exr ...]          as .film beside them, for the comparison
"""
import os
import struct
import sys

import bpy
import numpy as np
from mathutils import Matrix

args = sys.argv[sys.argv.index("--") + 1:]


def material(stuff):
    """`spec` is 0 in every stuff, which leaves plain Lambert or plain GGX in Place. Cycles has the same two."""
    name, color, rough, metal, spec = stuff.split("|")[:5]
    assert float(spec) == 0 and float(metal) in (0, 1), stuff
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nodes = m.node_tree.nodes
    nodes.clear()
    b = nodes.new("ShaderNodeBsdfAnisotropic" if float(metal) else "ShaderNodeBsdfDiffuse")
    b.inputs["Color"].default_value = [float(x) for x in color.split(",")] + [1]
    b.inputs["Roughness"].default_value = float(rough) if float(metal) else 0
    if float(metal):
        b.distribution = "GGX"
    m.node_tree.links.new(b.outputs[0], nodes.new("ShaderNodeOutputMaterial").inputs[0])
    return m


def piece(path):
    d = open(path, "rb").read()
    h, n, t = struct.unpack_from("<III", d, 4)
    stuffs = d[16:16 + h].decode().split("\n")
    at = 16 + h
    pos = np.frombuffer(d, "<f4", n * 3, at)
    nrm = np.frombuffer(d, "<f4", n * 3, at + n * 12).reshape(-1, 3)
    at += n * 44
    tri = np.frombuffer(d, "<u4", t * 3, at).astype(np.int32)
    mat = np.frombuffer(d, "<u4", t, at + t * 12).astype(np.int32)
    me = bpy.data.meshes.new(stuffs[0])
    me.vertices.add(n)
    me.vertices.foreach_set("co", pos)
    me.loops.add(t * 3)
    me.loops.foreach_set("vertex_index", tri)
    me.polygons.add(t)
    me.polygons.foreach_set("loop_start", np.arange(0, t * 3, 3, np.int32))
    for s in stuffs[1:]:
        me.materials.append(material(s))
    me.polygons.foreach_set("material_index", mat)
    me.update()
    me.normals_split_custom_set_from_vertices(nrm)
    assert len(me.polygons) == t
    bpy.context.collection.objects.link(bpy.data.objects.new(stuffs[0], me))


def prepare(text, out):
    scene = bpy.context.scene
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o)
    vec = lambda w, k: [float(x) for x in w[k].split(",")]
    world = bpy.data.worlds.new("sky")
    world.use_nodes = True
    sky = world.node_tree.nodes["Background"]
    sky.inputs[0].default_value = (0, 0, 0, 1)
    sky.inputs[1].default_value = 1
    scene.world = world
    for line in open(text):
        word, *rest = line.split() or [""]
        w = dict(x.split("=", 1) for x in rest if "=" in x)
        if word == "piece":
            piece(rest[0])
        elif word == "view":
            pw, ph = int(w["pw"]), int(w["ph"])
            cam = bpy.data.cameras.new("lens")
            cam.sensor_fit, cam.sensor_width, cam.lens = "HORIZONTAL", 36, float(w["f"]) * 36 / pw
            cam.clip_start, cam.clip_end = 0.001, 1000
            o = bpy.data.objects.new("lens", cam)
            right, up, ahead = vec(w, "right"), vec(w, "up"), vec(w, "ahead")
            o.matrix_world = Matrix([[right[i], up[i], -ahead[i], vec(w, "at")[i]] for i in range(3)] + [[0, 0, 0, 1]])
            bpy.context.collection.objects.link(o)
            scene.camera = o
            scene.render.resolution_x, scene.render.resolution_y, scene.render.resolution_percentage = pw, ph, 100
            bounces = int(w["bounces"])
            if "sky" in w:
                sky.inputs[0].default_value = vec(w, "sky") + [1]
        elif word == "lamp":
            u, v, power = np.array(vec(w, "u")), np.array(vec(w, "v")), np.array(vec(w, "power"))
            a, b = np.linalg.norm(u), np.linalg.norm(v)
            light = bpy.data.lights.new("lamp", "AREA")
            light.shape, light.size, light.size_y = "RECTANGLE", 2 * a, 2 * b
            light.energy = np.pi * 4 * a * b * power.max()  # watts that give this radiance
            light.color = power / power.max()
            light.cycles.max_bounces = 1024
            o = bpy.data.objects.new("lamp", light)
            x, y, n = u / a, v / b, np.cross(u / a, v / b)
            # a Blender lamp shines along its -z, a Place lamp along u x v
            o.matrix_world = Matrix([[x[i], -y[i], -n[i], vec(w, "at")[i]] for i in range(3)] + [[0, 0, 0, 1]])
            o.visible_camera = False
            bpy.context.collection.objects.link(o)
        elif word == "around":
            tex = world.node_tree.nodes.new("ShaderNodeTexEnvironment")
            tex.image = bpy.data.images.load(os.path.abspath(w["file"]))
            tex.image.colorspace_settings.name = "Linear Rec.709"
            world.node_tree.links.new(tex.outputs[0], sky.inputs[0])
    scene.render.engine = "CYCLES"
    c = scene.cycles
    c.use_adaptive_sampling = c.use_denoising = c.use_guiding = False
    c.max_bounces = c.diffuse_bounces = c.glossy_bounces = c.transmission_bounces = bounces
    c.sample_clamp_direct = c.sample_clamp_indirect = c.blur_glossy = c.light_sampling_threshold = 0
    c.caustics_reflective = c.caustics_refractive = True
    f = scene.render.image_settings
    f.file_format, f.color_mode, f.color_depth, f.exr_codec = "OPEN_EXR", "RGB", "32", "NONE"
    scene.render.use_compositing = scene.render.use_sequencer = False
    bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(out))


def shot(looks, seed, threads, out, device="cpu"):
    scene = bpy.context.scene
    scene.cycles.samples, scene.cycles.seed = int(looks), int(seed)
    scene.render.threads_mode, scene.render.threads = "FIXED", int(threads)
    if device == "gpu":
        p = bpy.context.preferences.addons["cycles"].preferences
        p.compute_device_type = "OPTIX"
        p.refresh_devices()
        for d in p.devices:
            d.use = d.type == "OPTIX"
        assert any(d.use for d in p.devices), "no OptiX card"
        scene.cycles.device = "GPU"
    scene.render.filepath = os.path.abspath(out)
    bpy.ops.render.render(write_still=True)


def film(*paths):
    for path in paths:
        image = bpy.data.images.load(os.path.abspath(path))
        image.colorspace_settings.name = "Non-Color"
        w, h = image.size
        px = np.empty(w * h * image.channels, np.float32)
        image.pixels.foreach_get(px)
        with open(path[:-4] + ".film", "wb") as f:
            f.write(struct.pack("<II", w, h) + px.reshape(h, w, -1)[::-1, :, :3].astype("<f4").tobytes())
        bpy.data.images.remove(image)


try:
    {"prepare": prepare, "shot": shot, "film": film}[args[0]](*args[1:])
except Exception:
    import traceback
    traceback.print_exc()
    sys.stdout.flush()
    os._exit(1)  # Blender itself would end with 0
