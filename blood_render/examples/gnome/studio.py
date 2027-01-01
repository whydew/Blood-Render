"""What the scripts beside it share: the stuffs of the gnome, the light, film curve and three cameras of studio.blood.
Not Blood: it runs inside Blender, and unchanged inside Bloodclay, which is a Blender."""
import math
import time
from math import cos, pi, sin, tau

import bpy
import numpy as np
from mathutils import Matrix, Vector

scene, ops = bpy.context.scene, bpy.ops
mats = {}
W, H = 512, 256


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


def box(c, at, sharp):
    at = np.array(at) / np.linalg.norm(at)
    return np.exp((c @ at - 1) * sharp)


def studio(sky, r, u, d):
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


def photograph(outdir, looks, high, gpu):
    """Light from all round that turns with the camera, paper, and no perspective. Seconds for each picture."""
    sky = bpy.data.images.new("studio", W, H, float_buffer=True, is_data=True)
    scene.world = bpy.data.worlds.new("studio")
    nt = scene.world.node_tree
    tex = nt.nodes.new("ShaderNodeTexEnvironment")
    tex.image = sky
    nt.links.new(tex.outputs[0], nt.nodes["Background"].inputs[0])
    scene.render.engine = "CYCLES"
    cy = scene.cycles
    cy.samples, cy.use_adaptive_sampling, cy.use_denoising, cy.denoiser = looks, False, True, "OPENIMAGEDENOISE"
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "OPEN_EXR"
    scene.render.image_settings.color_depth = "32"
    if gpu:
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
        studio(sky, r, u, d)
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
    return times
