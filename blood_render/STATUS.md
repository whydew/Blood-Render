# Status

## 2027-01-01: Blood Renderer on the graphics card

- `place shot`, and with it `studio` and `gnome`, draws on an Nvidia RTX card where there is one (`skills/place/engine/card*.blood`, made by `build.sh`); `card=0` keeps to the processor. Same light code, same picture.
- Checked: 165 and 191 tests, card against processor with hair, skin, glass, pictures, sun, air and 40 lamps, and timed against Bloodclay on the card (`skills/place/bench/README.md`).
- Open: skin is only about twice as quick as on the processor, `look` still uses the processor, and the car scene spends most of its time loading.

## 2027-01-01: Blood Renderer 4 to 5 times quicker

- Rays ask eight boxes, triangles or hairs at once (`skills/place/engine/wide.blood`), short hair pieces are no longer cut, and `place shot` takes several views in one go. `studio` and `gnome` take 32 looks in place of 64.
- Gnome 62 s to 16 s, bust 102 s to 21 s, body 64 s to 14 s. The same looks give the same picture.

## 2027-01-01: rooms with many lamps in Blood Renderer

- Each place now asks the lamps that matter to it, by a tree of lamps (`skills/place/engine/lamps.blood`), not any lamp at random. No setting needed.
- Checked: 158 tests. Hall with 120 lamps: noise 12.1% to 6.1% at 32 looks, same light, same time. Three lamps: same noise, about 8% slower.

## 2027-01-01: one renderer for everything

- Blood Renderer (`skills/place`) draws skin, hair and fur, and is now the default of `studio` and `gnome`; `--quick` is the old studio light. `--place` hands people, the gnome and animals to any scene (`place_out.blood`, `place_shot.blood`).
- Checked: 155 and 191 tests, a person, the gnome, and both with a fox in a room.
- Open: light deep in hair is about 4% too dim. Blood Review still previews with the studio.

## 2027-01-01: soft edges in Place

