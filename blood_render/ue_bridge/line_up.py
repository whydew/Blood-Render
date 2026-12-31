"""Bring every outfit of a person into Unreal and stand them side by side in a level.

Not Blood: it must run inside Unreal's own Python.

  UnrealEditor.exe MyProject.uproject -ExecCmds="py ue_bridge/line_up.py --who valentina --folder export"

--folder  what `valentina export` wrote: <who>_NN.gltf with pictures, <who>_hair.abc, <who>_lashes.abc, and <who>_NN_hair.abc where a hat changes it
--space   centimetres from one to the next (80)
Everything lands in /Game/Humans/<who>, the level is /Game/Humans/<who>/LineUp. Assets already there are kept unless --again.
"""
import argparse
import glob
import json
import os
import sys

import unreal

LIB = unreal.EditorAssetLibrary
MAT = unreal.MaterialEditingLibrary
TOOLS = unreal.AssetToolsHelpers.get_asset_tools()
P = unreal.MaterialProperty
ACTORS = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
LEVELS = unreal.get_editor_subsystem(unreal.LevelEditorSubsystem)


def bring(path, home, options=None):
    task = unreal.AssetImportTask()
    task.filename, task.destination_path, task.options = path, home, options
    task.automated = task.replace_existing = task.save = True
    TOOLS.import_asset_tasks([task])


def found(home, kind):
    return [a for a in map(unreal.load_asset, LIB.list_assets(home)) if isinstance(a, kind)] if LIB.does_directory_exist(home) else []


def made(name, home, kind, factory):
    if LIB.does_asset_exist(f"{home}/{name}"):
        LIB.delete_asset(f"{home}/{name}")
    return TOOLS.create_asset(name, home, kind, factory)


def master(name, home, model, **flags):
    """A material whose instances say colour, normal, tint, roughness and metal."""
    m = made(name, home, unreal.Material, unreal.MaterialFactoryNew())
    m.set_editor_property("shading_model", model)
    m.set_editor_property("used_with_skeletal_mesh", True)
    for key, value in flags.items():
        m.set_editor_property(key, value)

    def node(kind, y, **values):
        e = MAT.create_material_expression(m, kind, -600, y)
        for key, value in values.items():
            e.set_editor_property(key, value)
        return e
    color = node(unreal.MaterialExpressionTextureSampleParameter2D, 0, parameter_name="Color",
                 texture=unreal.load_asset("/Engine/EngineResources/WhiteSquareTexture"))
    tint = node(unreal.MaterialExpressionVectorParameter, 250, parameter_name="Tint", default_value=unreal.LinearColor(1, 1, 1, 1))
    both = MAT.create_material_expression(m, unreal.MaterialExpressionMultiply, -300, 100)
    MAT.connect_material_expressions(color, "RGB", both, "A")
    MAT.connect_material_expressions(tint, "", both, "B")
    MAT.connect_material_property(both, "", P.MP_BASE_COLOR)
    normal = node(unreal.MaterialExpressionTextureSampleParameter2D, 500, parameter_name="Normal",
                  texture=unreal.load_asset("/Engine/EngineMaterials/DefaultNormal"), sampler_type=unreal.MaterialSamplerType.SAMPLERTYPE_NORMAL)
    MAT.connect_material_property(normal, "RGB", P.MP_NORMAL)
    for y, (word, prop, value) in enumerate((("Rough", P.MP_ROUGHNESS, 0.5), ("Metal", P.MP_METALLIC, 0.0), ("Specular", P.MP_SPECULAR, 0.4))):
        MAT.connect_material_property(node(unreal.MaterialExpressionScalarParameter, 750 + 100 * y, parameter_name=word, default_value=value), "", prop)
    if model == unreal.MaterialShadingModel.MSM_SUBSURFACE_PROFILE:
        MAT.connect_material_property(node(unreal.MaterialExpressionScalarParameter, 1100, parameter_name="Scatter", default_value=0.3), "", P.MP_OPACITY)
    MAT.recompile_material(m)
    LIB.save_loaded_asset(m)
    return m


def hair_material(home):
    m = made("M_Hair", home, unreal.Material, unreal.MaterialFactoryNew())
    m.set_editor_property("shading_model", unreal.MaterialShadingModel.MSM_HAIR)
    m.set_editor_property("used_with_hair_strands", True)
    e = MAT.create_material_expression(m, unreal.MaterialExpressionHairAttributes, -600, 0)
    # black hair turns grey under a sky at the colour the studio uses
    dark = MAT.create_material_expression(m, unreal.MaterialExpressionMultiply, -300, 0)
    dark.set_editor_property("const_b", 0.3)
    if not any(MAT.connect_material_expressions(e, n, dark, "A") for n in ("Color", "BaseColor")):
        raise RuntimeError("no colour in the hair attributes")
    MAT.connect_material_property(dark, "", P.MP_BASE_COLOR)
    for y, (prop, value) in enumerate(((P.MP_ROUGHNESS, 0.42), (P.MP_SPECULAR, 0.05), (P.MP_METALLIC, 0.0))):
        n = MAT.create_material_expression(m, unreal.MaterialExpressionConstant, -300, 200 + 100 * y)
        n.set_editor_property("r", value)
        MAT.connect_material_property(n, "", prop)
    MAT.recompile_material(m)
    LIB.save_loaded_asset(m)
    return m


