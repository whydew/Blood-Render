"""Inside Unreal, do what a job of `blood_render import` says: bring files in, set them down in a level, report.

Not Blood: it must run inside Unreal's own Python. What to do is worked out, and checked afterwards, in `unreal.blood`.

  UnrealEditor-Cmd.exe My.uproject -run=pythonscript -script="ue_bridge/bring.py" -BloodJob="C:/full/path/job.json"
"""
import json
import os
import re
import sys
import traceback

import unreal

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import line_up as L

V = lambda v: unreal.Vector(*v)
GLTF = {"BaseColorTexture": "color", "NormalTexture": "normal", "MetallicRoughnessTexture": "rough"}


def stuff(home, s, pictures):
    """The material of one stuff of Place. The glTF material of Unreal leaves out the tint of the points."""
    P, M = unreal.MaterialProperty, unreal.MaterialShadingModel
    m = L.made(f"M_{s['name']}", home, unreal.Material, unreal.MaterialFactoryNew())
    if s["glass"] > 0:
        m.set_editor_property("blend_mode", unreal.BlendMode.BLEND_TRANSLUCENT)
        m.set_editor_property("translucency_lighting_mode", unreal.TranslucencyLightingMode.TLM_SURFACE_PER_PIXEL_LIGHTING)
    elif s["through"] > 0:
        m.set_editor_property("shading_model", M.MSM_TWO_SIDED_FOLIAGE)
    m.set_editor_property("two_sided", s["glass"] > 0 or s["through"] > 0)

    def node(kind, **values):
        e = L.MAT.create_material_expression(m, kind, -600, 0)
        for key, value in values.items():
            e.set_editor_property(key, value)
        return e

    def picture(t):
        kind = unreal.MaterialSamplerType
        plain = kind.SAMPLERTYPE_COLOR if t.get_editor_property("srgb") else kind.SAMPLERTYPE_LINEAR_COLOR
        bumps = t.get_editor_property("compression_settings") == unreal.TextureCompressionSettings.TC_NORMALMAP
        masks = t.get_editor_property("compression_settings") == unreal.TextureCompressionSettings.TC_MASKS
        return node(unreal.MaterialExpressionTextureSample, texture=t, sampler_type=kind.SAMPLERTYPE_NORMAL if bumps else kind.SAMPLERTYPE_MASKS if masks else plain)

    def times(a, out, b):
        e = node(unreal.MaterialExpressionMultiply)
        L.MAT.connect_material_expressions(a, out, e, "A")
        L.MAT.connect_material_expressions(b, "", e, "B")
        return e
    number = lambda x: node(unreal.MaterialExpressionConstant, r=x)
    rgb = lambda c: node(unreal.MaterialExpressionConstant3Vector, constant=unreal.LinearColor(*c, 1))
    color = times(node(unreal.MaterialExpressionVertexColor), "", rgb([c * s["tint_scale"] for c in s["color"]]))
    if "color" in pictures:
        color = times(picture(pictures["color"]), "RGB", color)
    rough = number(s["rough"])
    if "rough" in pictures:
        rough = times(picture(pictures["rough"]), "G", rough)
    metal = number(s["metal"])
    if s.get("metal_picture") and "rough" in pictures:
        metal = times(picture(pictures["rough"]), "B", metal)
    ends = [(color, "", P.MP_BASE_COLOR), (rough, "", P.MP_ROUGHNESS), (metal, "", P.MP_METALLIC), (number(s["spec"]), "", P.MP_SPECULAR)]
    if "normal" in pictures:
        flat = rgb([s["bump_much"]] * 2 + [1.0])
        ends.append((times(picture(pictures["normal"]), "RGB", flat), "", P.MP_NORMAL))
    if max(s["emit"]) > 0:
        ends.append((rgb(s["emit"]), "", P.MP_EMISSIVE_COLOR))
    if s["glass"] > 0:
        ends.append((number(0.15), "", P.MP_OPACITY))
    elif s["through"] > 0:
        ends.append((times(color, "", number(s["through"])), "", P.MP_SUBSURFACE_COLOR))
    for e, out, prop in ends:
        L.MAT.connect_material_property(e, out, prop)
    # not compiled here: there is no renderer, and whoever opens the level compiles it
    L.LIB.save_loaded_asset(m)
    return m


