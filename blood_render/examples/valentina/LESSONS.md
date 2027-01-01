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

## Tried and dropped

- **Rounding the sports bra's corners under the arms.** Tried twice, and both times the edge tore into tongues of skin, because the cloth came closer than 2 mm. The corners stay square.
- **New reviewers each round.** Scores stalled at 7 to 8. One reviewer who kept the thread, named exact pixels and listed what was still open got it to 9.
- **Running two film renders at once into the same folder.** They overwrite each other's frames. Two halves of the *same* outfit are fine.

## Checks that caught the most

1. `valentina trials <work> <face-model> <outfit>` for **every** outfit. The list of pieces that stretch most found faults no picture had shown.
2. After each change, compare the standing renders with the last ones. They should not change unless you meant them to.
3. Look from the front, the side and close up. Several fixes were right from one side and wrong from another.
