# Ten integrations: live list

Started 2026-12-30 03:30. Updated 03:49. All done by about **05:30 to 06:00** (rough: the last five ports took 42 minutes, and some of these are bigger).

| # | What | State | Estimate |
|---|---|---|---|
| 1 | Wrap a head or body onto MetaHuman's mesh (MetaHuman Maker dfd4c40, MIT) | **done** | 25 min |
| 2 | DNA bones follow the shape | **done** | 10 min |
| 3 | Unreal import: rigged character, hair and DNA, tried in the editor | **done** | 15 min |
| 4 | Rocketbox people as test data | **working on it** | 10 min |
| 5 | Skirts that hang in exports | **done** | 15 min |
| 6 | Pose-driven bones (OpenRigLogic, MIT) | to do | 10 min |
| 7 | Hair from a sculpted shape (mesh-2-hair 7024f03, MIT) | **done** | 20 min |
| 8 | Age, weight and muscle sliders (Anny 8f35dc2) | **done** | 10 min |
| 9 | Sewing patterns (GarmentCode 3b3c23c, MIT) | to do | 15 min |
| 10 | Fast ray tracing (tinybvh 58439ef, MIT), then Cycles hair and skin | to do | 15 min |

## Log

- 03:33 Sources fetched into the ignored `test_run/next/src/`; branch `t3/metahuman-and-more`, stacked on PR #4.
- 03:46 MetaHuman Creator in UE 5.9 took both DNA files and made a rigged Maya (`metahuman`, `ue_bridge/import_human.py`); `person` makes people from sliders (0.0002 mm from the source data); exports carry a walk with the skirt hanging (checked in Blender).
- 03:49 `shape-hair` traces hairs along a sculpted shape (`shape_hair.blood`): 57,299 hairs in 3 s from mesh-2-hair's own example, waves and strands followed.
