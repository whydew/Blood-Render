# human_blood

A character creator, editor, sculptor, rigger, texture baker and renderer in **Blood 0.0.25**, built for AI agents that make people for Unreal Engine 5. Modeling needs no Unreal, Blender or Python. Unreal comes in once, at the end, to import the result.

- [STATUS.md](STATUS.md): what was done last and what is open.
- [PORTS.md](PORTS.md): outside repos worth porting to Blood, their licences and the order to do them in.

## Three ways to make a character

| Way | Start from | Looks like | Commands |
|---|---|---|---|
| **Project** | a JSON file and a preset | a simple mannequin, for proportions, colours and pipeline tests; or your own `.obj`/`.gltf` as `base_mesh` | `new`, `apply`, `export` |
| **Sculpt** | a GNM head or body pack | real anatomy, painted skin, simple hair, 64 joints with fingers | `sculpt`, `hair` |
| **Fitted** | a folder of fitted parts and painted maps | the best quality here: single hairs, lit skin, drawn muscle form, expressions | `studio`, `carry` |

## Build (Windows)

```powershell
$env:BLOOD_CC = 'D:\Tools\llvm-20.1.8\bin\clang.exe'
$env:PATH = "D:\Tools\llvm-20.1.8\bin;D:\Tools\blood-0.0.25\bin;$env:PATH"
cd human_blood
blood check --all-errors
blood build human_blood.cli.main -o human_blood.exe
```

`blood test` runs the tests inside the modules. `validate`, `measure` and the checks printed by `carry` test the characters themselves. `human_blood.exe help` lists every command and option.

## Live review on Windows

Build Blood as above. On Windows, creating, editing or rendering a project through the CLI opens Blood Review automatically. Each working T3 thread gets one window, with a tab per project even across folders. The first launch compiles the small desktop host with the Windows .NET Framework compiler. It shows its page in Microsoft Edge WebView2, which Windows 11 includes. The window follows the Windows light or dark setting. Set `BLOOD_REVIEW=0` for unattended builds.

```powershell
New-Item -ItemType Directory -Force review/live
.\human_blood.exe new review/live/hero.json --preset nora --name Hero
.\human_blood.exe set review/live/hero.json shoulder_scale 1.1 --no-render
```

For manual folder monitoring, run `.\review\Review.cmd .\review\live` with the directory you want to watch. Each saved Blood project gets a named tab. The viewer invokes Blood for the current angle on project or base mesh changes. Relative mesh paths resolve from `human_blood`. Use `--no-render` on edits to skip redundant preview sheets. Other pipelines can overwrite a PNG in the same folder. A `*_turntable_strip.png` from `frames --anim turntable` rotates through its panels. A single PNG supports pan, zoom and markup.

Drag to orbit a project through 360° on both axes, or drag the timeline under the render. Hover the timeline to preview an angle. Its yellow ticks are angles with a reference picture. Drag the X/Y/Z compass to orbit, or click one of its ends to look from that side. Right-drag to pan, scroll to zoom, and press **F** to fit. **R**, **P** and **D** pick Rotate, Pan and Draw, and **Space** turns the character all the way round. Drag the gaps between panels to resize them. Blood streams 384 px frames while dragging, 640 px while spinning and 1280 px at rest. The CLI accepts `render hero.json --view yaw:45:30` for 45° yaw and 30° pitch.

Choose **Draw** to trace freehand and **Ctrl+Z** to remove the last stroke. A red ring on a tab means it holds feedback you have not sent. If a render changes mid-review, your note keeps the earlier picture, shown under the note field. Send it, or press **×** there to use the new render.

Drop files anywhere on the Feedback panel to send them with a note, paste a picture into the note, or use the paperclip. Any type works, up to 50 MB each. Folders do not. Once the note has words, a file also joins the sentence at the caret. Deleting it there keeps it attached.

Select Low, Normal, High or Urgent and send with the button or **Ctrl+Enter**. Each submission saves a JSON note and full-resolution marked PNG in `review/.review/<thread>/inbox/` for automatic windows or the watched folder's `inbox` for manual windows. The app uses the launching process's `T3CODE_THREAD_ID` or a thread GUID supplied as the second launcher argument. Without either it saves locally. T3 queues a busy thread's message for its next turn. Priority guides the agent's handling order. A delivery error leaves the files in place.

Attached files are saved beside the note in `<note id>.files/`, and the JSON lists them under `attachments` as paths relative to itself. In the note text, a file name in square brackets, such as `[pose side.png]`, marks where the reviewer placed that file.

Agents should read the note, matching image and attachments, check the revision against the current work, process pending notes for their thread in descending priority, and move handled pairs, with their `.files` folder, to `inbox/addressed/`. The viewer lists sent notes under the note field and marks a note **Handled** once its pair is moved.

### Change how it looks

