# Repos worth porting to Blood

The December 31 entries cover selected algorithms and original Blood implementations. See [STATUS.md](STATUS.md) for verification and previous ports. [REPOS.md](REPOS.md) records the original ranking of 100 candidates. The [integration log](../maintenance/2026-12-31/ports71/STATUS.md) tracks the 71 selected for Blood.

## Ranked ports

Each package links to its upstream revisions, command examples, tests and remaining limits.

| Package | Where to start |
|---|---|
| [Animals](../maintenance/2026-12-31/ports71/animals.md) | Add `--surface 64` to `fauna` for a fused body. Use `--coat-style shells` for fur layers in glTF. |
| [Clothing and physics](../maintenance/2026-12-31/ports71/cloth.md) | Use `person --wear tee --wear skirt` to fit garments and Place's `settle` to drop props. |
| [Buildings](../maintenance/2026-12-31/ports71/buildings.md) | Use `floor` for furnished rooms, `roof` for a footprint or `street` for closed building ways in a local OSM extract. |
| [Surface flow](../maintenance/2026-12-31/ports71/flow.md) | Run `mesh quads` on a fused body, `mesh distance` for bands along its surface or `mesh comb` for coat guides. |
| [Materials](../maintenance/2026-12-31/ports71/materials.md) | Bake a Matter Library graph with `pbr`, extend its maps with `grow` or make a tile with `pattern`. |
| [Meshes](../maintenance/2026-12-31/ports71/meshes.md) | Use `mesh fill` for holes or `mesh fuse` for overlapping shells. Remove fur before fusing. |
| [Props](../maintenance/2026-12-31/ports71/props.md) | Cut a concave solid with `boolean`, then bend it with `deform` or split it with `fracture`. |
| [Outdoors](../maintenance/2026-12-31/ports71/outdoors.md) | Build terrain first so grass and plants can follow its height and avoid streams. |
| [Animation](../maintenance/2026-12-31/ports71/animation.md) | Use `act` on a rigged glTF and inspect the result with `clip-sheet`. Speech needs face shapes. |
| [Rendering](../maintenance/2026-12-31/ports71/rendering.md) | Set the finish with Place's `surface` and compare it under the same lighting with `look`. |

## PBR material libraries

