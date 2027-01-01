"""Bring every outfit of a person into Unreal and stand them side by side in a level.

Not Blood: it must run inside Unreal's own Python.

  UnrealEditor.exe MyProject.uproject -ExecCmds="py ue_bridge/line_up.py --who valentina --folder export"

Copy ue_bridge/BloodMotion into the project's Plugins folder and build it first: it moves helper joints and soft bones.

--folder  what `valentina export` wrote: <who>_NN.gltf with pictures, <who>_NN.json, <who>_body.dna, <who>_hair.abc, <who>_lashes.abc, and <who>_NN_hair.abc where a hat changes it
--play    the clip they all play (stand); one glTF has the clips of all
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
    m.set_editor_property("used_with_morph_targets", True)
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
        shared = q["name"] in ("M_Skin", "M_Body", "M_Eye", "M_EyeR", "M_Mouth", "M_EyeRim", "M_Teeth")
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


def outfit(folder, stem, home, masters, first):
    """One dressed copy. `first`, brought in before the others, has the skeleton, the clips and the DNA of all."""
    place = f"{home}/{stem}"
    if not found(place, unreal.SkeletalMesh):
        way = unreal.InterchangeGenericAssetsPipeline()
        way.get_editor_property("material_pipeline").set_editor_property("import_materials", False)
        way.get_editor_property("material_pipeline").get_editor_property("texture_pipeline").set_editor_property("import_textures", False)
        if first:
            way.get_editor_property("common_skeletal_meshes_and_animations_properties").set_editor_property("skeleton", first.skeleton)
        clips = way.get_editor_property("animation_pipeline")
        clips.set_editor_property("use30_hz_to_bake_bone_animation", True)
        ways = unreal.InterchangePipelineStackOverride()
        ways.add_pipeline(way)
        bring(f"{folder}/{stem}.gltf", place, ways)
        mesh = found(place, unreal.SkeletalMesh)[0]
        slots = list(mesh.materials)
        look = looks_of(folder, stem, home, masters, {str(s.material_slot_name) for s in slots})
        for s in slots:
            s.material_interface = look[str(s.material_slot_name)]
        mesh.set_editor_property("materials", slots)
        if not first:
            unreal.DNAImporterLibrary.import_and_attach_dna(f"{folder}/{stem.rsplit('_', 1)[0]}_body.dna", mesh, True)
        s = json.load(open(f"{folder}/{stem}.json", encoding="utf-8"))
        if not first:
            # Epic's own people have the same bones, so what plays on them plays on her
            for a in unreal.AssetRegistryHelpers.get_asset_registry().get_assets_by_class(unreal.TopLevelAssetPath("/Script/Engine", "Skeleton")):
                if str(a.asset_name) in ("SK_Mannequin", "metahuman_base_skel"):
                    mesh.skeleton.add_compatible_skeleton(a.get_asset())
        if not unreal.BloodMotionLibrary.set_up(mesh, first or mesh, s["bones"], s["hz"], s["calm"], s["most"]):
            raise RuntimeError(f"{stem} has no DNA to move by")
        LIB.save_directory(place)
    return found(place, unreal.SkeletalMesh)[0]


def bound(strands, mesh, place):
    """The lashes `strands` held by the skin of `mesh`, so that they go with the lids."""
    name = f"{place}/{strands.get_name()}_on"
    if not LIB.does_asset_exist(name):
        unreal.GroomLibrary.create_new_groom_binding_asset_with_path(name, strands, mesh, 0)
        LIB.save_asset(name)
    return unreal.load_asset(name)


def changed(thing, **values):
    """A copy with other values. What Unreal hands to Python is a copy too, so changing it in place is lost."""
    out = thing.copy()
    for key, value in values.items():
        out.set_editor_property(key, value)
    return out


def groom(path, home, swings=False):
    name = os.path.splitext(os.path.basename(path))[0]
    if not LIB.does_asset_exist(f"{home}/Hair/{name}"):
        bring(path, f"{home}/Hair")
        g = unreal.load_asset(f"{home}/Hair/{name}")
        g.set_editor_property("hair_groups_physics", [
            changed(q, solver_settings=changed(q.get_editor_property("solver_settings"), enable_simulation=swings, sub_steps=10, iteration_count=10),
                    strands_parameters=changed(q.get_editor_property("strands_parameters"), strands_size=unreal.GroomStrandsSize.SIZE4))
            for q in g.get_editor_property("hair_groups_physics")])
        LIB.save_asset(f"{home}/Hair/{name}", False)
    return unreal.load_asset(f"{home}/Hair/{name}")


def swing(k, c):
    """Hair hangs on the head bone and swings. Bound to the skin instead, the roots at the nape would turn with the neck
    and stand off; with the solver's own numbers it frays in a run, the more points a guide has the worse."""
    t, bone = unreal.Transform(), unreal.Name("head")
    while str(bone) != "None":
        t = unreal.MathLibrary.compose_transforms(t, c.get_ref_pose_transform(c.get_bone_index(bone)))
        bone = c.get_parent_bone(bone)
    here = unreal.AttachmentRule.KEEP_RELATIVE
    k.attach_to_component(c, "head", here, here, here, False)
    k.set_relative_transform(unreal.MathLibrary.invert_transform(t), False, True)
    s = k.get_editor_property("simulation_settings")
    get = s.get_editor_property
    k.set_editor_property("simulation_settings", changed(
        s, override_settings=True, solver_settings=changed(get("solver_settings"), enable_simulation=True),
        simulation_setup=changed(get("simulation_setup"), local_bone="head", linear_velocity_scale=0.3, angular_velocity_scale=0.3),
        external_forces=changed(get("external_forces"), air_drag=0.4),
        material_constraints=changed(get("material_constraints"), strands_viscosity=0.0, bend_stiffness=0.03, bend_damping=0.1)))


