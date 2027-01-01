"""Blood Render's own gnome, point for point and hair for hair, photographed by Cycles. Not Blood: it runs inside Blender,
and unchanged inside Bloodclay, which is a Blender.

blood_render.exe gnome DIR --posed 1
blender -b --factory-startup -P same.py -- DIR/gnome_posed.bin OUTDIR LOOKS HEIGHT [gpu]

Everything the two draw is alike but the way light is worked out. Prints one line of JSON with the time of each picture.
"""
import json
import sys
from pathlib import Path

import bpy
import numpy as np

sys.path.insert(0, str(Path(__file__).parent))
from studio import mats, photograph, stuff  # noqa: E402

path, outdir, looks, high, *gpu = sys.argv[sys.argv.index("--") + 1:]
for o in list(bpy.data.objects):
    bpy.data.objects.remove(o)
raw = np.fromfile(path, "<u4")
points, tris, hairs, k = raw[:4]
cut = np.cumsum([4, points * 3, points * 3, points, tris * 3, tris, hairs * k * 3])
put = np.array((-0.25, -0.25, 0.25), np.float32)     # studio centimetres facing +Y -> gnome.py's facing -Y
part = lambda i: raw[cut[i]:cut[i + 1]]
pos, color, blush, tri, mat = part(0).view("<f4").reshape(-1, 3) * put, part(1).view("<f4").reshape(-1, 3), part(2).view("<f4"), part(3).reshape(-1, 3), part(4)
strand = part(5).view("<f4").reshape(-1, 3) * put

# reflect as much head on as in studio.blood (0.028, leather 0.045), without the white sheen gnome.py has in place of fuzz
for name in ("skin", "beard", "red", "blue", "cream", "trousers", "boots", "leather"):
    b = mats[name].node_tree.nodes["Principled BSDF"]
    b.inputs["IOR"].default_value, b.inputs["Sheen Weight"].default_value = 1.54 if name in ("boots", "leather") else 1.4, 0
# the iris is painted on the points of the eyes
tree, b = stuff("eye", (255, 255, 255), 0.1)
a = tree.nodes.new("ShaderNodeVertexColor")
a.layer_name = "paint"
tree.links.new(a.outputs[0], b.inputs["Base Color"])
me = bpy.data.meshes.new("gnome")
me.from_pydata(pos, [], tri)
me.polygons.foreach_set("material_index", mat.astype(np.int32))
me.polygons.foreach_set("use_smooth", np.ones(len(tri), bool))
for name, c in (("blush", np.repeat(blush[:, None], 3, 1)), ("paint", color)):
    me.color_attributes.new(name, "FLOAT_COLOR", "POINT").data.foreach_set("color", np.c_[c, np.ones(len(c))].astype(np.float32).ravel())
for name in ("skin", "beard", "red", "blue", "cream", "trousers", "boots", "leather", "gold", "eye"):
    me.materials.append(mats[name])
bpy.context.collection.objects.link(bpy.data.objects.new("gnome", me))
cd = bpy.data.hair_curves.new("hairs")
cd.add_curves([int(k)] * int(hairs))
cd.points.foreach_set("position", strand.ravel())
t = np.linspace(0, 1, k)
cd.points.foreach_set("radius", np.tile(0.045 / 2 / 4 * (0.2 + 0.8 * np.minimum(1, (1 - t) / 0.3)), hairs).astype(np.float32))
cd.materials.append(mats["hair"])
bpy.context.collection.objects.link(bpy.data.objects.new("hairs", cd))
times = photograph(outdir, int(looks), int(high), gpu)
print("SAME", json.dumps({"version": bpy.app.version_string, "triangles": int(tris), "hairs": int(hairs), "looks": int(looks), "render": times}))