def piece(p, home, folder):
    """One file as a mesh, with its materials, hair and lighter copies. -> (mesh, hair or None)"""
    if os.path.exists(f"{folder}/{p['name']}_hair.abc") or os.path.exists(f"{folder}/{p['name']}_face_c.png"):
        import import_human
        return import_human.bring_carried(folder, p["name"], home)
    L.bring(p["file"], home)
    mesh = next(iter(L.found(home, unreal.StaticMesh) + L.found(home, unreal.SkeletalMesh)), None)
    if not mesh:
        raise RuntimeError(f"Unreal made no mesh of {p['file']}")
    if p["stuffs"]:
        said = {s["name"]: s for s in p["stuffs"]}
        for i, slot in enumerate(mesh.static_materials):
            s = said.get(str(slot.material_slot_name))
            if s:
                old = slot.material_interface
                pictures = {GLTF[str(t.parameter_info.name)]: t.parameter_value for t in getattr(old, "texture_parameter_values", []) if str(t.parameter_info.name) in GLTF and t.parameter_value}
                mesh.set_material(i, stuff(home, s, pictures))
        L.LIB.save_loaded_asset(mesh)
    if isinstance(mesh, unreal.SkeletalMesh) and mesh.get_all_morph_target_names():
        # a material that does not say so turns grey in a packaged game as soon as a face shape moves
        M, moves = unreal.MaterialEditingLibrary, unreal.MaterialUsage.MATUSAGE_MORPH_TARGETS
        for m in {slot.material_interface for slot in mesh.materials if isinstance(slot.material_interface, unreal.MaterialInstanceConstant)}:
            M.set_material_usage_override(m, moves)
            L.LIB.save_loaded_asset(m)
            if not M.has_material_usage(m, moves):
                raise RuntimeError(f"{m.get_name()} would turn grey when a face shape moves")
    return mesh, None


def lit(job, put):
    """The lamps of a place, or a plain studio where there are none."""
    for i, l in enumerate(job["lamps"]):
        a = put(unreal.RectLight, l["at"], unreal.MathLibrary.make_rot_from_xz(V(l["ahead"]), V(l["up"])), f"Lamp_{i}")
        c = a.get_component_by_class(unreal.RectLightComponent)
        c.set_mobility(unreal.ComponentMobility.MOVABLE)
        for key, value in dict(intensity_units=unreal.LightUnits.NITS, source_width=l["wide"], source_height=l["tall"], attenuation_radius=5000.0).items():
            c.set_editor_property(key, value)
        c.set_intensity(l["nits"])
        c.set_light_color(unreal.LinearColor(*l["color"], 1))
    if not job["lamps"]:
        ahead = job["cameras"][0]["ahead"]
        for name, turn, lux in (("Key", 35, 2.2), ("Fill", -150, 1.0)):
            way = unreal.MathLibrary.rotate_angle_axis(V((ahead[0], ahead[1], 0)), turn, unreal.Vector(0, 0, 1)).normal()
            c = put(unreal.DirectionalLight, (0, 0, 300), unreal.MathLibrary.make_rot_from_x(way + unreal.Vector(0, 0, -0.8)), name).get_component_by_class(unreal.DirectionalLightComponent)
            c.set_mobility(unreal.ComponentMobility.MOVABLE)
            c.set_intensity(lux)
            c.set_cast_shadows(name == "Key")
        floor = put(unreal.StaticMeshActor, (0, 0, 0), unreal.Rotator(), "Floor").static_mesh_component
        floor.set_static_mesh(unreal.load_asset("/Engine/BasicShapes/Plane"))
        floor.set_material(0, unreal.load_asset("/Engine/BasicShapes/BasicShapeMaterial"))
        floor.set_world_scale3d(unreal.Vector(2000, 2000, 1))
    c = put(unreal.SkyLight, (0, 0, 300), unreal.Rotator(), "Sky").get_component_by_class(unreal.SkyLightComponent)
    c.set_mobility(unreal.ComponentMobility.MOVABLE)
    c.set_editor_property("source_type", unreal.SkyLightSourceType.SLS_SPECIFIED_CUBEMAP)
    c.set_editor_property("cubemap", unreal.load_asset("/Engine/EngineResources/GrayLightTextureCube"))
    c.set_light_color(unreal.LinearColor(*job["sky"], 1))
    v = put(unreal.PostProcessVolume, (0, 0, 0), unreal.Rotator(), "Exposure")
    v.set_editor_property("unbound", True)
    s = v.settings
    # the numbers of the lamps are what the camera sees: 1 is white
    for key, value in dict(auto_exposure_method=unreal.AutoExposureMethod.AEM_MANUAL, auto_exposure_apply_physical_camera_exposure=False,
                           auto_exposure_bias=unreal.MathLibrary.loge(1.2 * max(1e-3, job["exposure"])) / 0.6931, motion_blur_amount=0.0, vignette_intensity=0.0).items():
        s.set_editor_property("override_" + key, True)
        s.set_editor_property(key, value)
    v.set_editor_property("settings", s)


