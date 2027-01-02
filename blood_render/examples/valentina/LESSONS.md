# Lessons from building Valentina

What went wrong, why, and what cured it. Files named `valentina*.blood` are in this folder, the others in `blood_render/`. How she was made, step by step and with pictures, is in [pull request #17](https://github.com/whydew/Blood-Render/pull/17).

Found a new fault while working on a character? Add a row: what you see, the cause, the fix, the file.

## Clothes and poses

| What you see | Cause | Fix | Where |
|---|---|---|---|
| Vowels look like yawns and the lower lip rises toward the nose on closed sounds | Speech drives the full face shapes too far | Keep the widest vowel at 42% jaw opening and lip closure at 10% on the fitted Maya test | `mouth_weight` in `speech.blood` |
| A captured walk floats towards its end and feet stop planting | The capture's floor is not level, ankles creep up by 5 to 9 cm | Measure foot height from the lowest foot within half a second, not from the lowest of the clip | `floor_level` in `perform.blood` |
| The toe of a swinging foot goes 5 cm into the next step | Only the ankle was kept clear of the ground | Test heel, ball and toe | `sunk` in `perform.blood` |
| Captured arms cross the body or the person walks backwards | Captures rest in a T-pose and face +Z with their left at +X. Blood rests with arms down, facing +Y with its left at -X | Carry world turns over from limb direction to limb direction, and turn the axes when the left leg is at +X | `capture_clip` in `perform_bvh.blood` |
| Four faces meet along one edge near a fused limb | A coarse grid face alternates inside and outside samples | Resolve the shallower inside samples before extracting the dual mesh | `organic.blood` |
| Dark gaps where an animal tail bends | The tube has open ends and adjacent sections turn independently | Cap each end and cover the pivot with a rounded joint | `fauna.blood` |
| A fused animal's paws move during a planted step | Heat diffusion gives sole vertices some lower-leg weight | Pin the sole to the foot bone and fade into the heat weights above it | `organic.blood` |
| Legs under a tunic take its colour, a forehead takes the hat's | The round end of a chain was cut away, but still counted as the nearest skin | Set `trims` on the cut, so that what it took no longer owns the place | `body_owner` in `body.blood` |
| A belt buckle stretches 1.6 cm in a squat | It was one skin with the belt, and heat gave its points to several bones. One bone for it alone moved the stretch into the cloth around it | A loose piece with the weights of the belt under it | `gnome_make` in `gnome.blood` |
| Hips fold in and thighs come through shorts in a deep squat; lumps on the thighs in a run | Skin bent by the main bones alone loses about 11 cm of the front of the hip into a crease | Bend with MetaHuman's corrective joints. Better cloth weights or cloth simulation do not cure it | `stand_soft` in `dna_pose.blood` |
| Skin pokes through tight clothes | Cloth and skin follow slightly different bones | Give tight cloth the exact weights of the nearest skin **that faces the same way**, eight bones a point | `valentina_hold.blood` |
| Trouser and stocking legs shoot out as strings in a wide squat | The nearest skin inside the thigh can be the other leg | Keep each leg tied to the leg it was cut from. Left or right of the middle is no test, loose legs cross it | `valentina_hold.blood` |
| Touching trouser legs stretch 9 cm | Points were joined because they share a spot | Join points only along the seams of the same piece | `tie_anew` in `valentina_wear.blood` |
| Armholes and belts tear once she moves | Cloth was moved after it was tied to the bones | Even the weights out along the cloth, then set the points back so the standing look stays | `tie_anew` in `valentina_wear.blood` |
| Armhole clean at rest, scalloped with the arm up | Its edge was smoothed while hidden in a fold | Smooth it with the arm raised, then set it back | `valentina_hold.blood` |
| Studs and buckles shear | Each point follows its own bones | One set of weights for each loose piece | `as_pieces` in `valentina_hold.blood` |

| A drafted tee sleeve twists when sewn into the armhole | The cap sampler reused a forward cursor when sampling backwards | Sample in ascending arc length and reverse the resulting point order | `draft_even` in `draft.blood` |

## Soft-body motion

| What you see | Cause | Fix | Where |
|---|---|---|---|
| Only the foremost point moves | The weight peaked in one spot and was down to half within 4 to 6 cm | Full weight over the whole form, fading only where it is attached. A test now guards this | `bust_share` in `valentina_sway.blood` |
| The skin above it stays frozen | Neck and upper chest belong to the **head's** mesh, which had no soft weights | Give head skin, body skin and cloth the same weights | `hang_bust` in `valentina_sway.blood` |
| Even a corset shook 1.8 cm | The made-up run lands harder than a real one, where legs and spine soften the step | Smooth the path of the chest before it drives the spring, and use a stiffer spring | `bust_path`, `sway.blood` |
| The motion cannot be judged on film | A fixed camera shows the jump of the whole body on top of it | Let the camera ride with the chest. A map of how far each spot moves shows the fault at once | `valentina_film.blood` |

## Face and skin

| What you see | Cause | Fix | Where |
|---|---|---|---|
| Stretched, streaky skin beside the nose | No portrait sees that steep side well | Take only the tone from the drawing there, then lay grain and freckles along the surface | `valentina_skin.blood` |
| Nostril wing reads as a painted line, or has a pale second edge | The wing was flat, and reaches further out than the drawn one | Shape the wing and the fold behind it in the mesh, then carry the wing's own tone past the drawn edge | `valentina.blood`, `valentina_skin.blood` |
| A pale spot turns grey when darkened | Only its brightness was changed | Give it the hue of the skin around it, warmer where it is darker | `valentina_skin.blood` |
| Brow and eye too short in profile | The fit left the outer eye area 5 mm too far forward. It is the shape, not the paint | Set it back, and keep the lids just in front of the eyeball | `valentina.blood` |
| Eye looks shut in profile | The eyeball sits too far out sideways | Fit the lids from the front, move the ball inward, then pin it | `valentina.blood` |
| Freckles in rows | A weak random number | Mix the cell's three numbers with large, unrelated factors | `valentina_skin.blood` |
| Ankle and knee shading vanished after blending the neck seam | Points doubled along the seams of the skin picture were taken for mesh edges | Join points at the same place before looking for edges | `valentina_body.blood` |

## Into Unreal

`valentina export` writes an outfit, `ue_bridge/line_up.py` brings all of them in.

| What you see | Cause | Fix | Where |
|---|---|---|---|
| Points would lose half their bones | Unreal's glTF reader takes four bones a point, she has eight | Keep the four strongest and work out anew where each point rests, so that the standing pose stays exact (under 0.001 cm off) | `rests_at` in `valentina_out.blood` |
| She keeps her arms out, though the clip is right | `set_animation_mode` before `override_animation_data`: the mode does not change any more, so the clip is never loaded | Call only `override_animation_data` | `line_up.py` |
| Black hair looks grey | Unreal's hair scatters more light than the studio's | 0.3 of the colour, hardly any specular | `hair_material` in `line_up.py` |
| Lashes break up into dots | They were cards 0.14 mm wide | A groom of their own | `valentina_out.blood` |
| Lashes smear black over the eyes | A groom's shadow is coarse | No shadow from the lashes | `line_up.py` |
| Red along the hairline | The usual subsurface profile scatters red nearly 3 cm deep | A mean free path of 0.8 cm, less red | `line_up` in `line_up.py` |
| Unreal crashes, out of video memory | All outfits were brought in within one frame; Unreal gives video memory back only between frames. Shorts had 177,000 triangles | One outfit a step, frames in between; no piece over 40,000 triangles | `step_by_step` in `line_up.py`, `valentina_out.blood` |
| Building one mesh takes 45 seconds | 7,000 triangles without an area, at the tips of studs and buckles: each is held against all others when tangents are made | Leave them out | `same_spot` in `valentina_out.blood` |
| Prints on the clothes are a blur; face and chest differ in sharpness where they meet | Pictures that stream stayed at their smallest size | They never stream | `picture` in `line_up.py` |
| Lumps on the thighs in Unreal, helper joints up to 18 cm off | Unreal took the DNA file for one with other axes, because the file has a shape in it | Tell the DNA asset to read it the old way | `SetUp` in `BloodMotion.cpp` |
| Epic's animations would turn her limbs | Her bones were all level at rest; Epic's are turned along the limbs, and their people face the other way | Write the rest turns of Epic's skeleton, and turn her about | `soft_rests` in `dna_pose.blood`, `faced_about` in `valentina_out.blood` |
| A dressed face gets wrong lashes | Clothes were taken for lashes | Make the face shapes before she is dressed | `vale_export` in `valentina_out.blood` |
| The mouth opens and shows only lower teeth, ragged at the gums | Her teeth met 4 mm above the line of her lips; tooth and gum were told apart by the nearest triangle of another face | Lower the teeth 5 mm; tell them apart by height from the bite | `valentina_out.blood`, `her_bite` in `expression.blood` |
| The hair never swings, without any error | Unreal hands Python a **copy** of a struct in a list. Changing it in place is lost | Change a copy and set the whole list; save even if Unreal thinks nothing changed | `changed` and `groom` in `line_up.py` |
| Swinging hair frays into frizz in a run | The solver's own numbers, and `local_bone` was `root`, so slowing the head's motion had no effect | Set `local_bone` to `head` with 0.3 of its speed; 4 points to a guide, 10 substeps, no push between strands | `groom` and `swing` in `line_up.py` |
| Streaks across the wall: strands shot off to nowhere | Only seen when a groom is swapped in play to try settings | Try settings on a fresh start, several times: whether it bursts is chance | |
| Soft parts travel 20 % further in Unreal than in the studio | The filter that stands in for legs and spine was too weak, at any frame rate | Time constant 0.033 s, measured on all outfits | `Swing` in `BloodMotion.cpp` |
| Strands at the nape stand off when she leans | Hair bound to the skin turns with the neck | Hang hair on the head bone; bind only the lashes | `swing` in `line_up.py` |
| A halo of loose strands on one side, even standing still | The hair began to swing before she had taken her first pose | Start its simulation again 0.2 s later | `NativeUpdateAnimation` in `BloodMotion.cpp` |
| Pictures show the same moment again and again, and the face seems dead | The editor's clock hardly runs between two screenshots | Judge motion with `-game -UseFixedTimeStep -FPS=30`, a picture a frame | |
| Creases between cheeks and nose look grey, white hair near skin is too dark | A fixed fill light knows nothing of what stands beside a place | Let points throw light on each other once for the whole figure: `ways: .Some(light_ways(s))` | `bounce.blood` |
| Gold looks like silver or brass | Its mirror image of the lamps was white | Metal tints what it mirrors | `pure` in `studio.blood` and `trace.blood` |
| A log line says a material is "missing usage flag MorphTargets"; fine in the editor, grey in a packaged game once a face shape moves | The glTF materials are instances of a material of Unreal's own, which does not allow face shapes | Allow it on each instance: `set_material_usage_override` | `piece` in `ue_bridge/bring.py` |
| Pale nicks on the nose and brows of a figure with maps of its own | What lies behind the nose had the same place in the picture as the nose | A triangle that would lie over its own patch starts a new one | `unroll.blood` |

## Tried and dropped

- **Rounding the sports bra's corners under the arms.** Tried twice, and both times the edge tore into tongues of skin, because the cloth came closer than 2 mm. The corners stay square.
- **New reviewers each round.** Scores stalled at 7 to 8. One reviewer who kept the thread, named exact pixels and listed what was still open got it to 9.
- **Running two film renders at once into the same folder.** They overwrite each other's frames. Two halves of the *same* outfit are fine.

## Checks that caught the most

1. `valentina trials <work> <face-model> <outfit>` for **every** outfit. The list of pieces that stretch most found faults no picture had shown.
2. After each change, compare the standing renders with the last ones. They should not change unless you meant them to.
3. Look from the front, the side and close up. Several fixes were right from one side and wrong from another.