def line_up(who, folder, space, again=False, play="stand"):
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
    people, first = [], None
    lashes = groom(f"{folder}/{who}_lashes.abc", home)
    lead = next(s for s in stems if json.load(open(f"{folder}/{s}.gltf", encoding="utf-8")).get("animations"))
    for stem in sorted(stems, key=lambda s: s != lead):
        mesh = outfit(folder, stem, home, masters, first)
        first = first or mesh
        own = f"{folder}/{stem}_hair.abc"
        hair = groom(own if os.path.exists(own) else f"{folder}/{who}_hair.abc", home, True)
        people.append((stem, mesh, hair, bound(lashes, mesh, f"{home}/{stem}")))
        unreal.log(f"BLOOD_RENDER {stem} is in")
        yield
    people.sort(key=lambda p: p[0])
    clip = next(a for a in found(f"{home}/{lead}", unreal.AnimSequence) if a.get_name().lower().endswith(play))
    if LIB.does_asset_exist(f"{home}/LineUp"):
        LEVELS.load_level(f"{home}/LineUp")
        for a in ACTORS.get_all_level_actors():
            if str(a.get_folder_path()) == who:
                ACTORS.destroy_actor(a)
    else:
        LEVELS.new_level(f"{home}/LineUp")
    keep = unreal.AttachmentRule.KEEP_WORLD
    for i, (stem, mesh, hair, roots) in enumerate(people):
        # turned to face -Y: the first stands on the left of who looks at them, which is +X
        at = unreal.Vector(((len(people) - 1) / 2 - i) * space, 0, 0)
        about = unreal.Rotator(roll=0, pitch=0, yaw=180)
        a = ACTORS.spawn_actor_from_class(unreal.SkeletalMeshActor, at, about)
        a.set_actor_label(stem)
        c = a.skeletal_mesh_component
        c.set_skinned_asset_and_update(mesh)
        # this also sets the mode; were that set before, the clip would not be loaded
        c.override_animation_data(clip, True, True, 0.0, 1.0)
        c.set_update_animation_in_editor(True)
        a.set_folder_path(who)
        for name, hairs in (("hair", hair), ("lashes", lashes)):
            g = ACTORS.spawn_actor_from_class(unreal.GroomActor, at, about)
            g.set_actor_label(f"{stem}_{name}")
            g.set_folder_path(who)
            k = g.get_component_by_class(unreal.GroomComponent)
            k.set_groom_asset(hairs)
            if name == "hair":
                swing(k, c)
            else:
                g.attach_to_component(c, "", keep, keep, keep, False)
                k.set_binding_asset(roots)
            k.set_material(0, masters["hair"])
            k.set_cast_shadow(name == "hair")   # that of the lashes is too coarse and blackens her eyes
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
    ask.add_argument("--play", default="stand")
    ask.add_argument("--again", action="store_true")
    a = ask.parse_args(sys.argv[1:])
    step_by_step(line_up(a.who, a.folder, a.space, a.again, a.play))
