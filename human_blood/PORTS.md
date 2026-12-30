# Repos worth porting to Blood

Checked on GitHub on 2026-12-30: licence files, activity and source layout. Sizes are of the source files named, before trimming. The first seven are ported; [STATUS.md](STATUS.md) lists them.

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
