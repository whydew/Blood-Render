# blood_render

Create, rig and render people and animals in **Blood 0.0.28**. The companion Place engine builds props and buildings and renders them together with posed characters. Both work without Unreal, Blender or Python.

- [Shared scenes](SCENES.md) covers procedural animals, architecture, furniture, camera matching, image comparisons and export checks.

- [STATUS.md](STATUS.md): what was done last and what is open.
- [PORTS.md](PORTS.md): outside repos worth porting to Blood, their licences and the order to do them in.

## Four ways to make a character

| Way | Start from | Looks like | Commands |
|---|---|---|---|
| **Project** | a JSON file and a preset | a simple mannequin, for proportions, colours and pipeline tests; or your own `.obj`, `.gltf` or MetaHuman `.dna` as `base_mesh` | `new`, `apply`, `export` |
| **Sculpt** | a GNM head or body pack | real anatomy, painted skin, simple hair, 64 joints with fingers | `sculpt`, `hair` |
| **Fitted** | a folder of fitted parts and painted maps | the best quality here: single hairs, lit skin, drawn muscle form, expressions | `studio`, `carry` |
| **Sliders** | age, sex, weight, muscle and more | plain but real anatomy in a bodysuit, or in clothes sewn from a pattern | `person` |

Fitted people, slider people and any rigged glTF can then become MetaHumans with `metahuman`.

## Build (Windows)

```powershell
$env:BLOOD_CC = 'D:\Tools\llvm-20.1.8\bin\clang.exe'
$env:PATH = "D:\Tools\llvm-20.1.8\bin;D:\Tools\blood-0.0.28\bin;$env:PATH"
cd blood_render
blood check --all-errors
blood build blood_render.cli.main -o blood_render.exe
```

`blood test` runs the tests inside the modules. `validate`, `measure` and the checks printed by `carry` test the characters themselves. `blood_render.exe help` lists every command and option.

## Use it from an AI client

`blood_render.exe mcp` is a Model Context Protocol server on standard input and output. Build both programs, then register it, here for Claude Code:

```powershell
claude mcp add blood-render -- C:\full\path\blood_render\blood_render.exe mcp
```

Other clients take JSON: `{"mcpServers": {"blood-render": {"command": "C:\\full\\path\\blood_render\\blood_render.exe", "args": ["mcp"]}}}`.

| Tool | What it does |
|---|---|
| `commands` | Every command, option and project field of `blood_render`, or the help of `place` |
| `run` | Runs one command and returns what it printed, its exit code and the pictures named in `show` |

- It finds `skills/place/place.exe` of this repository. `BLOOD_PLACE` names another one.
- Windows cannot overwrite a running program, so rebuild with the server connected by renaming it aside first: `Move-Item blood_render.exe blood_render.old.exe`, then build. Its commands run the new `blood_render.exe` at once, with no reconnect. Delete `blood_render.old.exe` once the client has closed the server.
- One command runs at a time and the client waits for it. Raise the client's time limit for path-traced pictures.
- Pictures over 3.7 MB are not sent: write them smaller.
- Commands write and overwrite the files they are told to, so only connect an agent you trust.
- Scene and patch files must already be on disk. The server has no tool to write them.

## Live review on Windows

Build Blood as above. On Windows, creating, editing or rendering a project through the CLI opens Blood Review automatically. Each working T3 thread gets one window, with a tab per project even across folders. The first launch compiles the small desktop host with the Windows .NET Framework compiler. It shows its page in Microsoft Edge WebView2, which Windows 11 includes. The window follows the Windows light or dark setting. Set `BLOOD_REVIEW=0` for unattended builds.

```powershell
New-Item -ItemType Directory -Force review/live
.\blood_render.exe new review/live/hero.json --preset nora --name Hero
.\blood_render.exe set review/live/hero.json shoulder_scale 1.1 --no-render
```

For manual folder monitoring, run `.\review\Review.cmd .\review\live` with the directory you want to watch. Each saved Blood project gets a named tab. The viewer invokes Blood for the current angle on project or base mesh changes. Relative mesh paths resolve from `blood_render`. Use `--no-render` on edits to skip redundant preview sheets. Other pipelines can overwrite a PNG in the same folder. A `*_turntable_strip.png` from `frames --anim turntable` rotates through its panels. A single PNG supports pan, zoom and markup.

Drag to orbit a project through 360° on both axes, or drag the timeline under the render. Hover the timeline to preview an angle. Its yellow ticks are angles with a reference picture. Drag the X/Y/Z compass to orbit, or click one of its ends to look from that side. Right-drag to pan, scroll to zoom, and press **F** to fit. **R**, **P** and **D** pick Rotate, Pan and Draw, and **Space** turns the character all the way round. Drag the gaps between panels to resize them. Blood streams 384 px frames while dragging, 640 px while spinning and 1280 px at rest. The CLI accepts `render hero.json --view yaw:45:30` for 45° yaw and 30° pitch.

Press **←** and **→** to go through the tabs, or **Ctrl+Tab** while you type a note. When the tabs do not fit, scroll over them with the mouse wheel, or press **All** at their right end to see every picture at once and pick one.

