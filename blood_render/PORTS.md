# Repos worth porting to Blood

Checked on GitHub on 2026-12-30: licence files, activity and source layout. Sizes are of the source files named, before trimming. Fifteen, and two files of Unreal, are ported; [STATUS.md](STATUS.md) lists them.

## Port next

### Props, buildings and animals, 2026-12-31

**Start with two small builds.** Make a windowed wall and a cabinet door from the same profile operation in [Place](../skills/place/SKILL.md). Separately, pass a walking fox through the rig pipeline before building an animal generator. These are proposed checks, still to run.

#### Props and buildings

[fill_outline](../skills/place/engine/shape.blood#L364) takes one outline without holes. [Place scenes](../skills/place/engine/scene.blood) already position repeated pieces and [Unreal export](../skills/place/engine/unreal.blood) records their transforms. Keep windows, trim and hardware reusable.

| Order | Source | Smallest useful addition and check |
|---|---|---|
| 1 | [Clipper2](https://github.com/AngusJohnson/Clipper2) (Boost 1.0) | Port 2D difference and offset for wall openings, panel borders and trim. Test a window entirely inside a wall and a door touching the floor. The door must become a notch, with no strip across the threshold. |
| 2 | [earcut.hpp](https://github.com/mapbox/earcut.hpp) (ISC) | Triangulate clean profiles with inner rings if Clipper2's own triangulation fails the fixtures. Extrude both faces and connect every ring. A 4 × 3 m wall with a 1 × 2 m opening must have 10 m² on each broad face, outward normals and no open edges. |
| 3 | [py_straight_skeleton](https://github.com/iconbuild/py_straight_skeleton) (BSD-3-Clause) | Use skeleton faces and event times for equal-pitch hip roofs. Raise each vertex by its inward travel times the slope. Check ridge height on a rectangle, then valleys on an L-shaped plan and drainage around a courtyard. |
| 4 | [CoACD](https://github.com/SarahWeiii/CoACD) (MIT) | Try the standalone convex decomposition tool on concave props for Unreal collision. Check that a probe passes between chair legs and hits the seat. Prefer simple boxes for walls and stairs. |
| 5 | [Manifold](https://github.com/elalish/manifold) (Apache-2.0) | Use as a reference for solid booleans when a flat profile cannot describe the cut. Try an angled through-hole in a bracket. Check volume and closed edges against a known solid before attempting a large port. |

**Camera matching can start independently.** [fSpy](https://github.com/perarnia/fSpy) (GPL-3.0) solves a camera from perspective lines. Use the app externally and map its camera into a Place view. Set scale from a known span, then measure pixel error on corners withheld from calibration. This addresses the manual first step in Place.

#### Animals

| Order | Source | Smallest useful addition and check |
|---|---|---|
| 1 | [Khronos Fox](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/Fox) | Compare Survey, Walk and Run separately with a reference viewer. Check bind pose, paws, spine and tail at matching times after import and export. Preserve arbitrary joint names and parentage. Model by PixelMannen (CC0), rig and animation by tomkranis and conversion by AsoboStudio and scurest (CC BY 4.0). |
| 2 | Infinigen [carnivores](https://github.com/princeton-vl/infinigen/blob/main/src/infinigen/assets/objects/creatures/carnivore.py), [herbivores](https://github.com/princeton-vl/infinigen/blob/main/src/infinigen/assets/objects/creatures/herbivore.py) and [birds](https://github.com/princeton-vl/infinigen/blob/main/src/infinigen/assets/objects/creatures/bird.py) (BSD-3-Clause) | Study the part layouts. Build one Blood quadruped with adjustable spine, muzzle, limb lengths and tail. Check shoulder and hip placement in side and front views. Give birds their own wing and leg layout. |
| 3 | [ozz-animation foot IK](https://github.com/guillaumeblanc/ozz-animation/tree/master/samples/foot_ik) (MIT) | Adapt the two-bone solve to one limb segment pair at a time. Supply separate paw contact intervals and hock controls. Measure stance drift and ground penetration on a ramp. The sample alone does not lock paws. |

**Reuse Blood for coats.** Start with [strand clumping and cards](strand.blood). Attach roots by triangle and barycentric coordinates, paint growth direction, density and length, then vary undercoat and guard hairs separately. Test a bending shoulder, bare nose and ear edges in motion. Compare the strand silhouette with the distant card version.

**Shared scene check.** Place a posed fox beside the cabinet under the window. Verify scale against the opening, paw contact with the floor and consistent shadows. Use one explicit conversion between [Studio centimetres](studio.blood#L7) and Place metres. Keep the rigged original for Unreal even if the Place preview uses a static pose.

### Renderer shortlist, 2026-12-31

Start with a normal-mapped export and the Khronos checks below. These are proposals. No visual defect or speedup has been measured yet.

1. **Keep normal maps consistent from Studio to Unreal.** [Studio](studio.blood#L489) uses interpolated tangents and bitangents. [glTF export](gltf.blood#L217) writes UVs and normals and can attach a [normal map](gltf.blood#L290), but leaves tangent generation to the importer. Compare the current basis with [MikkTSpace](https://github.com/mmikk/MikkTSpace/blob/master/mikktspace.h) (zlib licence). If they agree, export the existing basis. Otherwise port the [generator](https://github.com/mmikk/MikkTSpace/blob/master/mikktspace.c) once in Blood for both paths. Emit a four-component tangent including handedness after coordinate conversion. Split vertices where corners disagree and carry weights and morph deltas through the split. Test a mirrored seam on a posed mesh in Studio and Unreal with imported tangents. Check the normal direction on each side and verify the pose and expressions survive.
2. **Sample the studio lights directly in the path tracer.** [traced](trace.blood#L367) picks up the studio environment when a ray escapes. Study [pbrt-v4's light sampling](https://github.com/mmp/pbrt-v4/blob/master/src/pbrt/lights.cpp) and [PathIntegrator](https://github.com/mmp/pbrt-v4/blob/master/src/pbrt/cpu/integrators.cpp) (Apache-2.0). First try one visibility ray on diffuse cloth, sampling directions by studio brightness and solid angle. Combine it with the existing bounce using multiple importance sampling on both paths to avoid counting the sky twice. Leave hair and skin alone initially. Compare several seeds at equal wall time against a long render. Require lower error in shadowed folds and unchanged mean brightness within sampling uncertainty. The extra ray may cost more than it saves under broad lights.

### Checks to use before porting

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