The page in `review/ui` is React with [shadcn/ui](https://ui.shadcn.com) components. Its greys, type and seek bar come from StreamBridge. `review/Review.cs` only watches files, runs Blood, saves feedback and notifies T3. Attachments are adapted from [T3 Code](https://github.com/pingdotgg/t3code), with its MIT license in `review/ui/src/t3code`. Keep the greys untinted, so they cannot shift how skin and cloth look, and keep red for what the reviewer drew.

```powershell
cd review/ui
npm install
npm run build      # writes dist/index.html. Commit it, so nobody needs Node to open the viewer
```

`review/webview2` holds three files from Microsoft's `Microsoft.Web.WebView2` package, version 1.0.4402.50, with its license.

### Compare against pictures or drawings

The agent records the PNGs or JPEGs it uses for modeling. Blood Review opens those originals next to the render and selects the nearest view as you rotate. Paths resolve relative to the model file. The reference panel can sit beside the render or wipe across it, and **×** closes it. Feedback records the visible picture's local path.

```powershell
.\human_blood.exe new hero.json --picture front pictures/portrait.png --picture three pictures/angle.jpg --picture side pictures/profile.png
```

For an existing project, update its `pictures` object or pass a patch like this to `apply`. The patch replaces the entire map. An empty map clears it.

```json
{"set":{"pictures":{"front":"pictures/portrait.png","45_20":"pictures/looking-down.jpg","back":"pictures/rear.png"}}}
```

Kit person files with literal `pictures = dict(front="...", three="...", side="...", body="...", body_side="...")` paths work directly. `three` means 45° and `side` means 90°. Use `left` or a numeric angle for the other side. When face and body views share a direction, use **Body** or **Face** to switch.

For extra local images, rotate to the matching angle and choose **Add a picture for this angle** in the reference panel, or **Add reference** in the toolbar when there is none yet. The viewer also checks the source file's sibling folder, for example `hero.json.refs/`, about once a second. These copies are ignored by Git. Use this folder for standalone renders without a model file.

| Filename stem | View |
|---|---|
| `front`, `right`, `back`, `left` | Yaw 0°, 90°, 180°, 270° at level pitch |
| `top`, `bottom` | Pitch 90°, −90° |
| `45_20`, `315_-15` | Yaw and pitch in whole degrees, separated by an underscore |

Use one picture per direction. Replace or remove the file in that folder to update a reference. The viewer selects an existing image by camera direction and leaves the original drawing unchanged.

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
.\human_blood.exe pack-gnm gnm_body.npz gnm_body.bin
.\human_blood.exe sculpt gnm_body.bin --id 0:2.5,1:-2.0,3:1.8 --expr 0:1.2,4:1.0 --hair bob --out sculpted.png --size 480
.\human_blood.exe hair gnm_body.bin --style wavy --out hair_out
```

- `pack-gnm` turns the `gnm_body.npz` or `gnm_head.npz` of [google/GNM](https://github.com/google/GNM) (Apache-2.0) into a pack. Neither is in this repository. Older `GNM1` and `GNM2` packs still load, without joints.
- `sculpt` writes a picture, an `.obj`, maps and, from a new pack, a rigged `.gltf` with GNM's own joints and weights.
- `hair` writes the single hairs as an Unreal Groom (`hair_<style>.abc`) and hair cards (`.obj`).

## Fitted characters

Works from a folder of fitted parts (`<who>_<part>_{v,t,uv,m}.bin`) and their painted maps. The folder can be anywhere and is not in this repository.

```powershell
.\human_blood.exe studio fit --who <who> --sheet body --out body.png --scale 2 --ss 3 --lights 80   # four full-length views
.\human_blood.exe studio fit --who <who> --sheet bust --out bust.png --scale 2 --ss 3 --lights 80   # three heads
.\human_blood.exe carry fit --who <who> --out export --size 2048                                    # rigged glTF, maps and checks
```

For a quick look use `--scale 0.5 --ss 2 --lights 24`. `carry` and `studio` print which look file they used.

### The look file: what is particular to one person

`studio` and `carry` read `<who>_look.json` from the folder of fitted parts, or the file given with `--look`. Without one, the parts and pictures are used as they come, with brown eyes and brown hair. Every field is optional, and a misspelled field stops the command. Start small:

```json
{"iris": [96, 118, 138], "brows_linear": [0.09, 0.055, 0.032], "hair": {"linear": [0.34, 0.23, 0.12]}}
```

[`looks/maya.json`](looks/maya.json) is a full example. Copy it next to her parts as `maya_look.json`, or pass `--look looks/maya.json`. Its shape corrections fit her body only, so do not reuse them for someone else.

| Field | What it sets |
|---|---|
| `iris`, `skin` | Colours, sRGB 0 to 255. `skin` replaces the body picture's colour with one tone and hides tattoos |
| `brows_linear` | Eyebrow colour, linear 0 to 1 |
| `hair` | `linear` colour, `fringe_linear`, `hairline`, `tie`, `puff`, `ends`, `tail`, `taper`, `forward`, `gain` |
| `bust_hair`, `body_hair` | The same fields, for one sheet only. `carry` uses `body_hair` |
| `head` | Paint to take out of the face picture: `cap_linear` (a grey painted hair cap), `lid_linear` (painted lashes), `band` (a dark band under the jaw). `grain` is the corner of a clean 300 px square of skin. Shape: `nostrils`, `bridge`, `jaw`, `jaw_out`, `jaw_in` |
| `body` | Shape: `arms_back`, `smooth`, `shorts`, `legs`, `thighs`, `knees`, `feet`, `hips`, `seat`. Paint: `drawing` lays the creases of `<who>_body_sheet.png` over the skin, `tips` places nails and hand detail, `top_gain`, `legs_gain`, `mirror_legs` |

The only hairstyle for fitted characters is half-up. Another style needs code in `groom.blood`.

`carry` writes into `--out`:

| File | What |
|---|---|
| `<who>.gltf` | The full character: 17 bones, up to 4 a point, hair as cards |
| `<who>_lod1.gltf`, `<who>_lod2.gltf` | Lighter copies, about 36% and 9% of the triangles, for further away. Import them as LODs 1 and 2 |
| `<who>_hair.abc` | The single hairs as an Unreal Groom, in place of the cards |
| `*.png`, `measured.json` | Maps, and the result of the checks |

For expressions, make a pack once from the `FaceXModel` folder of [ICT-FaceKit](https://github.com/USC-ICT/ICT-FaceKit) (MIT) and hand it to `carry`:

```powershell
.\human_blood.exe pack-faces ICT-FaceKit\FaceXModel faces.bin
.\human_blood.exe carry fit --who <who> --out export --faces faces.bin
```

The glTF then has 53 face shapes with ARKit's names (`eyeBlinkLeft`, `jawOpen`, `mouthSmileRight`, ...), in LOD 1 too. It needs a face with open eyes and a closed mouth.

## Limits

- Fitted characters have 17 bones: no fingers. Only GNM characters have them.
- `lod2` has no expressions and no eyelashes.
- A closed eyelid shows the dark lash line painted into the skin map, stretched.
- There is no cloth physics. Skirt cloth settles on simple springs and does not collide with the body.
- `load_mh_target` (MakeHuman shapes) works in code but no command uses it.

## Modules

| File | Purpose |
|---|---|
| `main.blood` | The commands |
| `agent.blood` | `schema` and `apply` |
| `kit.blood` | Reads `humans/<who>.py`, preset names, `humans/settings.json` |
| `scene.blood` | The project file, presets, colours, landmarks, manifest |
| `mesh.blood` | The mannequin, landmark deformation, `.obj` in and out |
| `rig.blood` | Skeletons of any size, up to 4 bones a point; the 17-bone one with Unreal mannequin names, automatic weights, poses |
| `gltf.blood` | Rigged glTF 2.0 with face shapes out, glTF in |
| `abc.blood` | Unreal Groom (Alembic) out |
| `npz.blood` | NumPy `.npz` in |
| `nearest.blood` | Nearest place on a surface, and a surface seen from in front |
| `png.blood` | PNG in and out |
| `raster.blood` | Preview renderer: GGX, skin scattering, ACES, turnarounds, filmstrips |
| `paint.blood` | Procedural skin, face, eye, hair and cloth maps |
| `gnm.blood` | Makes, loads and shapes GNM packs, with their joints and weights |
| `target.blood` | Loads and applies MakeHuman `.target` shapes |
| `wardrobe.blood` | Skirts, hair cards, hat, glasses, simple hair for `sculpt` |
| `cloth.blood` | Spring solver for skirts |
| `hair_suite.blood` | The five styles of `hair`: roots, falling, settling on the skull |
| `strand.blood` | Work on any single hairs: locks, curls, thin ends, cards |
| `measure.blood` | Mesh and weight checks |
| `figure.blood` | Girths from front and side outlines |
| `likeness.blood` | Face proportions, similarity score, fitting step |
| `surf.blood` | Fitted parts: loading, normals, and shaping of body and clothes |
| `groom.blood` | Half-up hair in locks and single hairs, wisps, eyelashes |
| `look.blood` | The look file: what is particular to one fitted person |
| `studio.blood` | Renderer for `studio`: area lights, shadows, skin, eyes, hair, cloth, nails |
| `sheet.blood` | The body and portrait sheets: parts, the look applied to them, cameras |
| `hand.blood`, `iris.blood`, `brow.blood` | Creases, knuckles and veins of the hands; painted irises; eyebrow hairs |
| `transfer.blood` | Clothes take their weights from the skin under them |
| `expression.blood` | Face shapes carried over from another face |
| `simplify.blood` | Fewer triangles for lighter copies |
| `export.blood` | `carry`: fitted parts and hair cards on the rig, maps, lighter copies, checks |
| `ue_bridge/import_manifest.py` | Imports a manifest inside Unreal |
