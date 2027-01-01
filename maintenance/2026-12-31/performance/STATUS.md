# PBR and animation

Started by Codex agents (materials, gaits, clip endpoints, speech) and stopped by a usage limit. Finished in a second session: capture retargeting, foot planting, transitions, command options and docs.

Windows Blood 0.0.28, native, verdict cache off: renderer 80/80 (render.log), Place 49/49 (place.log). Both tools built, `schema` parses.

**Captures.** Tested with authored walks and two CMU recordings (02_01 walk, 01_01 jump and climb; not committed). 02_01 gives 6 foot plants on steps of 0.15 by 0.45 m, and 10 when joined to itself on flat ground. Planted ankles slide and miss their ground by less than 0.001 mm in the exported keys. 01_01 was exported on a ramp and validated, its poses were not looked at.

**Faults found on the real recording and cured.** Floor creep of 5 to 9 cm, a toe 5 cm inside the next step, and an unplanted rear foot at the start of a clip.

**Animals.** All six exported with their new clips and passed the validator. One frame of each was rendered. Contact, bone length and spring tests are in `fauna_motion.blood`.

**Materials.** Poly Haven veneer, ambientCG Wood001, and Matter Library walnut and leather with their real maps rendered on the cabinet and bench. Matter Library skin loads as plain values.

**Not checked.** `carry --cues` and `carry --bvh` on a fitted person (no fitted parts or face pack on this machine; speech is tested on a small synthetic mesh), playback between keys in an engine, Unreal import.

`demo.sh FOLDER` from skills/place repeats the walk pictures, given 02_01.bvh and the scene files left in the ignored skills/place/example/out/act.