Pick a pose in the row under the render, or step with **[** and **]**, to see where skin or cloth gives. The line above the render names each part that stretches by more than 1 cm and the closest joint; hover it for the exact places. You can orbit in every pose. A character opens at rest, and a note records the pose it was sent from. Characters that only exist as a rigged glTF come as a picture of all poses, see [Trial poses](#trial-poses).

Characters turn on the graphics card, and Blood's own picture takes over when the view rests. The first opening prepares the model and saves it, so the next one is quick.

A person fitted for the `studio` command, with single hairs and real cloth, opens as a project too: `{"schema": "blood_render.project/v1", "name": "Maya", "studio": {"parts": "parts-dir", "who": "maya", "look": "looks/maya.json", "sheet": "body"}}`. `sheet` is `body` or `bust`; `look` can be left out.

Choose **Draw** to trace freehand and **Ctrl+Z** to remove the last stroke. A red ring on a tab means it holds feedback you have not sent. If a render changes mid-review, your note keeps the earlier picture, shown under the note field. Send it, or press **×** there to use the new render.

Drop files anywhere on the Feedback panel to send them with a note, paste a picture into the note, or use the paperclip. Any type works, up to 50 MB each. Folders do not. Once the note has words, a file also joins the sentence at the caret. Deleting it there keeps it attached.

Select Low, Normal, High or Urgent and send with the button or **Ctrl+Enter**. Each submission saves a JSON note and full-resolution marked PNG in `review/.review/<thread>/inbox/` for automatic windows or the watched folder's `inbox` for manual windows. The app uses the launching process's `T3CODE_THREAD_ID` or a thread GUID supplied as the second launcher argument. Without either it saves locally. While the thread is busy or waiting for your answer, Blood Review holds the notes and shows so under each one. When the thread is free it sends one message for everything still in the inbox, and nothing if the agent already handled it. Closing the window sooner puts that one message in T3's queue, except while the agent waits for an answer: then it goes out the next time the window opens. Priority guides the agent's handling order. A delivery error leaves the files in place and is tried again.

Attached files are saved beside the note in `<note id>.files/`, and the JSON lists them under `attachments` as paths relative to itself. In the note text, a file name in square brackets, such as `[pose side.png]`, marks where the reviewer placed that file.

Agents should look in the inbox between steps of long work, because a busy thread gets no message. Read the note, matching image and attachments, check the revision against the current work, process pending notes for their thread in descending priority, and move handled pairs, with their `.files` folder, to `inbox/addressed/`. The viewer lists sent notes under the note field and marks a note **Handled** once its pair is moved.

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
.\blood_render.exe new hero.json --picture front pictures/portrait.png --picture three pictures/angle.jpg --picture side pictures/profile.png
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

### Measure against a picture in millimetres

```powershell
.\blood_render.exe grid hero.json                                             # every picture, zero in the middle of the first
.\blood_render.exe grid hero.json --view front,39_0 --at 0,0.109,1.492 --across 48 --size 640 --out nose.png
```

Every preview does this too: `render`, `set` and `apply` write `<name>_grid.png` beside the picture they render, for any project with `pictures`, and print how each scale is known (`grid` and `scales` with `--json`). `--no-render` skips it. Look at that file after each change, then use `grid` to go close to one spot.

`grid` puts the picture, the model from the same camera, and the outlines of both (picture blue, model red) side by side under one grid, a row per picture. All panels have the same scale, and zero is the same point of the model in every row. The outlines are each figure's edge and its dark shapes. Lines go down to 1 mm as you zoom in.

- `--at` takes a point of the model in metres or a landmark's name. `--move 12,-5` moves it 12 mm right and 5 mm down as the first picture sees it, onto the model's surface.
- `--across` is the width of a panel in millimetres. `--dark 95` sets how dark a shape must be to get an outline.

In Blood Review press **Grid** or **G**. Click a spot to put the zero there, scroll to zoom, turn with the timeline to get the other pictures, and press **F** to start over.

**How true is it?** The model's grid is always exact. A picture's is as good as its camera, so record that where you know it:

```json
{"set":{"picture_cameras":{"front":{"px_per_cm":37.73,"x":621.5,"y":426.9,"at":[0,0.02,1.53],"yaw":1.5,"pitch":-1.0}}}}
```

The model's point `at` (metres) shows at pixel `x`, `y` from the picture's top left corner, and a centimetre is `px_per_cm` pixels. `yaw` and `pitch` may be left out when the picture's name has them. Without a camera, Blood fits the model's outline to the picture's figure. The grid then turns amber and says **approximate**, with how much of the two outlines agrees. Use that for shapes, not for millimetres. It needs a plain background. Cameras have no perspective, so on a photo taken from nearby the scale holds only at the depth it was measured at.

PNG (8-bit) and JPEG pictures work.

### Side-by-side pixel crop

```powershell
.\blood_render.exe crop-compare drawing.png render.png 421 348 445 190 --out eyes.png
.\blood_render.exe crop-compare drawing.png render.png 421 348 445 190 --px-cm 37.73 --out eyes_grid.png
```

Crops the rectangle `(x, y, w, h)` in drawing pixels and writes one PNG with the drawing on the left and the model render on the right, separated by `--gap` white pixels (default `8`). Both PNG (8-bit) and JPEG inputs work.

- **Same size:** copies the exact `(x, y, w, h)` pixels from both images with no resampling.
- **Different sizes:** maps `(x/W, y/H, (x+w)/W, (y+h)/H)` to the matching normalized rectangle in the render and resamples it to `w x h` so both halves line up pixel for pixel. The output prints the mapped render rectangle. This assumes both images share the same framing; if framing or scale differs, align them first or use `grid`.
- **Millimetre grid:** pass `--px-cm PX_PER_CM` (drawing pixels per centimetre, e.g. from `picture_cameras`) to overlay `grid.blood`'s millimetre grid centered on both panels, with matching zero crosshairs and millimetre labels.

## Project characters

```powershell
.\blood_render.exe schema                                      # every field, as JSON
.\blood_render.exe new hero.json --preset nora --name hero
.\blood_render.exe apply hero.json patch.json --json           # batch edit and a preview PNG
.\blood_render.exe validate hero.json --json
.\blood_render.exe compare before.json hero.json --out diff.png
.\blood_render.exe measure hero.json                           # checks, girths, face proportions
.\blood_render.exe render hero.json --view head --out head.png # add --tex-dir DIR --ssaa for your own maps
.\blood_render.exe pose hero.json --pose walk --out walk.png
.\blood_render.exe trials hero.json --out trials.png            # eight poses, and what stretches in each
.\blood_render.exe frames hero.json --anim run --count 6 --out frames
.\blood_render.exe export hero.json --out out --size 512       # obj, rigged glTF, maps, previews, manifest
```

A patch looks like this:

```json
{"set": {"height_m": 1.75, "shirt.color": "#3b5a78"}}
```

- `apply` skips field names it does not know and still says `"ok": true`. Compare `applied` with the number of edits you sent. `set` does stop on an unknown field.
- `presets` lists 29 names for compatibility with `ue5-human-kit`. Only `walter`, `nora` and `omar` have proportions of their own; every other name gives the default body.
- `lm add|list|rm` moves parts of the face by named landmarks, and `edit` opens an interactive session.

## Trial poses

```powershell
.\blood_render.exe trials hero.json --out hero_trials.png
.\blood_render.exe trials person.gltf --out person_trials.png --size 640     # any rigged glTF: carry, person, metahuman, Mixamo, Biped
.\blood_render.exe trials hero.json --pose sumo-squat --out sumo.png          # one pose; the start of its name is enough
```

Rest, arms out, arms up, elbows bent with the head turned, squat, sumo squat, bend and twist, and a moment of a run. Every pose is shown from ahead and from the side, and the command prints what stretches:

```
sumo squat: trousers 10.2 cm near pelvis (1.1, 4.0, 77.4); shirt 1.7 cm near lowerarm_l (-18.7, -5.6, 109.4)
```

- The number is the most any edge of a triangle grows, per material. The place is in cm on the body at rest: x to its right, y ahead, z up.
- A glTF needs the 17 main bones under the names of Unreal, Mixamo or 3ds Max Biped, and a separate `.bin`. It is shown in plain colours, without its textures.
- `hero_trials.json` is written beside the picture and gives Blood Review the pose names and the report. Any other renderer can use the same pair: one panel per pose, side by side, with the front view in its left half, and `{"schema":"blood_render.poses/v1","name":"...","poses":[{"name":"rest","says":""}, ...]}`.
- The list is `trial_poses` in `trials.blood`. A pose added there appears in the command and in Blood Review.

## `ue5-human-kit` commands

These read the kit's `humans/<who>.py` files. The kit itself does not call this program yet.

```powershell
.\blood_render.exe init --project MyGame.uproject --route metahuman --quality high
.\blood_render.exe check cole
.\blood_render.exe import cole --project MyGame.uproject --json
```

`import` writes the person out and brings them into the project with their materials and a walk. See [Into Unreal](#into-unreal).

## Sculpting GNM heads and bodies

```powershell
.\blood_render.exe pack-gnm gnm_body.npz gnm_body.bin
.\blood_render.exe sculpt gnm_body.bin --id 0:2.5,1:-2.0,3:1.8 --expr 0:1.2,4:1.0 --hair bob --out sculpted.png --size 480
.\blood_render.exe hair gnm_body.bin --style wavy --out hair_out
```

- `pack-gnm` turns the `gnm_body.npz` or `gnm_head.npz` of [google/GNM](https://github.com/google/GNM) (Apache-2.0) into a pack. Neither is in this repository. Older `GNM1` and `GNM2` packs still load, without joints.
- `sculpt` writes a picture, an `.obj`, maps and, from a new pack, a rigged `.gltf` with GNM's own joints and weights.
- `hair` writes the single hairs as an Unreal Groom (`hair_<style>.abc`) and hair cards (`.obj`).

## MetaHuman DNA

```powershell
.\blood_render.exe dna SKM_Face.dna                                      # bones and meshes
.\blood_render.exe dna SKM_Face.dna --out face.gltf                      # with its own bones, weights and blend shapes; or .obj
.\blood_render.exe dna SKM_Face.dna --shape edited.obj --out new.dna      # the new shape in the same file
```

Bend a body as Unreal does, with the small bones that keep knees, elbows and shoulders full:

```powershell
.\blood_render.exe dna SKM_Body.dna --bend 'calf_l=0,0,-90 lowerarm_r=0,0,60' --out bent.obj    # --plain leaves the small bones out
```

Move a face with its own rig: bones, corrections where controls meet, and wrinkle maps:

```powershell
.\blood_render.exe dna SKM_Face.dna --controls                           # the names this file knows
.\blood_render.exe dna SKM_Face.dna --face 'jawOpen=0.4 eyeBlinkL=1 CTRL_L_brow_raiseIn.ty=0.8' --bend 'head=0,0,20' --out face.obj
```

- `--face` takes face controls (`jawOpen`, 0 to 1) and the sliders of the animator's board (`CTRL_C_jaw.ty`, -1 to 1). It prints how strongly each wrinkle map shows, also without `--out`.
- Controls set by neural networks are not run; the command says so when a file has them.
- The DNA files are Epic's and under Epic's terms: keep them, and shapes made from them, out of this repository.

- `--shape` takes an `.obj` that `dna` wrote and you edited, with its points in the same order, or a project whose `base_mesh` is that `.dna`, with landmarks to sculpt it.
- Only the finest level of detail is read and changed. Files of version 2.2 and later work; older ones are refused.
- In Unreal, attach the new file with `unreal.DNAImporterLibrary.import_and_attach_dna(file, skeletal_mesh, True)`. The engine's own files are in `Plugins/MetaHuman/MetaHumanCoreTechLib/Content/ArchetypeDNA`.

## Captured movement without the tremble

```powershell
.\blood_render.exe tracks check speech.csv 30                       # wobble, worst seconds and fastest turns of each part
.\blood_render.exe tracks steady speech.csv rules.txt calm.csv      # stops the shaking; nods, quick looks and blinks stay
.\blood_render.exe tracks demo try.csv                              # made-up movement to try both on
```

The table and starting values for `rules.txt` are in the [human skill](../skills/human/references/motion.md).

## Skin detail

```powershell
.\blood_render.exe skin-detail pores pores.png          # a 25 mm tile that repeats: slope in red and green, height in blue
.\blood_render.exe skin-detail mask mask.png            # for a GNM head: oily, flushed, dark round the eyes
.\blood_render.exe skin-detail ink roots.txt ink.png    # shade under brow hairs, from their roots: u v a line
```

## People from sliders

```powershell
$mpfb = 'anny\src\anny\data\mpfb2'       # from a clone of naver/anny; MakeHuman's CC0 shapes
.\blood_render.exe person $mpfb --gender 1 --weight 0.8 --age 0.9 --out person.png
.\blood_render.exe person $mpfb --gender 1 --wear dress_pencil_specification.json --out dressed.png
```

- Writes the picture, and `person.gltf` with the 17 bones beside it. Sliders run from 0 to 1; ages are 0 baby, 0.33 child, 0.67 young adult, 1 old.
- `--wear` takes a pattern file of [GarmentCode](https://github.com/maria-korosteleva/GarmentCode) (`assets/Patterns/*_specification.json`), sizes it to the person, sews it and lets it hang. Give it more than once for several pieces.

## A garden gnome

```powershell
.\blood_render.exe gnome DIR                          # gnome.gltf with Idle, Wave and Walk, and three pictures
.\blood_render.exe gnome DIR --look 0 --height 0.5    # the model alone, 50 cm high
```

One description in chains of balls, as for the fused animals, gives his skin, clothes, boots and hat on the 17 bones of a person, so `trials`, `act` and `import` take him too. `DIR` has to exist. `--surface` sets how fine he is, `--pose wave|rest|walk` how he stands in the pictures. Those take about 16 s, or 5 s with `--quick 1`. Start from `gnome_body` in `gnome.blood` for another clothed figure. [The same gnome in Blender and Bloodclay](examples/gnome/README.md).

## A figure in a room

```powershell
.\blood_render.exe studio fit --who <who> --sheet body --place DIR     # a fitted or finished person
.\blood_render.exe gnome DIR --look 0 --place 1
.\blood_render.exe fauna fox DIR --surface 96 --motion-frame Trot=4 --place 1
```

Each writes the figure (`.pm`, its pictures and `.hair`) and prints two lines for a [scene](../skills/place/SKILL.md): `piece` for the body, `hair` for its hair or fur. Give both the same `at=`, `turn=` and `size=` and it stands in any room.

## MetaHumans from other people

```powershell
$dna = 'UE_5.9\Engine\Plugins\MetaHuman\MetaHumanCoreTechLib\Content\ArchetypeDNA'
.\blood_render.exe metahuman fit --who <who> --face $dna\SKM_Face.dna --body $dna\SKM_Body.dna --out metahuman
.\blood_render.exe metahuman person.gltf --who ann --face $dna\SKM_Face.dna --body $dna\SKM_Body.dna --out metahuman
```

Lays Epic's head and body onto the person, moves the bones along and writes `<who>_face.dna` and `<who>_body.dna`. Fitted parts are shaped by their [look file](#the-look-file-what-is-particular-to-one-person) first. A glTF needs the bone names of Unreal, Mixamo or 3ds Max Biped, a separate `.bin`, and arms held away from the body.

## Hair from a sculpted shape

```powershell
.\blood_render.exe shape-hair hair.obj head.obj --count 60000 --out hair_out
```

Traces single hairs along the locks of a solid hair mesh (metres, z up) and writes them as an Unreal Groom (`hair.abc`).

## Into Unreal

One command for everything made here. Close the project in Unreal first.

```powershell
.\blood_render.exe import C:/path/room --project MyGame.uproject
```

| Give it | You get |
|---|---|
| The folder of `place unreal` (has a `scene.json`) | The whole room as a level: every piece in its place, with its materials, lamps and cameras |
| A `.gltf` or `.glb`, or a folder of them | Props, animals or people side by side in a level, with skeletons, animations and hair |
| A person's `.json` or `.py` | The same, after writing the person out |
| A folder of a person's dressed exports (`<who>_00.gltf` …, `<who>_body.dna`) | Every outfit in a line in the level `LineUp`, with hair, face shapes, helper joints and soft motion |

Without `--project` it only says what it would do. It finds Unreal by itself, or takes `--engine DIR`. A project that lacks plugins is left alone until you add `--setup`, which switches them on, keeps the old file as `.uproject.before` and builds the `BloodMotion` plugin (this needs Visual Studio).

Afterwards it reads back what Unreal holds and compares it with the files: triangles, size, bones, animations, face shapes, places, lamps and hair. It then starts the game, takes a picture from every camera and measures the soft motion in a run. Each line says PASS or FAIL, and the program ends with 1 if one failed. Pictures and logs are in `<project>/Saved/BloodRender/<name>/`. A room or a prop takes about a minute; dressed people take several minutes the first time in a project.

Run it again after a change. It replaces what it brought and leaves alone what you added to the level. Outfits already there are kept; `--again` brings them anew.

### The scripts by themselves

The command does not add a MetaHuman's head and body. This does:

```powershell
UnrealEditor.exe MyGame.uproject -ExecCmds="py C:/full/path/ue_bridge/import_human.py --who maya --carry C:/full/path/export --metahuman C:/full/path/metahuman"
```

`--carry` is a folder of `carry` or `export`, `--metahuman` one of `metahuman`; either may be left out. The project needs the plugins `PythonScriptPlugin` and `EditorScriptingUtilities`, and for hair and MetaHumans `HairStrands`, `AlembicHairImporter`, `RigLogic` and `MetaHumanCharacter`. Everything lands in `/Game/Humans/<who>`.

Several outfits of one person, side by side in the level `/Game/Humans/<who>/LineUp`:

```powershell
0..13 | % { .\blood_render.exe valentina export <work> <face-model-dir> $_ C:/full/path/export C:/full/path/faces.bin }
UnrealEditor.exe MyGame.uproject -ExecCmds="py C:/full/path/ue_bridge/line_up.py --who valentina --folder C:/full/path/export"
```

`faces.bin` comes from `pack-faces` and gives her the 53 face shapes; without it her face stays still. She arrives with the animations `stand`, `face`, `run`, `squat` and `dance`; `--play run` picks what the row plays.

First copy `ue_bridge/BloodMotion` into the project's `Plugins` folder and build the project. This plugin works on top of any animation, in the game and in the editor:

- The small helper joints at hips, knees and shoulders follow, so the skin does not crease.
- Soft bones swing on the springs of `sway.blood`, with the numbers of each outfit from `<who>_NN.json`.
- She blinks when the animation has no blink of its own.

Her skeleton has the names and rest pose of Epic's, so animations made for the Mannequin or a MetaHuman play on her. Import those first: `line_up.py` marks their skeletons as compatible. Judge hair and soft motion in play, because the editor's viewport skips frames.

## Finished people from other tools

```powershell
.\blood_render.exe studio people --who <who> --sheet bust --out face.png     # front, three-quarter and profile
.\blood_render.exe studio people --who <who> --sheet body --out figure.png   # four standing figures
```

`studio` also photographs a whole person as they are, without a look file: skin, eyes, clothes, accessories and single hairs. It does so when the folder has `<who>_all_v.bin`. [ue5-human-kit](https://github.com/Steve524/ue5-human-kit) writes such a folder with its `look` command; the top of [`people.blood`](people.blood) says what is in it, so any other tool can too. Clear glass is not drawn.

## Fitted characters

Works from a folder of fitted parts (`<who>_<part>_{v,t,uv,m}.bin`) and their painted maps. The folder can be anywhere and is not in this repository.

```powershell
.\blood_render.exe studio fit --who <who> --sheet body --out body.png --scale 2   # four full-length views
.\blood_render.exe studio fit --who <who> --sheet bust --out bust.png --scale 2   # three heads
.\blood_render.exe carry fit --who <who> --out export --size 2048                                    # rigged glTF, maps and checks
```

The pictures come from Blood Renderer (`skills/place`, build it with `bash build.sh` there): light goes through skin and from hair to hair. A bust sheet takes about 20 s, `--looks 64` nearly twice that for a little less grain. For a quick look use `--quick --scale 0.5`, the studio's own light in a few seconds. `--ss`, `--lights` and `--trace` belong to that one and turn it on. Without `place.exe` you get it too, and are told so. `studio`, `carry` and `metahuman` print which look file they used.

### The look file: what is particular to one person

`studio`, `carry` and `metahuman` read `<who>_look.json` from the folder of fitted parts, or the file given with `--look`. Without one, the parts and pictures are used as they come, with brown eyes and brown hair. Every field is optional, and a misspelled field stops the command. Start small:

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
| `<who>_hair.abc` | The single hairs as an Unreal Groom, in place of the cards. Set its guide type to Imported to use the guides it brings |
| `*.png`, `measured.json` | Maps, and the result of the checks |

For expressions, make a pack once from the `FaceXModel` folder of [ICT-FaceKit](https://github.com/USC-ICT/ICT-FaceKit) (MIT) and hand it to `carry`:

```powershell
.\blood_render.exe pack-faces ICT-FaceKit\FaceXModel faces.bin
.\blood_render.exe carry fit --who <who> --out export --faces faces.bin
```

The glTF then has 53 face shapes with ARKit's names (`eyeBlinkLeft`, `jawOpen`, `mouthSmileRight`, ...), in LOD 1 too. It needs a face with open eyes and a closed mouth.

## Limits

- Fitted characters have 17 bones: no fingers. Only GNM characters have them.
- `lod2` has no expressions and no eyelashes.
- A closed eyelid shows the dark lash line painted into the skin map, stretched.
- Project skirts hang in `pose`, `frames` and the walk inside exported glTFs; other animations move them by the bones. Clothes from patterns hang once, standing, and then follow the bones. Ruffled skirts can sink a few points into the body on a long stride.
- `metahuman` turns over a few hundred of the 122,000 triangles, on the inner lips and between the toes. People with few triangles leave facets.
- `studio --trace` finds the lamps by chance, so dark places stay grainy the longest. Its hair is darker than in the plain studio, and faint lines show on the neck.
- `load_mh_target` (MakeHuman shapes) works in code but no command uses it.

## Modules

| File | Purpose |
|---|---|
| `main.blood` | The commands |
| `act.blood` | Add gestures, gaze, speech and IK targets to glTF clips |
| `chain.blood` | Joint limits and chain bending |
| `clipsheet.blood` | Pose strips with bones and contact marks |
| `ik.blood` | Whole-body inverse kinematics |
| `keys.blood` | Reduce animation keys within a motion tolerance |
| `life.blood` | Blinks, glances and idle gestures |
| `lips.blood` | Speech cues from WAV audio |
| `reel.blood` | Read and sample exported animation tracks |
| `track.blood` | Pose and face controls from landmarks |
| `mesh_tool.blood` | OBJ mesh commands and options |
| `flow.blood` | Heat distance, parallel transport and coat guides for `mesh distance` and `mesh comb` |
| `quads.blood` | Remesh to a target face count or edge length with `mesh quads` |
| `skills/place/engine/materialx.blood` | Bake supported Matter Library graphs with `pbr` |
| `skills/place/engine/grow.blood` | Extend a material sample with matching seams across its maps |
| `skills/place/engine/pattern.blood` | Tileable noise, cells, cracks and weave |
| `skills/place/engine/spectral.blood` | Wavelength-dependent transmission for dispersive glass |
| `skills/place/engine/skeleton.blood` | Straight skeletons of floor plans with courtyards |
| `skills/place/engine/roofs.blood` | Roof profiles and eaves |
| `skills/place/engine/collapse.blood` | Overlapping patterns and constrained tile layouts |
| `skills/place/engine/rewrite.blood` | Seeded grid rewrites for `pattern grow` |
| `skills/place/engine/fittings.blood` | Windows, doors, railings, stairs and facades |
| `skills/place/engine/floor_plan.blood` | Furnished rooms with a clear passage |
| `skills/place/engine/street.blood` | Buildings from closed ways in local OSM XML |
| `topo.blood` | Mesh adjacency and boundaries |
| `remesh.blood` | Even out triangles, smooth and fill holes |
| `field.blood` | Signed distance grids and surface fusion |
| `poisson.blood` | Reconstruct surfaces from oriented points |
| `subdivide.blood` | Catmull-Clark subdivision with creases |
| `levels.blood` | Progressive mesh detail levels |
| `delaunay.blood` | Triangulate points and outlines with holes |
| `even.blood` | Stratified rendering samples |
| `panels.blood` | Rectangular studio lights |
| `studio_quick.blood` | Skin blur and noise masks for small previews |
| `skills/place/engine/atmosphere.blood` | Sky, sunlight and aerial haze |
| `skills/place/engine/erosion.blood` | Terrain erosion and stream paths |
| `skills/place/engine/noise.blood` | Terrain noise and fractals |
| `skills/place/engine/flora.blood` | Branching plants |
| `skills/place/engine/meadow.blood` | Grass and wind |
| `skills/place/engine/water.blood` | Pond and ocean waves |
| `skills/place/engine/deform.blood` | Bend, twist, taper and bulge |
| `skills/place/engine/fasteners.blood` | Metric hardware and gears |
| `skills/place/engine/fracture.blood` | Closed fragments with coloured interiors |
| `skills/place/engine/solids_split.blood` | Boolean cuts on concave solids |
| `skills/place/engine/voronoi.blood` | Stone paving and walls |
| `skills/place/engine/openpbr.blood` | Coat, fuzz, metal and glass |
| `skills/place/engine/around.blood` | Light from a photographed `.hdr` sky |
| `skills/place/vehicle/vehicle.blood` | Car generator |
| `skills/place/engine/points.blood` | Named colour samples and light forecasts |
| `skills/place/engine/gems.blood` | Cut gemstones and metal settings |
| `skills/place/engine/even.blood` | Sampling for the Place path tracer |
| `gnome.blood` | `gnome`: a clothed, bearded figure from chains of balls, rigged, with clips and studio pictures |
| `clay.blood` | `clay`: a cloth doll or a lizard in knitted clothes, about 60,000 triangles with two sets of ordinary maps (body and clothes: colour, normal, roughness and metal), and the face shapes `HeadB` and `Nose` for a game to slide (`Nose` is clean from -0.6 to 1) |
| `unroll.blood` | Lays any mesh out flat in a picture, for maps of its own |
| `fauna.blood` | Six animal presets, articulated legs, coats, cards and clips |
| `body.blood`, `organic.blood` | Joint-linked shapes and smooth animal surfaces for `fauna --surface` |
| `heat.blood` | Diffuse skin weights from visible bones and anchor soles |
| `coat.blood`, `hair_file.blood` | Combed strands, shell layers, animated hair snapshots and .hair exchange |
| `draft.blood`, `drape.blood` | Draft and fit a tee or skirt with `person --wear` |
| `skills/place/engine/settle.blood`, `skills/place/engine/settle_cli.blood` | Settle scene pieces with hull contacts, friction and hinges |
| `fauna_motion.blood` | Gaits, turns, flight, swimming, crawling and springy tails and ears |
| `perform_bvh.blood` | BVH motion capture onto the 17-bone person |
| `perform.blood` | Foot planting on flat ground, ramps and steps, and transitions between captures |
| `speech.blood` | Rhubarb mouth cues as face shape weights |
| Place `pbr.blood` | Poly Haven, ambientCG and Matter Library materials |
| Place `daylight.blood` | Preetham sky and sun disk sampling |
| Place `terrain.blood`, `grove.blood` | Warped cellular terrain, adaptive triangulation and seeded trees |
| Place `hull.blood`, `exr.blood` | Per-component collision hulls and linear OpenEXR output |
| `fox_motion.blood` | Sample skinned glTF animations, face shapes included, into static OBJ poses |
| `tangent.blood` | Indexed triangle tangents and mirrored UV splits for normal-mapped exports |
| `validate.blood` | Export checks and Khronos sample checks |
| `flip.blood` | LDR-FLIP heatmaps |
| Place `architecture.blood`, `architecture_furniture.blood`, `kit.blood` | Panels, roofs, stairs, glazing and furniture |
| Place `solids.blood`, `solids_collision.blood` | Convex booleans and axis-aligned collision boxes |
| Place `camera.blood`, `stage.blood` | Two-point perspective and static scene assembly |
| Place `bench/bench.blood` | Times Place against Blender's Cycles on pictures both draw alike, see [bench](../skills/place/bench/README.md) |
| `agent.blood` | `schema` and `apply` |
| `mcp.blood` | `mcp`: the server for AI clients |
| `kit.blood` | Reads `humans/<who>.py`, preset names, `humans/settings.json` |
| `scene.blood` | The project file, presets, colours, landmarks, manifest |
| `mesh.blood` | The mannequin, landmark deformation, `.obj` in and out |
| `rig.blood` | Skeletons of any size, up to 4 bones a point; the 17-bone one with Unreal mannequin names, automatic weights, poses |
| `gltf.blood` | Rigged glTF 2.0 with face shapes out, glTF in |
| `abc.blood` | Unreal Groom (Alembic) out, with root UVs and guide hairs |
| `dna.blood` | MetaHuman DNA in, new shapes back into it |
| `npz.blood` | NumPy `.npz` in |
| `nearest.blood` | Nearest place on a surface, and a surface seen from in front |
| `png.blood` | PNG in and out |
| `jpeg.blood` | JPEG in (baseline and progressive), rotated upright from EXIF |
| `raster.blood` | Preview renderer: GGX, skin scattering, ACES, turnarounds, filmstrips |
| `grid.blood` | `grid`: millimetre grid over source pictures and model from matching cameras |
| `crop_compare.blood` | `crop-compare`: side-by-side pixel crop of a drawing and render (normalized when sizes differ) |
| `live.blood` | Compact geometry stream for Blood Review's GPU orbit viewer |
| `review.blood` | Optional launcher that opens Blood Review on Windows |
| `paint.blood` | Procedural skin, face, eye, hair and cloth maps |
| `gnm.blood` | Makes, loads and shapes GNM packs, with their joints and weights |
| `target.blood` | Loads and applies MakeHuman `.target` shapes |
| `wardrobe.blood` | Skirts, hair cards, hat, glasses, simple hair for `sculpt` |
| `cloth.blood` | Cloth that hangs and lies on the skin, for skirts |
| `stance.blood`, `trials.blood` | Bends at the joints of any rig; the trial poses and how far parts stretch in them |
| `bind.blood` | Weights by distance through the body |
| `hair_suite.blood` | The five styles of `hair`: roots, falling, settling on the skull |
| `strand.blood` | Work on any single hairs: locks, curls, thin ends, cards |
| `measure.blood` | Mesh and weight checks |
| `figure.blood` | Girths from front and side outlines |
| `likeness.blood` | Face proportions, similarity score, fitting step |
| `surf.blood` | Fitted parts: loading, normals, and shaping of body and clothes |
| `groom.blood` | Half-up hair in locks and single hairs, wisps, eyelashes |
| `look.blood` | The look file: what is particular to one fitted person |
| `fiber.blood` | How hair scatters light |
| `studio.blood` | Renderer for `studio`: area lights, shadows, skin, eyes, hair, cloth, nails |
| `studio_view.blood` | Opens any fitted `studio` character in Blood Review |
| `place_shot.blood` | `studio` and `gnome` pictures by Blood Renderer: the studio's cameras and its light as a map |
| `place_out.blood` | `--place`: a figure with its hair, skin and pictures for a scene of Blood Renderer |
| `people.blood` | `studio` for a finished person from another tool, given as one part with its pictures and hairs |
| `sheet.blood` | The body and portrait sheets: parts, the look applied to them, cameras |
| `drawn_hair.blood` | Single hairs grown over outlines read from head drawings |
| `layered.blood` | Loose untied hair falling in locks over the skull |
| `shag.blood` | Layered hair laid out lock by lock in tapered tiers |
| `stubble.blood` | Short beard hairs over jaw, chin, lip and throat |
| `lids.blood` | Eyelids opened to match drawings and lashes along their edges |
| `mould.blood` | Shapes a MetaHuman head after drawings using landmarks and outlines |
| `steady.blood` | Takes the tremble out of captured movement, and measures it |
| `pores.blood` | Pores, skin mask and shade under brows |
| `person.blood` | MetaHuman head and body loaded from Unreal 5.9 DNA files |
| `skinpaint.blood` | Carries drawing shading/colour back onto a surface's texture map |
| `tailor.blood` | Clothes cut from a body's own surface with ease, folds and copied weights |
| `examples/felix/felix.blood`, `examples/felix/felix_skin.blood`, `examples/felix/felix_wear.blood`, `examples/felix/felix_folds.blood`, `examples/felix/felix_grid.blood`, `examples/felix/felix_out.blood`, `examples/felix/felix_view.blood` | Felix character build: MetaHuman shaping, painted skin, four outfits, folds, grid, stride/glTF export and Blood Review view |
| `outline_fit.blood` | Gives a standing body the outline of a drawn turnaround |
| `examples/valentina/valentina.blood`, `examples/valentina/valentina_body.blood`, `examples/valentina/valentina_skin.blood`, `examples/valentina/valentina_detail.blood`, `examples/valentina/valentina_hair.blood`, `examples/valentina/valentina_wear.blood`, `examples/valentina/valentina_hold.blood` (what moves skin and clothes in a pose), `examples/valentina/valentina_sway.blood` (soft bones on springs), `examples/valentina/valentina_things.blood`, `examples/valentina/valentina_shoes.blood`, `examples/valentina/valentina_film.blood`, `examples/valentina/valentina_out.blood`, `examples/valentina/valentina_act.blood` (her animations for a game) | `valentina` ([lessons learned](examples/valentina/LESSONS.md)): Valentina from her approved sheets: moulded head and fitted body, painted skin, hair, 13 outfits, hardware and footwear; `valentina trials` photographs her in eight poses that test joints and cloth; `valentina sway` lists how far soft flesh moves in each outfit; `valentina export` writes one outfit as a rigged glTF for `ue_bridge/line_up.py`; `valentina film` writes the frames of a squat, a run or a dance under a moving camera, or from one side |
| `hand.blood`, `iris.blood`, `brow.blood` | Creases, knuckles and veins of the hands; painted irises; eyebrow hairs |
| `transfer.blood` | Clothes take their weights from the skin under them |
| `expression.blood` | Face shapes carried over from another face |
| `simplify.blood` | Fewer triangles for lighter copies |
| `export.blood` | `carry`: fitted parts and hair cards on the rig, maps, lighter copies, checks |
| `sway.blood` | Soft flesh on damped springs, stiffer under support, for soft bones on any rig |
| `dna_face.blood` | Moves a MetaHuman face from its controls or sliders, with its wrinkle maps |
| `dna_pose.blood` | Bends a MetaHuman body with its small helper bones |
| `wrap.blood`, `rigged.blood` | `metahuman`: Epic's meshes laid onto a person; rigged glTFs from elsewhere |
| `anny.blood` | `person`: age, sex, weight, muscle and build from MakeHuman's shapes |
| `sewing.blood` | Clothes sewn from GarmentCode's pattern files |
| `bra.blood` | `bra`: parametric sports/regular bra patterns (`evolved-bra`), measured fabric/tissue constants, tightness scoring, Pareto + GP surrogate, Q1/P0 Mooney-Rivlin + ligament FEM and 2-stage membrane kernels |
| `shape_hair.blood` | Single hairs traced along a sculpted hair shape |
| `bounce.blood` | Light that skin, cloth and hair throw on each other, without grain, in a fraction of a second a picture: set `ways: .Some(light_ways(s))` on a `Studio`. `gnome` uses it |
| `bvh.blood`, `trace.blood` | `studio --trace`: what a ray hits, and light followed through skin and hair |
| `unreal.blood` | `import`: works out what goes where in Unreal, starts it, and checks what arrived against the files |
| `ue_bridge/bring.py` | Inside Unreal: does what `import` worked out and reports what is there |
| `ue_bridge/play.py` | Inside the running game: a picture from every camera, and the path of the soft bones |
| `ue_bridge/import_human.py` | Brings a person into Unreal: rigged mesh, materials, hair, MetaHuman |
| `ue_bridge/line_up.py` | Brings every outfit of a person into Unreal and stands them side by side in a level |
| `ue_bridge/BloodMotion/` | Unreal plugin: helper joints, soft-body motion and blinking on top of any animation |
