# Package `animation`: hand-over

Branch `t3/ports71-animation-package`. All upstream repos are MIT; each file names its source, commit and changes.

| Repo and commit | File | State | Left out |
|---|---|---|---|
| facebookresearch/momentum 634488b | `ik.blood`, used by `act --hold`, gestures | done | Scale, cameras, collision, mesh goals, sparse solvers. Not adopted in `perform.blood`, see below. |
| UPC-ViRVIG/pymotion 483abfe | `perform_bvh.blood` (test) | partial | Its loader's values for all 6 rotation and position channel orders are test cases; the reader already agreed. Dual quaternions and root-space features are not ported, because nothing here uses them. |
| TheComet/ik c472230 | `chain.blood`, used by `act --bend` | done | Trees of chains. FABRIK with its plan for limits. |
| lo-th/fullik 08854fb | `chain.blood` (same solver) | done | Hinges and branches, which `ik.blood` covers. Cone per joint, limits on the way back, best pass kept. |
| nfrechette/acl a029bc3 | `keys.blood`, used by `act --keys` | partial | Small number formats, bit rates, database: glTF cannot hold them. Shell distance, constant tracks and key dropping are ported. |
| orangeduck/GenoView 3bdab03 | `clipsheet.blood` | partial | The idea only (camera on the hips, skeleton, floor), drawn by Blood's renderer. No window, shadows or ambient occlusion. |
| hecomi/uLipSync 0605879 | `lips.blood`, used by `lips`, `act --speech`, `carry --cues` | done | Live microphone, calibration UI, L1 and cosine scores. |
| yeemachine/kalidokit 6437947 | `track.blood`, used by `act --track` | partial | The hand solver (finger points). Body uses limb directions inside `ik.blood`'s limits, not its fitted Euler formulas. |
| pixiv/three-vrm d381848 | `life.blood`, used by `act --look` | partial | VRM files, spring bones, materials. Look-at and its range maps are ported. |
| met4citizen/TalkingHead 7dfb8c0 | `life.blood`, used by `act --alive` | partial | Moods, emoji, stock poses, text to speech. Blinks, glances, lids, breath, nods and hand gestures are ported. |

Also new: `reel.blood` (takes an exported glTF apart into skeleton and clips and writes it back) and `act.blood` (the command).
README is not mine to edit. Its **Modules** table needs nine rows: act, chain, clipsheet, ik, keys, life, lips, reel, track. `speech` now also reads WAV.

## Commands

All are in `schema` and the usage text.

```
blood_render.exe act person.gltf out.gltf --name Speak --speech line.wav --alive 7 --look 0.9,1.2,1.55 --keys 0.5
blood_render.exe act walk.gltf out.gltf --over Capture --name Rail --hold hand_r=0.45,0.9,1.25,1,2
blood_render.exe act fox.gltf out.gltf --over Walk --name Tail --bend tail_tip=-0.52,0.17,0.48,0.3,1.7
blood_render.exe act person.gltf out.gltf --track points.json
blood_render.exe act fox.gltf thin.gltf --keys 1
blood_render.exe clip-sheet walk.gltf Capture steps.png --count 12 --ground steps:0.15,0.5,4
blood_render.exe clip-sheet out.gltf Speak head.png --on head --times 0,0.2,0.4,2.53
blood_render.exe lips line.wav cues.json
```

`points.json` is `{ "fps": 30, "size": [w, h], "frames": [{ "face": [478 points], "pose": [33 points] }] }`, described at the top of `track.blood`.

## Whole-body IK in `perform.blood`: tried, not adopted

Worst over two headings, planted feet in mm; jerk is the largest second difference of a leg joint in radians.

| Ground | Now: slide / off / jerk | `ik_reach`, hips free |
|---|---|---|
| flat | 0.0004 / 0.0004 / 0.53 | 0.0006 / 0.0004 / 0.45 |
| ramp:0.25 | 0.0005 / 0.0004 / 0.50 | 0.0021 / 0.0012 / 0.55 |
| steps:0.15,0.5,4 | 0.0005 / 0.0004 / 0.53 | 0.0028 / 0.0015 / 0.52 |
| steps:-0.12,0.45,6 | 0.0005 / 0.0003 / 0.53 | 1.08 / 1.14 / 1.39 |

With the hips fixed it slides up to 23 mm. `perform.blood` is unchanged.

## Checked

- Whole suite with `BLOOD_NO_VERDICT_CACHE=1`: 103 passed, 0 failed, 23 of them new. `skills/place`: 49 passed, 0 failed. Both programs build.
- IK: 60 random poses, squats included, are all reached within 1 mm inside the limits. Impossible goals keep the feet within 8 mm.
- A MetaHuman-sized person (342 joints, 53 shapes) spoke a 5.5 s line of Windows speech: 57448 keys became 968 within 0.35 mm, and `validate` passed.
- Pictures: `assets/pr/t3/port-71-repos/animation-walk-on-steps.jpg` and `animation-speaking-head.jpg`.
- Body landmarks were also checked on a pose written by hand from MediaPipe's axes, not by the test's own code.

## Known faults

- No landmarks from a real film were available, so `--track` has only seen made-up points. Real ones tremble more.
- Lips: M, B and P close the mouth only when the sound drops out; a hummed M reads as U. Needs 16 kHz or more.
- `act` needs skeletons as Blood exports them (no turn or scale at rest). Others, such as Khronos' Fox, are refused.
- Two of 400 random reachable goals leave a chain 1 to 3 mm short. A two-bone tail reaches only what 35 degrees a joint allow.
- `act` samples at 30 frames a second. A base clip with other key times moves by up to 3 mm at a fast foot.
- At a wide open mouth (cue D) the chin of the test person bulges. That is the existing `jawOpen` shape, not the clip.
