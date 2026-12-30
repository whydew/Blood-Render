# human_blood

A character creator, editor, sculptor, rigger, texture baker and renderer in **Blood 0.0.25**, built for AI agents that make people for Unreal Engine 5. Modeling needs no Unreal, Blender or Python. Unreal comes in once, at the end, to import the result.

- [STATUS.md](STATUS.md): what was done last and what is open.
- [PORTS.md](PORTS.md): outside repos worth porting to Blood, their licences and the order to do them in.

## Three ways to make a character

| Way | Start from | Looks like | Commands |
|---|---|---|---|
| **Project** | a JSON file and a preset | a simple mannequin, for proportions, colours and pipeline tests; or your own `.obj`/`.gltf` as `base_mesh` | `new`, `apply`, `export` |
| **Sculpt** | a GNM head or body pack | real anatomy, painted skin, simple hair | `sculpt`, `hair` |
| **Fitted** | a folder of fitted parts and painted maps | the best quality here: single hairs, lit skin, drawn muscle form | `studio`, `carry` |

## Build (Windows)

```powershell
$env:BLOOD_CC = 'D:\Tools\llvm-20.1.8\bin\clang.exe'
$env:PATH = "D:\Tools\llvm-20.1.8\bin;D:\Tools\blood-0.0.25\bin;$env:PATH"
cd human_blood
blood check --all-errors
blood build human_blood.cli.main -o human_blood.exe
```

There is no test suite. `blood check`, `validate`, `measure` and the checks printed by `carry` are the tests. `human_blood.exe help` lists every command and option.

## Project characters

```powershell
.\human_blood.exe schema                                      # every field, as JSON
.\human_blood.exe new hero.json --preset nora --name hero
.\human_blood.exe apply hero.json patch.json --json           # batch edit and a preview PNG
.\human_blood.exe validate hero.json --json
.\human_blood.exe compare before.json hero.json --out diff.png
.\human_blood.exe measure hero.json                           # checks, girths, face proportions
.\human_blood.exe render hero.json --view head --out head.png # add --tex-dir DIR --ssaa for your own maps
.\human_blood.exe pose hero.json --pose walk --out walk.png
.\human_blood.exe frames hero.json --anim run --count 6 --out frames
.\human_blood.exe export hero.json --out out --size 512       # obj, rigged glTF, maps, previews, manifest
```

A patch looks like this:

```json
{"set": {"height_m": 1.75, "shirt.color": "#3b5a78"}}
```

- `apply` skips field names it does not know and still says `"ok": true`. Compare `applied` with the number of edits you sent. `set` does stop on an unknown field.
- `presets` lists 29 names for compatibility with `ue5-human-kit`. Only `walter`, `nora` and `omar` have proportions of their own; every other name gives the default body.
- `lm add|list|rm` moves parts of the face by named landmarks, and `edit` opens an interactive session.

## `ue5-human-kit` commands

These read the kit's `humans/<who>.py` files. The kit itself does not call this program yet.

```powershell
.\human_blood.exe init --project MyGame.uproject --route metahuman --quality high
.\human_blood.exe check cole
.\human_blood.exe import cole --project MyGame.uproject --editor UnrealEditor-Cmd.exe --json
```

`import` prepares the files and prints the Unreal command. `ue_bridge/import_manifest.py` brings them in as a static mesh, `SM_<who>`, and has not been tested in a live editor. For a skinned mesh, import the `.gltf` in Unreal.

## Sculpting GNM heads and bodies

```powershell
.\human_blood.exe sculpt gnm_pack_v2.bin --id 0:2.5,1:-2.0,3:1.8 --expr 0:1.2,4:1.0 --hair bob --out sculpted.png --size 480
.\human_blood.exe hair gnm_pack_v2.bin --style wavy --out hair_out
```

- Packs are made from [google/GNM](https://github.com/google/GNM) (Apache-2.0) data. Neither the packs nor a script that makes them is in this repository; `gnm.blood` describes the `GNM2` layout.
- `sculpt` writes a picture, an `.obj` and maps, not a rigged glTF. GNM's own joints, weights and UVs are not used yet.
- `hair` writes strands (`.obj`, `.json`) and hair cards (`.obj`).

## Fitted characters

Works from a folder of fitted parts (`<who>_<part>_{v,t,uv,m}.bin`), their painted maps and the approved body drawing (`<who>_body_sheet.png`). The folder can be anywhere and is not in this repository.

```powershell
.\human_blood.exe studio fit --who maya --sheet body --out body.png --scale 2 --ss 3 --lights 80   # four full-length views
.\human_blood.exe studio fit --who maya --sheet bust --out bust.png --scale 2 --ss 3 --lights 80   # three heads
.\human_blood.exe carry fit --who maya --out export --size 2048                                    # rigged glTF, maps and 10 checks
```

For a quick look use `--scale 0.5 --ss 2 --lights 24`. Many corrections in `sheet.blood` and the half-up hair in `groom.blood` were made for Maya, so another person needs their own.

## Limits

- Exported hair is cards. The single hairs seen in `studio` cannot be exported as an Unreal Groom yet.
- The rig has 17 bones: no fingers, no face.
- The glTF has no expression shapes, levels of detail or cloth physics.
- Skirt cloth settles on simple springs and does not collide with the body.
- `load_mh_target` (MakeHuman shapes) works in code but no command uses it.

## Modules

| File | Purpose |
|---|---|
| `main.blood` | The commands |
| `agent.blood` | `schema` and `apply` |
| `kit.blood` | Reads `humans/<who>.py`, preset names, `humans/settings.json` |
| `scene.blood` | The project file, presets, colours, landmarks, manifest |
| `mesh.blood` | The mannequin, landmark deformation, `.obj` in and out |
| `rig.blood` | 17-bone skeleton with Unreal mannequin names, automatic weights, poses |
| `gltf.blood` | Rigged glTF 2.0 out, glTF in |
| `png.blood` | PNG in and out |
| `raster.blood` | Preview renderer: GGX, skin scattering, ACES, turnarounds, filmstrips |
| `paint.blood` | Procedural skin, face, eye, hair and cloth maps |
| `gnm.blood` | Loads and shapes `GNM1`/`GNM2` packs |
| `target.blood` | Loads and applies MakeHuman `.target` shapes |
| `wardrobe.blood` | Skirts, hair cards, hat, glasses, simple hair for `sculpt` |
| `cloth.blood` | Spring solver for skirts |
| `hair_suite.blood` | Strands for `hair`: curls, settling on the skull, cards. Inspired by the repos in PORTS.md, not ported from them |
| `measure.blood` | Mesh and weight checks |
| `figure.blood` | Girths from front and side outlines |
| `likeness.blood` | Face proportions, similarity score, fitting step |
| `surf.blood` | Fitted parts: loading, normals, and shaping of body and clothes |
| `groom.blood` | Half-up hair in locks and single hairs, wisps, eyelashes |
| `studio.blood` | Renderer for `studio`: area lights, shadows, skin, eyes, hair, cloth, nails |
| `sheet.blood` | The body and portrait sheets: parts, corrections, cameras |
| `export.blood` | `carry`: fitted parts and hair cards on the rig, maps, checks |
| `ue_bridge/import_manifest.py` | Imports a manifest inside Unreal |