- Hard outward edges catch light as if rounded (`skills/place/engine/soften.blood`, `edge=` in a scene's view line). Checked: 150 tests, a stair, a gear and a car.
- Next: people with skin and hair in Place, then choosing among many lamps.

## 2027-01-01: people of ue5-human-kit in the studio

- `studio` photographs a finished person from another tool (`people.blood`). ue5-human-kit uses it to show a person in seconds, before Unreal.
- Checked: a woman and a man of the kit, face and figure, laid beside their Unreal pictures.
- Open: clear glass is not drawn and metal is lit like cloth.

## 2027-01-01: a server for AI clients

- `blood_render.exe mcp` (`mcp.blood`) lets an MCP client list and run the commands of blood_render and Place and get the pictures back. Checked with the official Python MCP SDK as the client, see [README](README.md#use-it-from-an-ai-client).
- Open: one command at a time, no progress or cancelling while it runs.

## 2026-12-31: the MetaHuman face rig

| Source, commit, licence | Now in | What it does here |
|---|---|---|
| [OpenRigLogic](https://github.com/EpicGames/OpenRigLogic) 994deb4, MIT | `dna_face.blood` | `dna --face`: brows, lids, lips and jaw from controls or sliders, and wrinkle map strengths |

- Checked against compiled OpenRigLogic on `SKM_Face.dna` of Unreal 5.8: 20 faces with up to 80 random controls or sliders, and three with a turned head and neck, are within 0.006 mm at every vertex. Wrinkle maps agree to 0.0000001.
- Fixed: `dna --bend` used the four strongest bones of a point. It now uses all of them: two poses of `SKM_Body.dna` went from at most 2.8 and 16.2 mm off to 0.006 mm.
- Open: neural networks in a DNA file are not run, exported glTFs still carry four bones a point, and no file at hand has blend shapes, so those are only covered by a small made-up test.

## 2026-12-31 repo survey

Ranked [100 further repos](REPOS.md). Licence, last push and archive state were checked on GitHub, code was not run.

## 2026-12-31 materials and animation

Added [PBR import](SCENES.md#photographed-and-materialx-materials), [captured people](SCENES.md#captured-people), speech and animal gaits. All 129 native tests passed. [Verification](../maintenance/2026-12-31/performance/STATUS.md).

## 2026-12-31 garden and organic fox

Added [daylight, trees, terrain, organic foxes, weight fitting, collision hulls and OpenEXR](SCENES.md#daylight-and-the-garden). Fixed GLB metal packing. [All 116 native tests passed](../maintenance/2026-12-31/outdoors/STATUS.md).

## 2026-12-31 shared scenes

Implemented the focused ports and [shared scene workflow](SCENES.md). Blood Render passed 66 tests and Place passed 38. The [verification log](../maintenance/2026-12-31/ports/STATUS.md) records the remaining checks.

## 2026-12-31: renderer research

Expanded [PORTS.md](PORTS.md#props-buildings-and-animals-2026-12-31) with eight more repos and the Khronos Fox fixture. Verified 11 upstream links and local references. Window, cabinet and animal checks remain proposals.

Added five candidates and acceptance checks to [PORTS.md](PORTS.md#renderer-shortlist-2026-12-31). Verified ten upstream links and checked Studio, glTF export and tracing code. No renders or benchmarks run.

## 2026-12-30: evolved-bra integrated in Blood

| Source, commit, licence | Now in | What it does here |
|---|---|---|
| [evolved-bra](https://github.com/Yu-muimi/evolved-bra) 6668001, MIT | `bra.blood` | `bra`: parametric sports (53) and regular (34) bra patterns, tissue/fabric constants, tightness scoring, Pareto + GP surrogate, Q1/P0 Mooney-Rivlin + ligament FEM and 2-stage membrane kernels, stiffness map PNG render |

- Built-in published presets: `sports_standard` (#0), `sports_evolved` (#306), `regular_standard` (#0), `regular_evolved` (#368).
- Checked: `blood check --all-errors` ok, `blood test` 50/50 passed (including analytical Mooney-Rivlin + slack ligament tension, 2-stage skin membrane tension, preset decode/selection, and Pareto/GP checks). Decoded dimensions and tightness/score match upstream Python `evolved-bra`.
- Open: full dynamic GPU bra-on-body contact simulation and evolutionary search loop (`solver.py` `k_contact`/`k_self`, `run.py`, `evolve.py` `propose`) are not yet connected to a character mesh.

## 2026-12-30: a millimetre grid over pictures and model

- `grid` and the **Grid** switch in Blood Review measure any project against its source pictures (`grid.blood`). `picture_cameras` records a picture's true scale; agents get it with every `render`, `set` and `apply` as `<name>_grid.png`; without a camera the scale is fitted by outline and marked approximate. `jpeg.blood` reads JPEG pictures.
- Checked on Felix's drawings: 12 known widths, at 0, 39 and 90 degrees on picture and model, read within 0.12 mm. JPEG matches Pillow in seven variants.
- Open: a fitted scale was 6 to 8% off on his bald portraits, partly because the exported head is larger than the one the cameras were made for. Fitted characters (`studio`) have no `pictures`, so no grid.

## 2026-12-30: studio pictures about 3 times quicker

- `shoot` in `studio.blood` lit every point of every hair, though 0 to 4 in 100 show. It now finds what shows first and lights only that. Pictures are the same byte for byte: 16 of Felix, 3 of Maya. `--trace` gains nothing.
- Measured and not adopted: `--opt 3` (no gain), `--lto full` (slower), `BLOOD_CPU=native` (about 6% quicker). A GPU has little left to do in hair light.
- `light_up` and `shoot_under` let shots from one direction share their shadows. An outfit makes 4 sets instead of 10: about 3 s and 48 CPU-seconds less, the same pictures.
- Open: loading and dressing take 5 to 8 s a run.

## 2026-12-30: trial poses

- `trials.blood` holds eight poses for any rig with Unreal's bone names, and reports how far each part stretches and where. `trials` renders them for projects, kit people and rigged glTFs. Blood Review has a pose row, live for projects and as panels for pictures, and notes record the pose.
- Checked on the 17-bone mannequin with and without a skirt, a fitted person's glTF and a 342-bone MetaHuman's glTF, and in the real Blood Review window.
- Open: the report compares lengths, so cloth that sinks into skin is not found. glTFs are shown without textures and do not orbit in the viewer.

## 2026-12-30: ten integrations

| Source, commit, licence | Now in | What it does here |
|---|---|---|
| [MetaHuman Maker](https://github.com/TREE-Ind/MetahumanMaker) dfd4c40, MIT | `wrap.blood` | `metahuman`: a fitted, slider or rigged person as a MetaHuman, bones included |
| [OpenRigLogic](https://github.com/EpicGames/OpenRigLogic) d3d329b, MIT | `dna_pose.blood` | `dna --bend`: small bones keep knees and elbows full |
| [mesh-2-hair](https://github.com/vibegameengine/mesh-2-hair) 7024f03, MIT | `shape_hair.blood` | `shape-hair`: single hairs along a sculpted shape |
| [Anny](https://github.com/naver/anny) 8f35dc2, Apache-2.0, CC0 shapes | `anny.blood` | `person`: age, sex, weight and muscle sliders |
| [GarmentCode](https://github.com/maria-korosteleva/GarmentCode) 3b3c23c, MIT | `sewing.blood` | `person --wear`: clothes sewn from a pattern |
| [tinybvh](https://github.com/jbikker/tinybvh) 58439ef, MIT | `bvh.blood` | What a ray hits first |
| [Cycles](https://github.com/blender/cycles) 7c48cb7, Apache-2.0 | `trace.blood` | `studio --trace`: light followed through skin and hair |

- `ue_bridge/import_human.py` replaces `import_manifest.py`. In the Unreal 5.9 editor Maya came in with rig, hair and as a MetaHuman Character, and a project character with rig, materials and walk. Exports carry a walk with the skirt hanging.
- Checked: bends match compiled OpenRigLogic within 0.06 mm over 12 poses, sliders match Anny's data within 0.0002 mm, two Microsoft Rocketbox and two slider people became MetaHumans (skins 2.6 to 2.9 mm apart, Maya 0.95 mm).
- Open: GarmentCode's programs that draw patterns are not ported, only its files are read. Traced hair is darker than in the plain studio. mesh-2-hair's beards are left out.

## 2026-12-30: three more repos and two Unreal files ported

| Source, commit, licence | Now in | What it does here |
|---|---|---|
| [GroomLab](https://github.com/thekesslereffect/groomlab) 2a830cf, Apache-2.0 | `fiber.blood` | Hair light in `studio`: three highlights, and light passed from hair to hair |
| [Open Cloth Sim](https://github.com/ig-shadow-walker/openClothSim) 129885e, Apache-2.0 | `cloth.blood` | Skirts hang, lie on the body and follow the legs |
| [OpenRigLogic](https://github.com/EpicGames/OpenRigLogic) 994deb4, MIT | `dna.blood` | MetaHuman DNA in, sculpted shapes back out |
| Unreal 5.9 `SkinWeightBinding.cpp` | `bind.blood` | Weights by distance through the body |
| Unreal 5.9 `BurleyNormalizedSSSCommon.ush` | `spread` in `studio.blood` | The skin scattering Unreal uses |

- `abc.blood` also writes root UVs and guide hairs under Unreal's names. In the Unreal 5.9 editor all 1,017 guides of Maya's groom import, a material reads the root UVs, and a sculpted DNA attaches to a skeletal mesh.
- Checked: all tests and all 13 checks of `carry` pass, 22 of Unreal's own DNA files read, and one written back unchanged is the same byte for byte.
- Fixed: numbers with an exponent (`5e-05`) in `.obj` files and options were read as the fallback value.
- Open: on a stride the longest thread of a skirt grows 1.3 to 1.7 times (bones alone: 4.6 to 8.4), ruffled ones 2.3 times with up to 4 points in the body. `studio --sheet bust` takes 11 s instead of 6. The bones of a DNA do not follow a new shape.

## 2026-12-30: second survey of outside repos

- `PORTS.md` now says what to port next, what Unreal's own source offers and which tools to use as they are. Nothing was ported, and the seven ported repos have no newer commits.

## 2026-12-30: fitted characters are no longer only Maya

- `studio` and `carry` had Maya's skin tone, eyes, hair colour, jaw, legs, seat and fingertips built in. They are now in `looks/maya.json`, read by `look.blood`; everyone else starts neutral.
- With that file Maya's sheets and export are the same byte for byte. Carla, Darlene, Loretta and Maria were rendered as a check. `--who` is now required.
- Open: half-up is the only hairstyle. The test exports of Carla and Maria pass every check but `clothes bend with the body`, which they miss by 2 and 5 points of cloth (346 of 344 allowed, 550 of 545). Before, Carla failed 3 checks.

## 2026-12-30: Blood Render repository rename

- Updated the README and PR image links. AGENTS.md now requires an explicit user request for each merge or auto-merge.

## 2026-12-30: seven repos ported to Blood

| Repo, commit, licence | Now in | What it does here |
|---|---|---|
| [mesh-2-hair](https://github.com/vibegameengine/mesh-2-hair) 7024f03, MIT | `abc.blood`, frames in `strand.blood` | Single hairs as an Unreal Groom |
| [GroomLab](https://github.com/thekesslereffect/groomlab) 2a830cf, Apache-2.0 | `strand.blood` | Curls, thin ends, locks, better cards |
| [google/GNM](https://github.com/google/GNM) aa3c115, Apache-2.0 | `gnm.blood`, `npz.blood` | Its own joints and weights, 64 joints with fingers |
| [RobustSkinWeightsTransferCode](https://github.com/rin-23/RobustSkinWeightsTransferCode) a60263c, MIT | `transfer.blood` | Clothes bend with the skin under them |
| [Humanoit](https://github.com/azakhary/humanoit) c4ebe88, MIT for its code | `hand.blood`, `iris.blood`, `brow.blood` | Hands, eyes and brows |
| [ICT-FaceKit](https://github.com/USC-ICT/ICT-FaceKit) da5f95a, MIT | `expression.blood` | 53 expressions with ARKit's names |
| [meshoptimizer](https://github.com/zeux/meshoptimizer) f2b5da2, MIT | `simplify.blood` | Two lighter copies: 101,428 and 26,354 of 278,074 triangles |

- Checked on Maya: every check of `carry` passes with and without `--faces`, `blood test` passes, Blender opens all files, and blink, jaw, smile, frown, pucker and squint were looked at.
- Unreal 5.9 (headless) imports the glTF with its 53 face shapes, both lighter copies, and the `.abc` as a Groom. How they look in the editor has not been checked.
- Open: GNM's twist joints are left out, and closed eyelids show the lash line painted into the skin map.

## 2026-12-30: README and port list

- Rewrote both READMEs after running the commands, and added `PORTS.md`, the outside repos to port and in which order. No port has started.
- Fixed `sculpt`, which failed when `--out` had no folder in it (its own default too).

## 2026-12-30: Maya (approved 2026-12-26) in Blood

- Added `studio` (body and portrait sheets) and `carry` (rigged glTF, 10 checks). Input is the final fit, converted once into the ignored `test_run/maya26/`.
- Review corrections built in: seat and thigh curve, hems, ankles, nails, jaw, nostrils, nose bridge, uneven locks and temple wisps, straps resting on the skin.
- Result: `test_run/maya26/out/{body,bust}.png`, `test_run/maya26/export/`. All 10 checks pass, and preset `nora` exports byte for byte as before.
- Skin is one tone now; creases and muscle shading come from the approved body drawing (`<who>_body_sheet.png` in the fit folder), laid on by `paint_form` in `studio.blood`.
- Open: arm detail is softer than drawn, and the face is a little more orange than the body.
