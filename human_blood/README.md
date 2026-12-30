# human_blood

Standalone **Blood 0.0.25** character creator, editor, sculptor, rigger, PBR texture baker, and software renderer — designed for AI agents building Unreal Engine 5 characters with **zero dependency on Unreal Engine, Blender, or Python** during modeling.

> Unreal is only touched at the very end when you choose to run `ue_bridge/import_manifest.py` or import the exported rigged `.gltf`/`.bin` + PBR PNGs into UE5.

## Quick start (Windows)

```powershell
$env:BLOOD_CC = 'D:\Tools\llvm-20.1.8\bin\clang.exe'
$env:PATH = "D:\Tools\llvm-20.1.8\bin;D:\Tools\blood-0.0.25\bin;$env:PATH"
cd human_blood
blood check --all-errors
blood build human_blood.cli.main -o human_blood.exe
```

## Agent workflow

```powershell
.\human_blood.exe schema                                      # self-describing JSON API contract
.\human_blood.exe new hero.json --preset nora --name hero     # create editable character project
.\human_blood.exe apply hero.json patch.json --json           # atomic batch edit + turnaround PNG
.\human_blood.exe validate hero.json --json                   # PASS/FAIL geometry & NaN checks
.\human_blood.exe compare before.json hero.json --out diff.png
.\human_blood.exe measure hero.json                           # measure.py + figure + face metrics
.\human_blood.exe pose hero.json --pose walk --out walk.png
.\human_blood.exe frames hero.json --anim run --count 6 --out frames
.\human_blood.exe export hero.json --out out --size 512       # obj + rigged glTF 2.0 + PBR PNGs + strips + manifest
```

## `ue5-human-kit` drop-in CLI

```powershell
.\human_blood.exe init --project MyGame.uproject --route metahuman --quality high
.\human_blood.exe presets                                     # list 29 preset names
.\human_blood.exe check cole                                  # reads humans/cole.py or humans/cole.json
.\human_blood.exe import cole --project MyGame.uproject --editor UnrealEditor-Cmd.exe --json
```

## Native `GNM2` anatomical head sculpting

```powershell
.\human_blood.exe sculpt gnm_pack_v2.bin --id 0:2.5,1:-2.0,3:1.8 --expr 0:1.2,4:1.0 --hair bob --out sculpted.png --size 480
```

## Fitted characters: `studio` and `carry`

Works from a folder of fitted parts (`<who>_<part>_{v,t,uv,m}.bin`), their painted maps and the approved body drawing (`<who>_body_sheet.png`, whose creases and muscle shading go onto the skin). The folder is not in this repository.

```powershell
.\human_blood.exe studio fit --sheet body --out body.png --scale 2 --ss 3 --lights 80   # four full-length views
.\human_blood.exe studio fit --sheet bust --out bust.png --scale 2 --ss 3 --lights 80   # three heads
.\human_blood.exe carry fit --out export --size 2048                                    # rigged glTF 2.0 + maps, then every check
```

## Modules

| File | Purpose |
|---|---|
| `main.blood` | CLI (`init`, `new`, `check`, `import`, `presets`, `info`, `set`, `lm`, `apply`, `validate`, `measure`, `bake`, `render`, `compare`, `pose`, `frames`, `sculpt`, `export`, `schema`, `edit` REPL) |
| `scene.blood` | `Character` project model (`human_blood.project/v1`), presets, colors, RBF landmarks, UE5 manifest JSON, UTF-8 BOM stripping |
| `mesh.blood` | Procedural mannequin builder, RBF landmark deformation, Wavefront `.obj` import/export with `vt` & `usemtl` |
| `rig.blood` | 17-bone UE-mannequin-named skeleton, region-guarded auto skin weights, LBS posing (`idle`, `tpose`, `walk`, `run`) |
| `gltf.blood` | Rigged glTF 2.0 exporter (`POSITION`, `NORMAL`, `TEXCOORD_0`, `JOINTS_0`, `WEIGHTS_0`, `inverseBindMatrices`, `skins`) + pure-Blood `load_gltf` importer |
| `raster.blood` | Software PBR renderer: GGX specular, Schlick Fresnel, dual-lobe skin SSS, ACES Filmic tone mapping, live UV `TextureSet` + normal-map sampling, 2×2 SSAA, turnaround/compare/filmstrip composers |
| `paint.blood` | Procedural PBR texture baker: smooth bilinear skin/face maps (lips, brows, blush, eye-socket AO, micro-pores), radial fibrous iris/sclera eye map, hair strands, woven cloth |
| `gnm.blood` | Native `GNM1`/`GNM2` binary blendshape loader & evaluator (`template + id_basis + expr_basis`) |
| `wardrobe.blood` | Flared skirts (with gravity cloth drape), layered hair cards, fitted GNM scalp hair (`--hair`), accessories (`hat`, `glasses`) |
| `cloth.blood` | Damped Verlet/Gauss-Seidel cloth spring solver |
| `measure.blood` | Topology, floor, material-order, weight-normalization, triangle, and distinctness checks (`measured.json`) |
| `figure.blood` | Front/side silhouette row rasterization and bust/waist/hips/thigh/calf girth measurements |
| `likeness.blood` | Face proportion metrics, similarity score, and proportional fitting step |
| `kit.blood` | `$ue5-human-kit` `humans/<who>.py` parser, 29 preset list, `humans/settings.json` writer |
| `agent.blood` | Self-describing `schema_json()` and atomic `apply_patch_file()` |
| `surf.blood` | Fitted parts: loading, normals, welding, and the shaping of seat, legs, feet, hems, straps, jaw and nose |
| `groom.blood` | Half-up hair in locks and single strands, temple wisps, eyelashes |
| `studio.blood` | Strand and skin renderer for the sheets: area lights, shadow maps, skin, eyes, cloth, nails; lays the drawn form onto the skin map |
| `sheet.blood` | The body and portrait sheets: which parts, which corrections, which cameras |
| `export.blood` | `carry`: fitted parts and hair cards onto the 17-bone rig, glTF and maps |
| `png.blood` | Pure-Blood 8-bit PNG encoder & decoder (CRC + zlib + all 5 filters) |
| `ue_bridge/import_manifest.py` | Thin UE5 Editor Python adapter for final `.uasset` / material / `SM_<who>` import |
