"""Bring a fitted person into Unreal: what `carry` wrote, and what `metahuman` wrote.

Not Blood: it must run inside Unreal's own Python.

  UnrealEditor.exe MyProject.uproject -ExecCmds="py ue_bridge/import_human.py --who maya --carry export --metahuman metahuman"

--carry      folder of `carry` (or of `export` and `import`): rigged mesh with face shapes, materials with its maps, lighter copies, the hair as a Groom
--metahuman  folder of `metahuman`: <who>_face.dna and <who>_body.dna become a MetaHuman Character (plugin MetaHumanCharacter)
Either may be left out. Everything lands in /Game/Humans/<who>.
"""
import argparse
import os
import sys

import unreal

LIB = unreal.EditorAssetLibrary
MAT = unreal.MaterialEditingLibrary
TOOLS = unreal.AssetToolsHelpers.get_asset_tools()
P = unreal.MaterialProperty


def bring(path, home):
    task = unreal.AssetImportTask()
    task.filename, task.destination_path = path, home
    task.automated = task.replace_existing = task.save = True
    TOOLS.import_asset_tasks([task])


def assets(home, kind):
    return [a for a in map(unreal.load_asset, LIB.list_assets(home)) if isinstance(a, kind)]


def material(home, name, model, maps, numbers, **flags):
    """A new material: `maps` property -> texture, `numbers` property -> value."""
    if LIB.does_asset_exist(f"{home}/{name}"):
        LIB.delete_asset(f"{home}/{name}")
    m = TOOLS.create_asset(name, home, unreal.Material, unreal.MaterialFactoryNew())
    m.set_editor_property("shading_model", model)
    for key, value in flags.items():
        m.set_editor_property(key, value)
    for y, (prop, tex) in enumerate(maps.items()):
        node = MAT.create_material_expression(m, unreal.MaterialExpressionTextureSample, -600, y * 300)
        node.texture = tex
        if prop == P.MP_NORMAL:
            node.sampler_type = unreal.MaterialSamplerType.SAMPLERTYPE_NORMAL
        MAT.connect_material_property(node, "RGB", prop)
    for y, (prop, value) in enumerate(numbers.items()):
        node = MAT.create_material_expression(m, unreal.MaterialExpressionConstant, -300, y * 100)
        node.set_editor_property("r", value)
        MAT.connect_material_property(node, "", prop)
    return m


def done(m):
    if "-nullrhi" not in unreal.SystemLibrary.get_command_line():     # without a renderer it is compiled when first seen
        MAT.recompile_material(m)
    LIB.save_loaded_asset(m)
    return m


def bring_carried(folder, who, home):
    bring(f"{folder}/{who}.gltf", home)
    for lod in (1, 2):
        if os.path.exists(f"{folder}/{who}_lod{lod}.gltf"):
            bring(f"{folder}/{who}_lod{lod}.gltf", f"{home}/LOD{lod}")
    mesh = next(a for a in assets(home, unreal.SkeletalMesh) if "/LOD" not in a.get_path_name())
    maps = {t.get_name(): t for t in assets(home, unreal.Texture2D)}
    skin_light = TOOLS.create_asset("SP_Skin", home, unreal.SubsurfaceProfile, unreal.SubsurfaceProfileFactory()) \
        if not LIB.does_asset_exist(f"{home}/SP_Skin") else unreal.load_asset(f"{home}/SP_Skin")
    look = {}
    for slot, part in (("M_Skin", "face"), ("M_Body", "body")):
        if f"{who}_{part}_c" not in maps:   # a project character keeps the materials of its glTF
            continue
        look[slot] = done(material(
            home, f"M_{who}_{part}", unreal.MaterialShadingModel.MSM_SUBSURFACE_PROFILE,
            {P.MP_BASE_COLOR: maps[f"{who}_{part}_c"], P.MP_NORMAL: maps[f"{who}_{part}_n"]},
            {P.MP_ROUGHNESS: 0.47, P.MP_SPECULAR: 0.4, P.MP_OPACITY: 0.3},
            subsurface_profile=skin_light, used_with_skeletal_mesh=True, used_with_morph_targets=True))
    slots = list(mesh.materials)
    for s in slots:
        if str(s.material_slot_name) in look:
            s.material_interface = look[str(s.material_slot_name)]
    mesh.set_editor_property("materials", slots)
    LIB.save_loaded_asset(mesh)

    groom = None
    if os.path.exists(f"{folder}/{who}_hair.abc"):
        bring(f"{folder}/{who}_hair.abc", home)
        groom = assets(home, unreal.GroomAsset)[0]
        # the file brings its own guides
        groups = list(groom.get_editor_property("hair_groups_interpolation"))
        for g in groups:
            s = g.get_editor_property("interpolation_settings")
            s.set_editor_property("guide_type", unreal.GroomGuideType.IMPORTED)
            g.set_editor_property("interpolation_settings", s)
        groom.set_editor_property("hair_groups_interpolation", groups)
        LIB.save_loaded_asset(groom)
        hair = material(home, f"M_{who}_hair", unreal.MaterialShadingModel.MSM_HAIR, {},
                        {P.MP_ROUGHNESS: 0.38, P.MP_SPECULAR: 0.4}, used_with_hair_strands=True)
        node = MAT.create_material_expression(hair, unreal.MaterialExpressionHairAttributes, -600, 0)
        MAT.connect_material_property(node, "BaseColor", P.MP_BASE_COLOR)
        done(hair)
    return mesh, groom


def bring_metahuman(folder, who, home):
    face, body = (os.path.abspath(f"{folder}/{who}_{part}.dna") for part in ("face", "body"))
    path = f"{home}/MHC_{who}"
    if LIB.does_asset_exist(path):
        LIB.delete_asset(path)
    human = TOOLS.create_asset(f"MHC_{who}", home, unreal.MetaHumanCharacter,
                               unreal.new_object(type=unreal.MetaHumanCharacterFactoryNew))
    maker = unreal.get_editor_subsystem(unreal.MetaHumanCharacterEditorSubsystem)
    if not maker.try_add_object_to_edit(human):
        raise RuntimeError(f"{path} is open for editing already")
    try:
        whole = unreal.ImportFromDNAParams()
        whole.set_editor_property("import_whole_rig", True)
        for what, answer in (("body", maker.import_body_whole_rig(human, body, face)),
                             ("face", maker.import_from_face_dna(human, face, whole))):
            if answer != unreal.ImportErrorCode.SUCCESS:
                raise RuntimeError(f"MetaHuman Creator refused the {what}: {answer}")
        LIB.save_loaded_asset(human)
    finally:
        maker.remove_object_to_edit(human)
    return human


def bring_human(who, carry="", metahuman=""):
    home = f"/Game/Humans/{who}"
    got = {}
    if carry:
        got["mesh"], got["groom"] = bring_carried(carry.replace("\\", "/"), who, home)
    if metahuman:
        got["metahuman"] = bring_metahuman(metahuman, who, home)
    unreal.log(f"BLOOD_RENDER brought in {who}: " + ", ".join(f"{k} {v.get_path_name()}" for k, v in got.items() if v))
    return got


if __name__ == "__main__":
    ask = argparse.ArgumentParser()
    ask.add_argument("--who", required=True)
    ask.add_argument("--carry", default="")
    ask.add_argument("--metahuman", default="")
    a = ask.parse_args(sys.argv[1:])
    bring_human(a.who, a.carry, a.metahuman)