def picture(path, home):
    """A colour or normal picture, brought in once."""
    name = os.path.splitext(os.path.basename(path))[0]
    if not LIB.does_asset_exist(f"{home}/{name}"):
        bring(path, home)
        t = unreal.load_asset(f"{home}/{name}")
        if name.endswith("_n"):
            t.set_editor_property("compression_settings", unreal.TextureCompressionSettings.TC_NORMALMAP)
            t.set_editor_property("srgb", False)
            t.set_editor_property("flip_green_channel", True)   # green points up in a glTF
        # in a row this long the prints would stay at their smallest size, and face and body would differ where they meet
        t.set_editor_property("never_stream", True)
        LIB.save_loaded_asset(t)
    return unreal.load_asset(f"{home}/{name}")


def looks_of(folder, stem, home, masters, only):
    """The materials of <stem>.gltf as instances: its names -> instance."""
    d = json.load(open(f"{folder}/{stem}.gltf", encoding="utf-8"))
    pic = lambda t: picture(f"{folder}/{d['images'][d['textures'][t['index']]['source']]['uri']}", f"{home}/Textures")
    out = {}
    for q in d["materials"]:
        if q["name"] not in only:
            continue
        shared = q["name"] in ("M_Skin", "M_Body", "M_Eye", "M_EyeR", "M_Mouth", "M_EyeRim")
        place = f"{home}/Materials" if shared else f"{home}/{stem}/Materials"
        name = "MI_" + q["name"][2:]
        if shared and LIB.does_asset_exist(f"{place}/{name}"):
            out[q["name"]] = unreal.load_asset(f"{place}/{name}")
            continue
        i = made(name, place, unreal.MaterialInstanceConstant, unreal.MaterialInstanceConstantFactoryNew())
        MAT.set_material_instance_parent(i, masters["skin" if q["name"] in ("M_Skin", "M_Body") else "worn"])
        b = q["pbrMetallicRoughness"]
        if "baseColorTexture" in b:
            MAT.set_material_instance_texture_parameter_value(i, "Color", pic(b["baseColorTexture"]))
        if "normalTexture" in q:
            MAT.set_material_instance_texture_parameter_value(i, "Normal", pic(q["normalTexture"]))
        MAT.set_material_instance_vector_parameter_value(i, "Tint", unreal.LinearColor(*b["baseColorFactor"]))
        MAT.set_material_instance_scalar_parameter_value(i, "Rough", b["roughnessFactor"])
        MAT.set_material_instance_scalar_parameter_value(i, "Metal", b["metallicFactor"])
        MAT.update_material_instance(i)
        LIB.save_loaded_asset(i)
        out[q["name"]] = i
    return out


def outfit(folder, stem, home, masters, skeleton):
    """One dressed copy: its mesh and the pose it stands in."""
    place = f"{home}/{stem}"
    if not found(place, unreal.SkeletalMesh):
        way = unreal.InterchangeGenericAssetsPipeline()
        way.get_editor_property("material_pipeline").set_editor_property("import_materials", False)
        way.get_editor_property("material_pipeline").get_editor_property("texture_pipeline").set_editor_property("import_textures", False)
        if skeleton:
            way.get_editor_property("common_skeletal_meshes_and_animations_properties").set_editor_property("skeleton", skeleton)
        ways = unreal.InterchangePipelineStackOverride()
        ways.add_pipeline(way)
        bring(f"{folder}/{stem}.gltf", place, ways)
        mesh = found(place, unreal.SkeletalMesh)[0]
        slots = list(mesh.materials)
        look = looks_of(folder, stem, home, masters, {str(s.material_slot_name) for s in slots})
        for s in slots:
            s.material_interface = look[str(s.material_slot_name)]
        mesh.set_editor_property("materials", slots)
        LIB.save_loaded_asset(mesh)
    return found(place, unreal.SkeletalMesh)[0], found(place, unreal.AnimSequence)[0]


def groom(path, home):
    name = os.path.splitext(os.path.basename(path))[0]
    if not LIB.does_asset_exist(f"{home}/Hair/{name}"):
        bring(path, f"{home}/Hair")
    return unreal.load_asset(f"{home}/Hair/{name}")


