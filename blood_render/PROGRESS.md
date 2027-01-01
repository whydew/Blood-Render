# Ten integrations: live list

Started 2026-12-30 03:30. Updated 04:30. All ten are done.

| # | What | State | Estimate |
|---|---|---|---|
| 1 | Wrap a head or body onto MetaHuman's mesh (MetaHuman Maker dfd4c40, MIT) | **done** | 25 min |
| 2 | DNA bones follow the shape | **done** | 10 min |
| 3 | Unreal import: rigged character, hair and DNA, tried in the editor | **done** | 15 min |
| 4 | Rocketbox people as test data | **done** | 10 min |
| 5 | Skirts that hang in exports | **done** | 15 min |
| 6 | Pose-driven bones (OpenRigLogic, MIT) | **done** | 10 min |
| 7 | Hair from a sculpted shape (mesh-2-hair 7024f03, MIT) | **done** | 20 min |
| 8 | Age, weight and muscle sliders (Anny 8f35dc2) | **done** | 10 min |
| 9 | Sewing patterns (GarmentCode 3b3c23c, MIT) | **done** | 15 min |
| 10 | Fast ray tracing (tinybvh 58439ef, MIT), then Cycles hair and skin | **done** | 15 min |

## Log

- 03:33 Sources fetched into the ignored `test_run/next/src/`; branch `t3/metahuman-and-more`, stacked on PR #4.
- 03:46 MetaHuman Creator in UE 5.9 took both DNA files and made a rigged Maya (`metahuman`, `ue_bridge/import_human.py`); `person` makes people from sliders (0.0002 mm from the source data); exports carry a walk with the skirt hanging (checked in Blender).
- 03:49 `shape-hair` traces hairs along a sculpted shape (`shape_hair.blood`): 57,299 hairs in 3 s from mesh-2-hair's own example, waves and strands followed.
- 03:52 `metahuman` now takes any rigged glTF: two Rocketbox people and two slider people became MetaHumans on the first try, skins 2.6 to 2.9 mm apart. Broke on them: guessed wrists (fixed, real joints are used); low-poly sources leave facets.
- 04:00 Pose-driven bones: `dna_pose.blood`, `dna --bend`; same as OpenRigLogic compiled here within 0.06 mm over 12 poses.
- 04:07 Clothes: `sewing.blood`, `person --wear pattern.json`; four GarmentCode patterns worn by four bodies (`test_run/next/sew/sheet.png`).
- 04:30 Light followed through skin and hair: `bvh.blood`, `trace.blood`, `studio --trace 128` (3 minutes for one bust; the plain studio picture is unchanged). `import` tried in the Unreal editor. 30 of 30 tests and 13 of 13 `carry` checks pass.
- 2026-12-31 Renamed `human_blood` to `blood_render` everywhere: folder, namespace, program, schema ids. Blood Review still opens files saved under the old name.
- 2027-01-01 `gnome` from 54 s to 4.8 s: modelling on all threads, thrown light in `bounce.blood`. Numbers and limits against Bloodclay in `examples/gnome/README.md`.
