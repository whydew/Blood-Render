# Repos worth porting to Blood

The December 31 entries cover selected algorithms and original Blood implementations. See [STATUS.md](STATUS.md) for verification and previous ports.

## Next experiments after the shared scene

These are source checks and proposed tests. Start with the export bug, then try daylight and a continuous fox body independently. The [room](../assets/pr/t3/find-renderer-repos-additions/habitat.jpg) and [animal sheet](../assets/pr/t3/find-renderer-repos-additions/species.jpg) are the baselines.

### Fix the metal before adding more materials

[Place shading](../skills/place/engine/light.blood#L227) reads roughness from red. [GLB export](../skills/place/engine/file.blood#L194) reuses that image unchanged. [glTF metallic-roughness](https://github.com/KhronosGroup/glTF/blob/main/specification/2.0/Specification.adoc#metallic-roughness-material) uses green for roughness and blue for metalness. A grey 0.25 texel therefore turns a metal factor of 1 into 0.25 on export. This affects textured metal, not the demo's constant brass.

Pack a separate linear texture with green copied from source red and blue set to 1. Keep the scalar factors. Test a polished and a brushed strip on one metal handle, unpack the GLB and assert both strips stay fully metallic. Check that the source image remains unchanged if another material uses it for colour.

### Eight sources to investigate

| Priority | Source | First Blood experiment and acceptance check |
|---|---|---|
| 1 | [sun-sky](https://github.com/andrewwillmott/sun-sky/blob/main/SunSky.cpp) (Unlicense) | [Place](../skills/place/engine/light.blood#L417) uses constant sky and background colours on a miss. Try the Preetham sky and a directly sampled sun disk. Keep existing scenes unchanged by default. Rotate the sun across the room and check the window shadow against the projected frame. Avoid counting the disk twice. |
| 2 | [fast-surface-nets-rs](https://github.com/bonsairobo/fast-surface-nets-rs/blob/main/src/lib.rs) (MIT option) | Blend signed distances for the fox torso, neck and upper legs, then extract one surface. Keep eyes, hooves and other intentional boundaries separate. Check open edges, silhouette and triangle count at two grid sizes. Rebuild coat roots on the final mesh. Surface extraction does not provide skin weights. |
| 3 | [Dem Bones](https://github.com/electronicarts/dem-bones/blob/master/include/DemBones/DemBones.h) (BSD-3-Clause) | [Animal binding](fauna.blood#L27) assigns one joint per vertex. First try distance-based weights on the fused mesh. Use the upstream weight solver as a benchmark only once matching deformed examples with identical topology exist. Compare shoulder collapse and paw drift on held-out poses. |
| 4 | [ez-tree](https://github.com/dgreenheck/ez-tree/blob/main/src/lib/tree.js) (MIT) | Generate a seeded branch skeleton once, then build near and far geometry from it. Start with solid leaf shapes to avoid depending on texture cutouts. Place a tree outside the window. Check that branch junctions stay fixed when detail changes. |
| 5 | [FastNoiseLite](https://github.com/Auburn/FastNoiseLite/blob/master/Cpp/FastNoiseLite.h) (MIT) | Place has [noise and fBm](../skills/place/engine/vec.blood#L97). Take only domain warping and cellular distances for stone, bark and terrain breakup. Verify adjacent pieces sample the same pattern at a shared world coordinate. |
| 6 | [MARTINI](https://github.com/mapbox/martini/blob/main/index.js) (ISC) | Adapt its error-driven terrain triangulation to 257 by 257 height samples. Test flat and ridged tiles at several error limits. Synchronize shared boundary splits across detail levels and check for cracks. Use a different mesh for caves and overhangs. |
| 7 | [Jolt ConvexHullBuilder](https://github.com/jrouwe/JoltPhysics/blob/master/Jolt/Geometry/ConvexHullBuilder.h) (MIT) | Fit hulls to individual angled chair legs and braces. [Current collision boxes](../skills/place/engine/solids_collision.blood) require orthogonal faces. Verify every source vertex is enclosed and a probe still passes between the legs. A single hull around the chair would fill that gap. |
| 8 | [OpenEXR](https://github.com/AcademySoftwareFoundation/openexr) (BSD-3-Clause) and [file layout](https://openexr.com/en/latest/OpenEXRFileLayout.html) | Export [Place film](../skills/place/engine/light.blood#L578) as single-part uncompressed FLOAT RGB scanlines before tone mapping. Read it with the reference library and compare a highlight above 1, a dark patch and asymmetric corners to catch clipping and flipped rows. |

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
| [BlenderTools](https://github.com/EpicGames/BlenderTools), [metahuman-to-glb](https://github.com/creategamecharacters/metahuman-to-glb), [charbaby](https://github.com/directed-games/charbaby) | MIT, but they are pipelines around Blender |
| [FashionCraft](https://github.com/opopina/fashioncraft), [Digital Salon](https://github.com/digital-salon/Digital-Salon), [gaussian-hair-groom](https://github.com/suterusu-desu/gaussian-hair-groom) | MIT, but whole apps or built for the GPU. GarmentCode and GroomLab cover the parts we need |
| [Perm](https://github.com/c-he/perm), [UniRig](https://github.com/VAST-AI-Research/UniRig), [ComfyUI-HairDeck](https://github.com/visualbruno/ComfyUI-HairDeck) | Good licences, but they are neural networks or wrappers round one |
| [MHR](https://github.com/facebookresearch/MHR), [SOMA-X](https://github.com/NVlabs/SOMA-X) | Apache-2.0 and good, but they do GNM's job |
| Embree, Open Image Denoise, Warp, Newton, ppf-contact-solver, Alembic, LightUSD | Too large, or built for the GPU. The entries above cover what we need from them |

When a port lands, name its repo, commit and licence at the top of the Blood file, and move its row to STATUS.md.
