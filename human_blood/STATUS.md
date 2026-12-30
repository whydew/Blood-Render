# Status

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