**Ready for Place.** The [Poly Haven wood mirror](https://github.com/zuujis-cc0/polyhaven-textures-wood) hosts individual [CC0 textures](https://polyhaven.com/license). For the [American Walnut Veneer](https://polyhaven.com/a/american_walnut_veneer) test, use the [pinned 1K folder](https://github.com/zuujis-cc0/polyhaven-textures-wood/tree/f05c7edfe1f7c7a88ede052ad82093f87498b760/american_walnut_veneer/1k). Download just the three JPEGs below into the generator's working directory. Keep them there when rendering or exporting the piece.

```blood
let p = place.cabinet(0.84, 0.42, 0.84)
p.stuffs[0] = place.Stuff {
    name: "walnut", color: place.v3(1.0, 1.0, 1.0), rough: 1.0,
    picture: "american_walnut_veneer_diff_1k.jpg",
    bump: "american_walnut_veneer_nor_gl_1k.jpg",
    rough_picture: "american_walnut_veneer_rough_1k.jpg",
    tile: place.v2(1.0, 1.0)
}
```

[Cabinet comparison](../assets/pr/t3/find-renderer-repos-additions/walnut.jpg) shows the original tinted, coated finish on the left and the mapped finish on the right. This replaces the whole wood material while keeping the brass. Use the OpenGL normal and separate roughness image. The packed ARM image puts occlusion in red, which [Place](../skills/place/engine/shape.blood) reads as roughness.

**Importer.** `place.exe pbr` does this for a saved piece. It reads a Poly Haven or ambientCG set by file name and the `open_pbr_surface` of a [Matter Library](https://github.com/Imrsv-tools/Matter-Library) MaterialX file (CC0 materials). Commands are in [SCENES.md](SCENES.md#photographed-and-materialx-materials).

| Source | In `skills/place/engine/pbr.blood` | Left out |
|---|---|---|
| Poly Haven and ambientCG folders | Colour, OpenGL normal and roughness of one resolution, with tile size | Displacement, occlusion, metalness maps, DirectX normals |
| Matter Library `.mtlx` | Colour or colour map, tint, normal, roughness, metalness, IOR, coat, fuzz, transmission weight, metres per tile | Grime, dust and scratch layers, subsurface and other node graphs |

## Character and animal animation, 2026-12-31

Commands are in [SCENES.md](SCENES.md#captured-people) and the checks in the [verification log](../maintenance/2026-12-31/performance/STATUS.md). All upstream code is MIT. These are offline versions that write keyed clips.

| Source | Blood implementation | Left out |
|---|---|---|
| [threejs-procedural-animals](https://github.com/majidmanzarpour/threejs-procedural-animals) | `fauna_motion.blood`: walk, trot, gallop, turns and a walk-to-trot change with planted paws, flight and glide with elbow and wrist, a swimming wave through a jointed spine | Arbitrary terrain under paws (even slopes up to 5 percent only), takeoff and landing |
| [animal-proc-anim](https://github.com/argonautcode/animal-proc-anim) | `fauna_motion.blood`: lizard crawl, and an alternating tripod for the beetle | FABRIK chains, two-bone legs need none |
| [ALS-Refactored](https://github.com/Sixze/ALS-Refactored) | `perform.blood`: heel and toe trace, sole turned to the slope, step edges refused, hips lowered to reach | Live traces against a Place scene. Ground is flat, a ramp or steps |
| [Motion-Matching](https://github.com/orangeduck/Motion-Matching) | `perform.blood`: contact locks, inertialized transitions and a feature search for the frame to enter the next capture | The per-frame database controller |
| [UniVRM](https://github.com/vrm-c/UniVRM) | `perform_bvh.blood`: rest-relative retargeting scaled by leg length. `fauna_motion.blood`: damped tips with fixed length and a collider for tails, ears and antennae | Springs on people, whose rig has no hair bones |
| [JLPM22 MotionMatching](https://github.com/JLPM22/MotionMatching) | `perform_bvh.blood`: BVH reading with any channel order, Blood, Mixamo and CMU joint names | Fingers and toes, which the 17-bone rig lacks |
| [Rhubarb Lip Sync](https://github.com/DanielSWolf/rhubarb-lip-sync) | `speech.blood`: its JSON mouth cues become weights on the exported face shapes, blended over cue boundaries | Running Rhubarb, which stays a separate tool |

Clips now keep their last pose or carry the travelled distance instead of snapping back to the first frame. `motion` samples shape weights as well as bones.

## Daylight, terrain, organic meshes and export

See [the garden walkthrough](SCENES.md#daylight-and-the-garden) and [verification results](../maintenance/2026-12-31/outdoors/STATUS.md).

### Metal texture packing

[GLB export](../skills/place/engine/file.blood) now copies [Place roughness](../skills/place/engine/light.blood) from red to green and sets blue to 1 for the [glTF metallic-roughness model](https://github.com/KhronosGroup/glTF/blob/main/specification/2.0/Specification.adoc#metallic-roughness-material). Scalar roughness and metal factors are preserved.

The packed texture has a separate cache key so the same source can also be used for colour.

### Source mapping

| Order | Source | Blood implementation |
|---|---|---|
| 1 | [sun-sky](https://github.com/andrewwillmott/sun-sky/blob/main/SunSky.cpp) (Unlicense) | Preetham daylight and a directly sampled sun disk with complementary weighting on bounce hits. |
| 2 | [fast-surface-nets-rs](https://github.com/bonsairobo/fast-surface-nets-rs/blob/main/src/lib.rs) (MIT option) | Surface Nets extraction on the fox torso, neck and upper legs with coat roots sampled on the fused mesh. |
| 3 | [Dem Bones](https://github.com/electronicarts/dem-bones/blob/master/include/DemBones/DemBones.h) (BSD-3-Clause) | Constrained weights for two fixed transforms. Corrected Walk frames are optional. |
| 4 | [ez-tree](https://github.com/dgreenheck/ez-tree/blob/main/src/lib/tree.js) (MIT) | Seeded branch skeleton with solid foliage and two detail levels. |
| 5 | [FastNoiseLite](https://github.com/Auburn/FastNoiseLite/blob/master/Cpp/FastNoiseLite.h) (MIT) | Cellular distance and domain warping using the Place hash, without upstream table parity. |
| 6 | [MARTINI](https://github.com/mapbox/martini/blob/main/index.js) (ISC) | Error-driven binary triangles on a 257 by 257 grid with fixed shared boundaries. |
| 7 | [Jolt ConvexHullBuilder](https://github.com/jrouwe/JoltPhysics/blob/master/Jolt/Geometry/ConvexHullBuilder.h) (MIT) | Incremental convex hulls per component using visible faces and horizon edges. No convex radius. |
| 8 | [OpenEXR](https://github.com/AcademySoftwareFoundation/openexr) (BSD-3-Clause) and [file layout](https://openexr.com/en/latest/OpenEXRFileLayout.html) | Single-part uncompressed FLOAT RGB output for Place films. |

## Implemented subsets

### Props, buildings and animals, 2026-12-31

See [shared scenes](SCENES.md) for commands and limits. The examples use original Blood geometry. The upstream projects below supplied algorithms, design references or test data.

#### Props and buildings

[fill_outline](../skills/place/engine/shape.blood#L364) takes one outline without holes. [Place scenes](../skills/place/engine/scene.blood) already position repeated pieces and [Unreal export](../skills/place/engine/unreal.blood) records their transforms. Keep windows, trim and hardware reusable.

| Order | Source | Blood implementation |
|---|---|---|
| 1 | [Clipper2](https://github.com/AngusJohnson/Clipper2) (Boost 1.0) | Rectangular panel difference and mitered opening offsets in Place. Windows leave interior rings and floor-level doors create notches. |
| 2 | [earcut.hpp](https://github.com/mapbox/earcut.hpp) (ISC) | Bridge and ear clipping for one simple interior polygon in `pierced_panel`. |
| 3 | [py_straight_skeleton](https://github.com/iconbuild/py_straight_skeleton) (BSD-3-Clause) | Equal-pitch wavefront planes for convex footprints. Equal-width L and courtyard plans have explicit ridge layouts. |
| 4 | [CoACD](https://github.com/SarahWeiii/CoACD) (MIT) | Volume-error split cost for axis-aligned box decomposition. Limited to closed orthogonal geometry and 4096 cells. |
| 5 | [Manifold](https://github.com/elalish/manifold) (Apache-2.0) | Half-space face splitting and edge pairing for closed convex inputs. The tests include an angled through-hole. |

**Camera matching.** [fSpy](https://github.com/perarnia/fSpy) inspired the two-point workflow. Place solves the centred pinhole equations directly in Blood and checks the known span.

#### Animals

| Order | Source | Blood implementation |
|---|---|---|
| 1 | [Khronos Fox](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/Fox) | The external fixture exercises the validator and six pose samples through OBJ reload. Model by PixelMannen (CC0), rig and animation by tomkranis and conversion by AsoboStudio and scurest (CC BY 4.0). |
| 2 | Infinigen [carnivores](https://github.com/princeton-vl/infinigen/blob/main/src/infinigen/assets/objects/creatures/carnivore.py), [herbivores](https://github.com/princeton-vl/infinigen/blob/main/src/infinigen/assets/objects/creatures/herbivore.py) and [birds](https://github.com/princeton-vl/infinigen/blob/main/src/infinigen/assets/objects/creatures/bird.py) (BSD-3-Clause) | Independent procedural layouts for fox, deer, bird, lizard, beetle and fish. No Blender dependency or upstream body data. |
| 3 | [ozz-animation foot IK](https://github.com/guillaumeblanc/ozz-animation/tree/master/samples/foot_ik) (MIT) | Two-bone reach and pole plane for procedural legs. Flat-ground Walk on fox and deer. Terrain and hock controls remain open. |

**Coats.** Triangle-sampled roots, density, length, comb angle, guard hairs and undercoat. [GroomLab cards](strand.blood) provide a lighter option.

**Shared scene.** [Habitat](../skills/place/example/habitat.txt) puts a posed fox and a person beside a cabinet and a bench. Place works in metres. Keep the original glTF for animation.

### Renderer shortlist, 2026-12-31

The following changes are automatic. Studio-to-Unreal tangent parity and equal-time rendering benchmarks remain open.

1. [MikkTSpace](https://github.com/mmikk/MikkTSpace/blob/master/mikktspace.h) (zlib) informed [indexed triangle tangents](tangent.blood). [glTF export](gltf.blood) splits mirrored orientations with skin and morph data. It assumes indices already split at UV and normal seams. No spatial welding, quad handling or changes to Studio shading.
2. [pbrt-v4](https://github.com/mmp/pbrt-v4/blob/master/src/pbrt/cpu/integrators.cpp) (Apache-2.0) informed [direct lighting](trace.blood). Diffuse cloth samples a key-light lobe and the normal bounce, weighting both with the power heuristic. Other materials keep their existing sampling.

### Verification sources

| Repo | First check |
|---|---|
| [Khronos glTF-Validator](https://github.com/KhronosGroup/glTF-Validator) (Apache-2.0) | Run the CLI on the full rig and both LODs with their buffers and textures. Save the JSON reports. Check [diagnostics](https://github.com/KhronosGroup/glTF-Validator/blob/main/ISSUES.md) for non-normalized weights and runtime-generated tangent space. The latter warning should disappear on normal-mapped primitives with explicit tangents. |
| [Khronos glTF-Sample-Assets](https://github.com/KhronosGroup/glTF-Sample-Assets) | Use [NormalTangentTest](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/NormalTangentTest) (CC0) for generated tangents and [NormalTangentMirrorTest](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/NormalTangentMirrorTest) (Analytical Graphics, Inc., CC BY 4.0) for supplied tangents. Compare the mapped shapes to their geometric counterparts in a viewer before testing Blood exports. |
| [NVlabs FLIP](https://github.com/NVlabs/flip) (BSD-3-Clause) | Compare aligned, tone-mapped previews with LDR-FLIP. Lock camera, lights, exposure and resolution. Keep the error heatmap and separate face, hair and cloth crops so the paper background cannot hide local changes. Use linear pixels for the brightness check above. |

`EpicGames/UnrealEngine` is not public: it needs a GitHub account linked to Epic, and the installed 5.9 has the same source. Code ported from it (`bind.blood` and `spread` in `studio.blood`) may only be shared with other Unreal licensees, so take the open repo where there is one.

Not needed from Unreal: `HairCardsBuilder.cpp` makes cards from hairs, which `strand.blood` already does with GroomLab's method. `TransferBoneWeights.cpp` does the job of `transfer.blood`, and `MeshSimplify.cpp` that of `simplify.blood`.

## Use as they are

Tools and test data, not code to port.

| What | For |
|---|---|
| [Unreal Engine Skills for Claude Code](https://github.com/EpicGames/unreal-engine-skills-for-claude-code-plugin), MIT, with the `ModelContextProtocol` and `AllToolsets` plugins that come with 5.9 | An agent can drive the editor and look at imported characters, as was done for Maya. The engine's `MetaHumanGenerator` toolset also makes and edits MetaHumans |
| [Unreal Groom Alembic Exporter](https://github.com/effectustasi/unreal-groom-alembic-exporter), MIT, made for 5.7 | Getting a Groom back out of Unreal to compare with what `abc.blood` wrote |
| [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox), MIT, and its [glTF copies](https://github.com/ch-bas/rocketbox-threejs) | 115 rigged people with face shapes, to test on someone other than Maya |

## Port when needed

| Repo and licence | Take | When |
|---|---|---|
| [any-hair](https://github.com/baitouwuya/any-hair), Apache-2.0 | `geodesic_and_clumps.cpp`, `strand_rooting.cpp`, `facial_hair.cpp` (108 to 205 KB each) | beards. `shape_hair.blood` does the head with mesh-2-hair's method |
| [blender-gpu-xpbd](https://github.com/baitouwuya/blender-gpu-xpbd), Apache-2.0 | `cloth_hair_module.cpp` (127 KB) | hair needs real physics. The XPBD solver is here, not in any-hair |
| [HairDeck](https://github.com/hyz317/HairDeck), Apache-2.0 | `cards/topology.py` (11 KB) | little to gain: the rest is neural networks. GroomLab's cards look like the better source |
| [Ten Minute Physics](https://github.com/matthias-research/pages) (the cloth demo's file is MIT) and [PositionBasedDynamics](https://github.com/InteractiveComputerGraphics/PositionBasedDynamics), MIT | XPBD cloth, self-collision | Open Cloth Sim is not enough, or cloth must not pass through itself |
| [ufbx](https://github.com/ufbx/ufbx), MIT or public domain | FBX reading | characters must come in from FBX |
| [xatlas](https://github.com/jpcy/xatlas), MIT | UV unwrapping | we make meshes that have no UVs |

## Leave out

| Repos | Why |
|---|---|
| [DiffLocks](https://github.com/Meshcapade/difflocks), [DECA](https://github.com/yfeng95/DECA), [SMPL-X](https://github.com/vchoutas/smplx) | Non-commercial research only |
| [SAFE-Hair](https://github.com/SAFE-Hair/Code), [Im2Haircut](https://github.com/Vanessik/Im2Haircut) | No licence file, and neural networks |
| MakeHuman and MPFB2 code, CharMorph, MB-Lab | AGPL or GPL code. MakeHuman's CC0 shapes are fine to use |
| [MetaHuman DNA Calibration](https://github.com/EpicGames/MetaHuman-DNA-Calibration), [Unity hair](https://github.com/Unity-Technologies/com.unity.demoteam.hair) | Tied to Epic's and Unity's own licences. OpenRigLogic reads and writes DNA under MIT |
| [frostbitten-hair-webgpu](https://github.com/Scthe/frostbitten-hair-webgpu) | GroomLab's hair light does more, from a repo we already use |
| [Character DNA add-on](https://github.com/poly-hammer/character-dna-addon) | GPL |
| [GNM-to-MetaHuman](https://github.com/wolegequwangge/GNM-to-MetaHuman) | Its own licence excludes Anthropic and names Claude and Claude Code, so leave it alone |
| [BlenderTools](https://github.com/EpicGames/BlenderTools), [metahuman-to-glb](https://github.com/creategamecharacters/metahuman-to-glb), [charbaby](https://github.com/directed-games/charbaby) | MIT, but they are pipelines around Blender |
| [FashionCraft](https://github.com/opopina/fashioncraft), [Digital Salon](https://github.com/digital-salon/Digital-Salon), [gaussian-hair-groom](https://github.com/suterusu-desu/gaussian-hair-groom) | MIT, but whole apps or built for the GPU. GarmentCode and GroomLab cover the parts we need |
| [Perm](https://github.com/c-he/perm), [UniRig](https://github.com/VAST-AI-Research/UniRig), [ComfyUI-HairDeck](https://github.com/visualbruno/ComfyUI-HairDeck) | Good licences, but they are neural networks or wrappers round one |
| [MHR](https://github.com/facebookresearch/MHR), [SOMA-X](https://github.com/NVlabs/SOMA-X) | Apache-2.0 and good, but they do GNM's job |
| Embree, Open Image Denoise, Warp, Newton, ppf-contact-solver, Alembic, LightUSD | Too large, or built for the GPU. The entries above cover what we need from them |

When a port lands, name its repo, commit and licence at the top of the Blood file, and move its row to STATUS.md.