def level(job, brought):
    """Everything set down. What the user added to the level stays."""
    mark = "Blood/" + job["name"]

    def put(kind, at, turn, label):
        a = L.ACTORS.spawn_actor_from_class(kind, V(at), turn)
        a.set_actor_label(label)
        a.set_folder_path(mark)
        return a
    if job["kind"] != "crew":
        if L.LIB.does_asset_exist(job["level"]):
            L.LEVELS.load_level(job["level"])
        else:
            L.LEVELS.new_level(job["level"])
    for a in L.ACTORS.get_all_level_actors():
        if str(a.get_folder_path()) == mark:
            L.ACTORS.destroy_actor(a)
    stood = []
    if job["kind"] == "crew":
        people = {a.get_actor_label(): a for a in L.ACTORS.get_all_level_actors()}
        stood = [people[i["piece"]] for i in job["items"]]
    else:
        for i in job["items"]:
            mesh, hair = brought[i["piece"]]
            rigged = isinstance(mesh, unreal.SkeletalMesh)
            a = put(unreal.SkeletalMeshActor if rigged else unreal.StaticMeshActor, i["at"], unreal.MathLibrary.make_rot_from_xy(V(i["x"]), V(i["y"])), i["piece"])
            a.set_actor_scale3d(V(i["size"]))
            if rigged:
                a.skeletal_mesh_component.set_skinned_asset_and_update(mesh)
                clips = L.found(f"{job['home']}/{i['piece']}", unreal.AnimSequence)
                if clips:
                    a.skeletal_mesh_component.override_animation_data(clips[0], True, True, 0.0, 1.0)
            else:
                a.static_mesh_component.set_static_mesh(mesh)
            if hair:
                k = put(unreal.GroomActor, i["at"], a.get_actor_rotation(), f"{i['piece']}_hair").get_component_by_class(unreal.GroomComponent)
                k.set_groom_asset(hair)
                k.set_material(0, unreal.load_asset(f"{job['home']}/{i['piece']}/M_{i['piece']}_hair"))
                L.swing(k, a.skeletal_mesh_component)
            stood.append(a)
    lit(job, put)
    for q in job["cameras"]:
        c = put(unreal.CameraActor, q["at"], unreal.MathLibrary.make_rot_from_xz(V(q["ahead"]), V(q["up"])), "Camera_" + q["name"]).camera_component
        c.set_editor_property("field_of_view", q["fov"])
        c.set_editor_property("aspect_ratio", q["w"] / q["h"])
    if not L.LEVELS.save_current_level():
        raise RuntimeError(f"{job['level']} could not be saved")
    return stood


def said(name, mesh, home):
    """What Unreal holds now."""
    xyz = lambda v: [v.x, v.y, v.z]
    if isinstance(mesh, unreal.StaticMesh):
        b = mesh.get_bounding_box()
        # not what is drawn: Nanite keeps a lighter copy for that
        n = mesh.get_static_mesh_description(0).get_triangle_count()
        return dict(name=name, triangles=n, lo=xyz(b.min), hi=xyz(b.max), bones=0, clips=0, shapes=0)
    b = mesh.get_imported_bounds()
    return dict(name=name, triangles=0, lo=xyz(b.origin - b.box_extent), hi=xyz(b.origin + b.box_extent),
                bones=len(mesh.skeleton.get_reference_pose().get_bone_names()), clips=len(L.found(home, unreal.AnimSequence)), shapes=len(mesh.get_all_morph_target_names()))


def work(job):
    brought = {}
    if job["kind"] == "crew":
        for _ in L.line_up(job["name"], job["folder"], 80.0, "-BloodAgain" in unreal.SystemLibrary.get_command_line()):
            unreal.SystemLibrary.collect_garbage()
        for p in job["pieces"]:
            brought[p["name"]] = (L.found(f"{job['home']}/{p['name']}", unreal.SkeletalMesh)[0], None)
    else:
        for p in job["pieces"]:
            brought[p["name"]] = piece(p, f"{job['home']}/{p['name']}", job["folder"])
            unreal.log(f"BLOOD_RENDER {p['name']} is in")
    stood = level(job, brought)
    here = L.ACTORS.get_all_level_actors()
    xyz = lambda v: [v.x, v.y, v.z]
    heads = [a for a in here if isinstance(a, unreal.GroomActor) and not a.get_actor_label().endswith("_lashes")]
    return dict(
        pieces=[said(n, m, f"{job['home']}/{n}") for n, (m, _) in brought.items()],
        items=[dict(piece=i["piece"], at=xyz(a.get_actor_location()), x=xyz(a.get_actor_forward_vector()), y=xyz(a.get_actor_right_vector()), size=xyz(a.get_actor_scale3d())) for i, a in zip(job["items"], stood)],
        lamps=len([a for a in here if isinstance(a, unreal.RectLight) and str(a.get_folder_path()).startswith("Blood/")]),
        cameras=len([a for a in here if a.get_actor_label().startswith("Camera_")]),
        hairs=len([a for a in heads if a.get_component_by_class(unreal.GroomComponent).get_editor_property("groom_asset")]))


if __name__ == "__main__":
    job = json.load(open(re.search(r'-BloodJob="?([^"]+?\.json)', unreal.SystemLibrary.get_command_line()).group(1), encoding="utf-8"))
    report = dict(error="", pieces=[], items=[], lamps=0, cameras=0, hairs=0)
    try:
        report.update(work(job))
    except Exception as e:
        unreal.log_error(traceback.format_exc())
        report["error"] = f"{type(e).__name__}: {e}"
    json.dump(report, open(f"{job['out']}/report.json", "w", encoding="utf-8"))
