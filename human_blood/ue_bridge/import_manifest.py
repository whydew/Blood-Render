"""Thin Unreal Engine 5 importer bridge for human_blood manifests.

Not Blood: it must run inside Unreal's own Python.

Called inside UnrealEditor-Cmd:
  UnrealEditor-Cmd.exe MyProject.uproject -run=pythonscript \
    -script="ue_bridge/import_manifest.py --manifest path/to/who_manifest.json"
"""
import argparse
import json
import os
import sys

import unreal


def _ensure_material(home, name, base_color, roughness, sss=0.0):
    tools = unreal.AssetToolsHelpers.get_asset_tools()
    lib = unreal.EditorAssetLibrary
    mel = unreal.MaterialEditingLibrary
    path = f"{home}/{name}"
    mat = lib.load_asset(path) if lib.does_asset_exist(path) else tools.create_asset(
        name, home, unreal.Material, unreal.MaterialFactoryNew()
    )
    if sss > 0.0:
        mat.set_editor_property("shading_model", unreal.MaterialShadingModel.MSM_SUBSURFACE_PROFILE)
    c_node = mel.create_material_expression(mat, unreal.MaterialExpressionVectorParameter, -300, -100)
    c_node.set_editor_property("parameter_name", "BaseColor")
    c_node.set_editor_property("default_value", unreal.LinearColor(base_color[0], base_color[1], base_color[2], 1.0))
    mel.connect_material_property(c_node, "", unreal.MaterialProperty.MP_BASE_COLOR)

    r_node = mel.create_material_expression(mat, unreal.MaterialExpressionScalarParameter, -300, 100)
    r_node.set_editor_property("parameter_name", "Roughness")
    r_node.set_editor_property("default_value", float(roughness))
    mel.connect_material_property(r_node, "", unreal.MaterialProperty.MP_ROUGHNESS)

    mel.recompile_material(mat)
    lib.save_asset(path)
    return mat


def import_manifest(manifest_path):
    with open(manifest_path, "r", encoding="utf-8") as f:
        doc = json.load(f)

    name = doc["name"]
    home = f"/Game/Humans/{name}"
    base_dir = os.path.dirname(os.path.abspath(manifest_path))
    obj_path = os.path.join(base_dir, doc["geometry"]["obj"])

    mats = {}
    for slot_name, spec in doc.get("materials", {}).items():
        mats[slot_name] = _ensure_material(
            home,
            slot_name,
            spec.get("base_color", [0.8, 0.8, 0.8]),
            spec.get("roughness", 0.6),
            spec.get("sss", 0.0),
        )

    task = unreal.AssetImportTask()
    task.filename = obj_path
    task.destination_path = home
    task.destination_name = f"SM_{name}"
    task.replace_existing = True
    task.automated = True
    task.save = True
    unreal.AssetToolsHelpers.get_asset_tools().import_asset_tasks([task])

    mesh = unreal.EditorAssetLibrary.load_asset(f"{home}/SM_{name}")
    if mesh:
        for i, mat_slot in enumerate(mesh.get_editor_property("static_materials")):
            slot_key = str(mat_slot.material_slot_name)
            if slot_key in mats:
                mesh.set_material(i, mats[slot_key])
        unreal.EditorAssetLibrary.save_asset(f"{home}/SM_{name}")

    unreal.log(f"HUMAN_BLOOD imported {name} -> {home}/SM_{name} ({len(mats)} materials)")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--manifest", required=True)
    args, _ = parser.parse_known_args(sys.argv[1:])
    import_manifest(args.manifest)


if __name__ == "__main__":
    main()