def line_up(who, folder, space, again=False):
    """Does its work a step at a time and yields between: Unreal gives video memory back only between two frames, and
    fourteen people in one frame ran a card of 12 GB full."""
    home = f"/Game/Humans/{who}"
    if again and LIB.does_directory_exist(home):
        LIB.delete_directory(home)
    folder = os.path.abspath(folder).replace("\\", "/")
    stems = sorted(os.path.splitext(os.path.basename(f))[0] for f in glob.glob(f"{folder}/{who}_[0-9][0-9].gltf"))
    light = f"{home}/Materials/SP_Skin"
    if not LIB.does_asset_exist(light):
        light = TOOLS.create_asset("SP_Skin", f"{home}/Materials", unreal.SubsurfaceProfile, unreal.SubsurfaceProfileFactory())
        # the usual depth bleeds red along every shadow of the hair
        s = light.get_editor_property("settings")
        s.set_editor_property("mean_free_path_distance", 0.8)
        s.set_editor_property("mean_free_path_color", unreal.LinearColor(1.0, 0.35, 0.25, 1.0))
        s.set_editor_property("scatter_radius", 0.45)
        light.set_editor_property("settings", s)
        LIB.save_loaded_asset(light)
    else:
        light = unreal.load_asset(light)
    if LIB.does_asset_exist(f"{home}/Materials/M_Hair"):
        masters = {k: unreal.load_asset(f"{home}/Materials/M_{k.capitalize()}") for k in ("skin", "worn", "hair")}
    else:
        masters = {
            "skin": master("M_Skin", f"{home}/Materials", unreal.MaterialShadingModel.MSM_SUBSURFACE_PROFILE, subsurface_profile=light),
            "worn": master("M_Worn", f"{home}/Materials", unreal.MaterialShadingModel.MSM_DEFAULT_LIT, two_sided=True),
            "hair": hair_material(f"{home}/Materials")}
    people, skeleton = [], None
    for stem in stems:
        mesh, pose = outfit(folder, stem, home, masters, skeleton)
        skeleton = skeleton or mesh.skeleton
        own = f"{folder}/{stem}_hair.abc"
        people.append((stem, mesh, pose, groom(own if os.path.exists(own) else f"{folder}/{who}_hair.abc", home)))
        unreal.log(f"BLOOD_RENDER {stem} is in")
        yield
    lashes = groom(f"{folder}/{who}_lashes.abc", home)
    if LIB.does_asset_exist(f"{home}/LineUp"):
        LEVELS.load_level(f"{home}/LineUp")
        for a in ACTORS.get_all_level_actors():
            if str(a.get_folder_path()) == who:
                ACTORS.destroy_actor(a)
    else:
        LEVELS.new_level(f"{home}/LineUp")
    for i, (stem, mesh, pose, hair) in enumerate(people):
        # they face -Y: the first stands on the left of who looks at them, which is +X
        at = unreal.Vector(((len(people) - 1) / 2 - i) * space, 0, 0)
        a = ACTORS.spawn_actor_from_class(unreal.SkeletalMeshActor, at)
        a.set_actor_label(stem)
        c = a.skeletal_mesh_component
        c.set_skinned_asset_and_update(mesh)
        # this also sets the mode; were that set before, the clip would not be loaded
        c.override_animation_data(pose, True, True, 0.0, 1.0)
        c.set_update_animation_in_editor(True)
        a.set_folder_path(who)
        for name, strands in (("hair", hair), ("lashes", lashes)):
            g = ACTORS.spawn_actor_from_class(unreal.GroomActor, at)
            g.set_actor_label(f"{stem}_{name}")
            g.set_folder_path(who)
            k = g.get_component_by_class(unreal.GroomComponent)
            k.set_groom_asset(strands)
            k.set_material(0, masters["hair"])
            k.set_cast_shadow(name == "hair")   # that of the lashes is too coarse and blackens her eyes
            keep = unreal.AttachmentRule.KEEP_WORLD
            g.attach_to_component(c, "head", keep, keep, keep, False)
        yield
    LEVELS.save_current_level()
    unreal.log(f"BLOOD_RENDER lined up {len(people)}")


def step_by_step(steps, rest=20):
    """Take a step, then let the editor draw `rest` frames."""
    left = [rest]

    def tick(_):
        left[0] -= 1
        if left[0] > 0:
            return
        left[0] = rest
        try:
            next(steps)
        except StopIteration:
            unreal.unregister_slate_post_tick_callback(handle)
        except Exception:
            unreal.unregister_slate_post_tick_callback(handle)
            raise
    handle = unreal.register_slate_post_tick_callback(tick)


if __name__ == "__main__":
    ask = argparse.ArgumentParser()
    ask.add_argument("--who", required=True)
    ask.add_argument("--folder", required=True)
    ask.add_argument("--space", type=float, default=80.0)
    ask.add_argument("--again", action="store_true")
    a = ask.parse_args(sys.argv[1:])
    step_by_step(line_up(a.who, a.folder, a.space, a.again))
