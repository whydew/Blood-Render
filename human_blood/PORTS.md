# Repos worth porting to Blood

Checked on GitHub on 2026-12-30: licence files, activity and source layout. Sizes are of the source files named, before trimming. Nothing below is ported yet.

`hair_suite.blood` only borrows ideas from the first four hair repos. Its curls are simplified, its "FTL-XPBD" step is follow-the-leader with no XPBD, and its cards are one strip per strand.

## Port, in this order

| # | Repo and licence | Take | What it gives us |
|---|---|---|---|
| 1 | [mesh-2-hair](https://github.com/vibegameengine/mesh-2-hair), MIT | `alembicExporter.ts` (26 KB), `strandFrameMath.ts` (7 KB) | Writes Unreal Groom `.abc` files with no libraries, so the single hairs from `groom.blood` can reach Unreal. The frame maths stops cards from flipping where `perp_basis` switches axis |
| 2 | [GroomLab](https://github.com/thekesslereffect/groomlab), Apache-2.0 | `curl_op.cpp` (39 KB), `shape_ops.cpp` (50 KB), `extra_ops.cpp` (23 KB) and the parts of the look kernels they call; then `cards.cpp` (125 KB) | Real curls, length and width profiles for softer ends, twist and smoothing; then better cards |
| 3 | [google/GNM](https://github.com/google/GNM), Apache-2.0 | `gnm_deformation_rig.py` (35 KB), plus the weights, joints and UVs already in the model file | The model's own body joints and skin weights in place of our automatic ones |
| 4 | [RobustSkinWeightsTransferCode](https://github.com/rin-23/RobustSkinWeightsTransferCode), MIT | `main.cpp` (14 KB), plus a sparse solver, which it gets from libigl and Eigen | Clothes that take their weights cleanly from the body |
| 5 | [Humanoit](https://github.com/azakhary/humanoit), MIT for its own code only | hand, nail and skin files in `src/extremities`; `cornea.js`, `iris.js`, `brow-fibers.js` in `src/portrait` (13 to 19 KB each) | Sharper hands and better eyes and brows. Most of its models, artwork and data are excluded from the MIT licence |
| 6 | [ICT-FaceKit](https://github.com/USC-ICT/ICT-FaceKit), MIT | expression shapes, with [deformation transfer](https://github.com/vasiliskatr/deformation_transfer_ARkit_blendshapes) (MIT) | Faces that move by ARKit names. Needs morph targets in `gltf.blood` first |
| 7 | [meshoptimizer](https://github.com/zeux/meshoptimizer), MIT | the simplifier | Levels of detail. Maya exports 348,340 triangles, 188,864 of them hair |

## Port when needed

| Repo and licence | Take | When |
|---|---|---|
| [mesh-2-hair](https://github.com/vibegameengine/mesh-2-hair), MIT | flow field, lock analysis and strand tracing (21, 151 and 151 KB) | we want strands from a sculpted hair mesh |
| [any-hair](https://github.com/baitouwuya/any-hair), Apache-2.0 | `geodesic_and_clumps.cpp`, `strand_rooting.cpp`, `facial_hair.cpp` (108 to 205 KB each) | the same job, or beards. Pick this or mesh-2-hair, not both |
| [blender-gpu-xpbd](https://github.com/baitouwuya/blender-gpu-xpbd), Apache-2.0 | `cloth_hair_module.cpp` (127 KB) | hair needs real physics. The XPBD solver is here, not in any-hair |
| [HairDeck](https://github.com/hyz317/HairDeck), Apache-2.0 | `cards/topology.py` (11 KB) | little to gain: the rest is neural networks. GroomLab's cards look like the better source |
| [Cycles](https://github.com/blender/cycles) and [pbrt-v4](https://github.com/mmp/pbrt-v4), Apache-2.0 | hair scattering (17 KB) and random-walk skin (21 KB) in Cycles; `bxdfs` in pbrt | sheets should look closer to a path tracer |
| [frostbitten-hair-webgpu](https://github.com/Scthe/frostbitten-hair-webgpu), MIT | `marschner.wgsl.ts` (7 KB) | a small first step to better hair light |
| [tinybvh](https://github.com/jbikker/tinybvh), MIT | BVH build and traversal | before any path tracing, or for cloth against the body |
| [Ten Minute Physics](https://github.com/matthias-research/pages) (the cloth demo's file is MIT) and [PositionBasedDynamics](https://github.com/InteractiveComputerGraphics/PositionBasedDynamics), MIT | XPBD cloth, self-collision | skirts need to rest on the body |
| [GarmentCode](https://github.com/maria-korosteleva/GarmentCode), MIT | parametric sewing patterns | we make new clothes instead of fitting old ones |
| [Anny](https://github.com/naver/anny), Apache-2.0 with CC0 MakeHuman data | `phenotype.py` (22 KB) | we want age, weight and muscle sliders. `target.blood` already reads the shapes |
| [ufbx](https://github.com/ufbx/ufbx), MIT or public domain | FBX reading | characters must come in from FBX |
| [xatlas](https://github.com/jpcy/xatlas), MIT | UV unwrapping | we make meshes that have no UVs |

## Leave out

| Repos | Why |
|---|---|
| [DiffLocks](https://github.com/Meshcapade/difflocks), [DECA](https://github.com/yfeng95/DECA), [SMPL-X](https://github.com/vchoutas/smplx) | Non-commercial research only |
| [SAFE-Hair](https://github.com/SAFE-Hair/Code), [Im2Haircut](https://github.com/Vanessik/Im2Haircut) | No licence file, and neural networks |
| MakeHuman and MPFB2 code, CharMorph, MB-Lab | AGPL or GPL code. MakeHuman's CC0 shapes are fine to use |
| [MetaHuman DNA Calibration](https://github.com/EpicGames/MetaHuman-DNA-Calibration), [Unity hair](https://github.com/Unity-Technologies/com.unity.demoteam.hair) | Tied to Epic's and Unity's own licences |
| [Perm](https://github.com/c-he/perm), [UniRig](https://github.com/VAST-AI-Research/UniRig), [ComfyUI-HairDeck](https://github.com/visualbruno/ComfyUI-HairDeck) | Good licences, but they are neural networks or wrappers round one |
| [MHR](https://github.com/facebookresearch/MHR), [SOMA-X](https://github.com/NVlabs/SOMA-X) | Apache-2.0 and good, but they do GNM's job |
| Embree, Open Image Denoise, Warp, Newton, ppf-contact-solver, Alembic, LightUSD | Too large, or built for the GPU. The entries above cover what we need from them |

When a port lands, name its repo, commit and licence at the top of the Blood file, and move its row to STATUS.md.
