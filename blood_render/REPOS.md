# 100 repos for Blood, ranked

Surveyed 2026-12-31 for people, animals, props, buildings and the renderer. Repos already ported, used or turned down in [PORTS.md](PORTS.md) are left out. Every repo was looked up on GitHub that day for its licence, last push and archive state. Code was not read or run, so gain and ease are estimates.

**Score** out of 100: gain for Blood today (1 to 5, times 12), ease (1 to 5, times 6), licence (10 open, 5 copyleft or mixed, 0 non-commercial or none stated). Ties go to the greater gain, then to GitHub stars.

**Way**: *Port* means rewrite the useful part in Blood. *Use* means run it as it is, beside Blood. *Study* means read it for the method.

| # | Repo | Area | Score | Gain | Ease | Way | What it gives us | Licence | Last push |
|---|---|---|---|---|---|---|---|---|---|
| 1 | [fogleman/sdf](https://github.com/fogleman/sdf) | Animals | 100 | 5 | 5 | Port | Smooth-blended shapes as one surface. Extends the fused fox body to all six animals through our Surface Nets | MIT | 2026-09 |
| 2 | [rdeioris/glTFRuntime](https://github.com/rdeioris/glTFRuntime) | Unreal | 100 | 5 | 5 | Use | Load our glTFs in Unreal and see clips play. Closes the oldest unchecked item | MIT | 2026-12 |
| 3 | [pmp-library/pmp-library](https://github.com/pmp-library/pmp-library) | Meshes | 94 | 5 | 4 | Port | Even remeshing, hole filling and smoothing in short readable files | MIT | 2026-12 |
| 4 | [gkjohnson/three-bvh-csg](https://github.com/gkjohnson/three-bvh-csg) | Props | 94 | 5 | 4 | Port | Booleans on concave solids. Ours needs convex inputs | MIT | 2026-11 |
| 5 | [adobe/openpbr-bsdf](https://github.com/adobe/openpbr-bsdf) | Materials | 94 | 5 | 4 | Port | The reference surface model behind the Matter Library files we now import | Apache-2.0 | 2026-12 |
| 6 | [savant117/avbd-demo3d](https://github.com/savant117/avbd-demo3d) | Physics | 94 | 5 | 4 | Port | Small stable solver for stacks, joints and contact, enough to settle props in a scene | MIT | 2026-03 |
| 7 | [StrandedKitty/straight-skeleton](https://github.com/StrandedKitty/straight-skeleton) | Buildings | 94 | 5 | 4 | Port | Roofs over any floor plan. Ours covers convex, L and courtyard plans only | MIT | 2026-03 |
| 8 | [huxingyi/dust3d](https://github.com/huxingyi/dust3d) | Animals | 88 | 5 | 3 | Port | Bodies grown from a skeleton of balls, with skin, bones and weights from one description | MIT | 2026-12 |
| 9 | [facebookresearch/momentum](https://github.com/facebookresearch/momentum) | Animation | 88 | 5 | 3 | Port | Whole-body IK with limits. Replaces separate leg fixes with one solve | MIT | 2026-12 |
| 10 | [mxgmn/WaveFunctionCollapse](https://github.com/mxgmn/WaveFunctionCollapse) | Buildings | 88 | 4 | 5 | Port | Fill facades and rooms with matching pieces from an example | MIT | 2026-10 |
| 11 | [pafuhana1213/KawaiiPhysics](https://github.com/pafuhana1213/KawaiiPhysics) | Unreal | 88 | 4 | 5 | Use | Live spring bones in Unreal for tails, ears and hair instead of baked ones | MIT | 2026-12 |
| 12 | [donmccurdy/glTF-Transform](https://github.com/donmccurdy/glTF-Transform) | Export | 88 | 4 | 5 | Use | Inspect, resize and compress exports, a second opinion beside our validator | MIT | 2026-12 |
| 13 | [SebLague/Hydraulic-Erosion](https://github.com/SebLague/Hydraulic-Erosion) | Outdoors | 88 | 4 | 5 | Port | Droplet erosion for the terrain tiles, a small single algorithm | MIT | 2024-01 |
| 14 | [christopherbatty/SDFGen](https://github.com/christopherbatty/SDFGen) | Meshes | 88 | 4 | 5 | Port | Turn any mesh into a distance field: collisions, fusing and offsets | MIT | 2015-09 |
| 15 | [orangeduck/BVHView](https://github.com/orangeduck/BVHView) | Animation | 88 | 4 | 5 | Use | View a BVH before importing it, to tell a bad capture from a bad import | MIT | 2025-11 |
| 16 | [GarrettGunnell/Shell-Texturing](https://github.com/GarrettGunnell/Shell-Texturing) | Animals | 88 | 4 | 5 | Port | Short fur as thin layers, for distant animals | MIT | 2024-06 |
| 17 | [Andrew-Helmer/stochastic-generation](https://github.com/Andrew-Helmer/stochastic-generation) | Rendering | 88 | 4 | 5 | Port | Well-spread sample points for both path tracers, which use none today | MIT | 2026-11 |
| 18 | [AnkaChan/Gaia](https://github.com/AnkaChan/Gaia) | Cloth | 82 | 5 | 2 | Port | Vertex block descent cloth with self-contact, which our hanging cloth lacks | Apache-2.0 | 2025-10 |
| 19 | [google-ai-edge/mediapipe](https://github.com/google-ai-edge/mediapipe) | Faces | 82 | 4 | 4 | Use | Film a face, get the 52 shape weights our faces already use | Apache-2.0 | 2026-12 |
| 20 | [RodZill4/material-maker](https://github.com/RodZill4/material-maker) | Materials | 82 | 4 | 4 | Use | Make tiling PBR maps from nodes, then bring them in with the new importer | MIT | 2026-12 |
| 21 | [mitsuba-renderer/mitsuba3](https://github.com/mitsuba-renderer/mitsuba3) | Rendering | 82 | 4 | 4 | Use | Trusted reference renders to measure our skin, cloth and glass against | BSD | 2026-12 |
| 22 | [EmbarkStudios/texture-synthesis](https://github.com/EmbarkStudios/texture-synthesis) | Materials | 82 | 4 | 4 | Port | Grow a larger texture from a sample, so 0.1 m sets cover furniture. Archived | Apache-2.0 | 2023-01 |
| 23 | [hecomi/uLipSync](https://github.com/hecomi/uLipSync) | Faces | 82 | 4 | 4 | Port | Mouth shapes straight from a WAV, no separate Rhubarb run | MIT | 2026-01 |
| 24 | [ranjian0/building_tools](https://github.com/ranjian0/building_tools) | Buildings | 82 | 4 | 4 | Port | Parametric balconies, multi-pane windows, doors and stairs | MIT | 2026-09 |
| 25 | [cvg/GeoCalib](https://github.com/cvg/GeoCalib) | Pictures | 82 | 4 | 4 | Use | Camera tilt and lens from one picture, for uncalibrated reference grids | Apache-2.0 | 2026-10 |
| 26 | [allenai/procthor](https://github.com/allenai/procthor) | Buildings | 82 | 4 | 4 | Port | Room layouts and furniture placement, above our single walls | Apache-2.0 | 2023-04 |
| 27 | [freesewing/freesewing](https://github.com/freesewing/freesewing) | Cloth | 82 | 4 | 4 | Port | Made-to-measure clothing patterns in code. Ours can read patterns, not draw them. Archived | MIT | 2025-04 |
| 28 | [GarrettGunnell/Grass](https://github.com/GarrettGunnell/Grass) | Outdoors | 82 | 4 | 4 | Port | Wind-bent grass blades for the bare garden ground | MIT | 2023-01 |
| 29 | [meshonline/Surface-Heat-Diffuse-Skinning](https://github.com/meshonline/Surface-Heat-Diffuse-Skinning) | Animals | 82 | 4 | 4 | Port | Smooth weights for any fused body, free of Unreal's licence | MIT | 2024-08 |
| 30 | [SkyeShark/SeedThree](https://github.com/SkyeShark/SeedThree) | Outdoors | 82 | 4 | 4 | Port | More tree and plant species than our single tree recipe | MIT | 2027-01 |
| 31 | [orangeduck/GenoView](https://github.com/orangeduck/GenoView) | Animation | 82 | 4 | 4 | Port | Skinned playback reference to check our captures frame by frame | MIT | 2026-07 |
| 32 | [UPC-ViRVIG/pymotion](https://github.com/UPC-ViRVIG/pymotion) | Animation | 82 | 4 | 4 | Port | Dual quaternion and root-space maths, and tested BVH conventions | MIT | 2026-06 |
| 33 | [una-dinosauria/cmu-mocap](https://github.com/una-dinosauria/cmu-mocap) | Animation | 78 | 4 | 5 | Use | Thousands of BVH clips. Two already tested. The repo states no licence | none stated | 2024-02 |
| 34 | [erincatto/box3d](https://github.com/erincatto/box3d) | Physics | 76 | 4 | 3 | Port | Readable contact and joint code for falling and resting props | MIT | 2026-12 |
| 35 | [wjakob/instant-meshes](https://github.com/wjakob/instant-meshes) | Meshes | 76 | 4 | 3 | Port | Even, edge-following meshes from fused bodies | BSD | 2022-01 |
| 36 | [PixarAnimationStudios/OpenSubdiv](https://github.com/PixarAnimationStudios/OpenSubdiv) | Meshes | 76 | 4 | 3 | Port | Smooth subdivision for close-ups of people and upholstery | TOST 1.0 (Apache style) | 2026-10 |
| 37 | [AcademySoftwareFoundation/MaterialX](https://github.com/AcademySoftwareFoundation/MaterialX) | Materials | 76 | 4 | 3 | Port | Node definitions for the grime, scratch and tint layers our importer skips | Apache-2.0 | 2026-12 |
| 38 | [nmwsharp/geometry-central](https://github.com/nmwsharp/geometry-central) | Meshes | 76 | 4 | 3 | Port | Distances along a surface and smooth direction fields, for coat and hair flow | MIT | 2026-11 |
| 39 | [ebruneton/precomputed_atmospheric_scattering](https://github.com/ebruneton/precomputed_atmospheric_scattering) | Outdoors | 76 | 4 | 3 | Port | Low sun, haze and distance, which our daylight model handles badly | BSD-3-Clause | 2025-10 |
| 40 | [sebh/UnrealEngineSkyAtmosphere](https://github.com/sebh/UnrealEngineSkyAtmosphere) | Outdoors | 76 | 4 | 3 | Port | The sky Unreal uses, so previews match the engine | MIT | 2022-09 |
| 41 | [danielgatis/rembg](https://github.com/danielgatis/rembg) | Pictures | 76 | 3 | 5 | Use | Clean outlines from reference pictures for the millimetre grid | MIT | 2026-12 |
| 42 | [keenanwoodall/Deform](https://github.com/keenanwoodall/Deform) | Props | 76 | 3 | 5 | Port | Bend, twist and taper, for varied furniture and worn props | MIT | 2024-10 |
| 43 | [JCash/voronoi](https://github.com/JCash/voronoi) | Props | 76 | 3 | 5 | Port | Cells for paving, tiles, stone walls and broken glass | MIT | 2026-07 |
| 44 | [tuxalin/procedural-tileable-shaders](https://github.com/tuxalin/procedural-tileable-shaders) | Materials | 76 | 3 | 5 | Port | Tiling noise, cells and cracks without picture files | MIT | 2022-06 |
| 45 | [KhronosGroup/ToneMapping](https://github.com/KhronosGroup/ToneMapping) | Rendering | 76 | 3 | 5 | Port | PBR Neutral, so material colours survive the tone curve | Apache-2.0 | 2026-10 |
| 46 | [hjwdzh/QuadriFlow](https://github.com/hjwdzh/QuadriFlow) | Meshes | 70 | 4 | 2 | Port | Quad meshes with fewer bad points than Instant Meshes | BSD | 2019-12 |
| 47 | [ipc-sim/ipc-toolkit](https://github.com/ipc-sim/ipc-toolkit) | Cloth | 70 | 4 | 2 | Port | Contact that never passes through, for layered clothes | MIT | 2026-12 |
| 48 | [google/filament](https://github.com/google/filament) | Rendering | 70 | 3 | 4 | Study | Best written notes on real-time cloth, clear coat and exposure | Apache-2.0 | 2026-12 |
| 49 | [colmap/colmap](https://github.com/colmap/colmap) | Pictures | 70 | 3 | 4 | Use | Cameras and shape from several photos of a prop | BSD | 2026-12 |
| 50 | [assimp/assimp](https://github.com/assimp/assimp) | Export | 70 | 3 | 4 | Use | Bring FBX and forty other formats in as glTF | BSD | 2026-12 |
| 51 | [DepthAnything/Depth-Anything-V2](https://github.com/DepthAnything/Depth-Anything-V2) | Pictures | 70 | 3 | 4 | Use | Rough depth from one picture to spot wrong proportions | Apache-2.0 | 2026-03 |
| 52 | [yeemachine/kalidokit](https://github.com/yeemachine/kalidokit) | Faces | 70 | 3 | 4 | Port | Turns those face and body points into bone turns | MIT | 2025-08 |
| 53 | [marian42/wavefunctioncollapse](https://github.com/marian42/wavefunctioncollapse) | Buildings | 70 | 3 | 4 | Study | A full city of building blocks that shows how to author the pieces | MIT | 2021-03 |
| 54 | [mikedh/trimesh](https://github.com/mikedh/trimesh) | Meshes | 70 | 3 | 4 | Use | Independent check for holes, volume and flipped faces in exports | MIT | 2026-12 |
| 55 | [gkjohnson/three-mesh-bvh](https://github.com/gkjohnson/three-mesh-bvh) | Rendering | 70 | 3 | 4 | Port | Shape casts and nearest-point queries beyond our ray tree | MIT | 2026-12 |
| 56 | [pixiv/three-vrm](https://github.com/pixiv/three-vrm) | Faces | 70 | 3 | 4 | Port | Look-at and expression rules for eyes and lids | MIT | 2026-12 |
| 57 | [met4citizen/TalkingHead](https://github.com/met4citizen/TalkingHead) | Faces | 70 | 3 | 4 | Port | Blinks, glances and gestures around speech | MIT | 2026-12 |
| 58 | [artem-ogre/CDT](https://github.com/artem-ogre/CDT) | Meshes | 70 | 3 | 4 | Port | Robust fills with several holes, where ear clipping is fragile | MPL-2.0 | 2026-12 |
| 59 | [madmann91/bvh](https://github.com/madmann91/bvh) | Rendering | 70 | 3 | 4 | Port | Faster tree building for both tracers | MIT | 2026-10 |
| 60 | [dgreenheck/OpenFracture](https://github.com/dgreenheck/OpenFracture) | Props | 70 | 3 | 4 | Port | Cut and break props with filled insides | MIT | 2024-07 |
| 61 | [dandrino/terrain-erosion-3-ways](https://github.com/dandrino/terrain-erosion-3-ways) | Outdoors | 70 | 3 | 4 | Port | River networks and ridges, compared in three short scripts | MIT | 2022-11 |
| 62 | [AcademySoftwareFoundation/OpenPBR](https://github.com/AcademySoftwareFoundation/OpenPBR) | Materials | 70 | 3 | 4 | Study | The written rules to check the material code against | Apache-2.0 | 2026-11 |
| 63 | [weigert/SimpleHydrology](https://github.com/weigert/SimpleHydrology) | Outdoors | 70 | 3 | 4 | Port | Streams and pools that carve their own bed | MIT (README) | 2023-03 |
| 64 | [iryoku/separable-sss](https://github.com/iryoku/separable-sss) | Rendering | 70 | 3 | 4 | Port | Cheap soft skin for previews | BSD | 2018-01 |
| 65 | [deadsy/sdfx](https://github.com/deadsy/sdfx) | Props | 70 | 3 | 4 | Port | Screws, gears and rounded parts as distance shapes | MIT | 2026-12 |
| 66 | [GarrettGunnell/Water](https://github.com/GarrettGunnell/Water) | Outdoors | 70 | 3 | 4 | Port | Summed waves for ponds, simpler than a spectrum | MIT | 2023-12 |
| 67 | [TheComet/ik](https://github.com/TheComet/ik) | Animation | 70 | 3 | 4 | Port | FABRIK chains for spines, necks and tails | MIT | 2020-12 |
| 68 | [selfshadow/ltc_code](https://github.com/selfshadow/ltc_code) | Rendering | 70 | 3 | 4 | Port | Noise-free lamp panels for the quick studio renderer | BSD | 2019-04 |
| 69 | [dgreenheck/three-pinata](https://github.com/dgreenheck/three-pinata) | Props | 70 | 3 | 4 | Port | Newer fracture code by the author of our tree source | MIT | 2026-12 |
| 70 | [bartwronski/BlueNoiseGenerator](https://github.com/bartwronski/BlueNoiseGenerator) | Rendering | 70 | 3 | 4 | Port | Noise pattern that hides grain in quick previews | MIT | 2016-12 |
| 71 | [KhronosGroup/KTX-Software](https://github.com/KhronosGroup/KTX-Software) | Export | 65 | 3 | 4 | Use | Smaller textures in shipped glTFs | mixed, see repo | 2026-12 |
| 72 | [mxgmn/MarkovJunior](https://github.com/mxgmn/MarkovJunior) | Buildings | 64 | 3 | 3 | Port | Rewrite rules for plans, ruins and towns | MIT | 2026-03 |
| 73 | [build123d/build123d](https://github.com/build123d/build123d) | Props | 64 | 3 | 3 | Study | How to name edges and add fillets, useful for hardware and trim | Apache-2.0 | 2026-12 |
| 74 | [huxingyi/autoremesher](https://github.com/huxingyi/autoremesher) | Meshes | 64 | 3 | 3 | Port | Automatic quads, same author and style as Dust3D | MIT | 2026-12 |
| 75 | [YanjieZe/GMR](https://github.com/YanjieZe/GMR) | Animation | 64 | 3 | 3 | Study | Retargeting to very different bodies, useful for person to animal | MIT | 2026-10 |
| 76 | [tunabrain/tungsten](https://github.com/tunabrain/tungsten) | Rendering | 64 | 3 | 3 | Port | Cleanly written hair, cloth and skin scattering on the CPU | zlib style | 2022-03 |
| 77 | [nfrechette/acl](https://github.com/nfrechette/acl) | Animation | 64 | 3 | 3 | Port | Much smaller clips with a measured error limit | MIT | 2026-12 |
| 78 | [StrandedKitty/streets-gl](https://github.com/StrandedKitty/streets-gl) | Buildings | 64 | 3 | 3 | Port | Real streets and roof shapes from map data | MIT | 2025-08 |
| 79 | [hhoppe/Mesh-processing-library](https://github.com/hhoppe/Mesh-processing-library) | Meshes | 64 | 3 | 3 | Port | Progressive meshes for finer detail levels | MIT | 2026-12 |
| 80 | [GPUOpen-Effects/TressFX](https://github.com/GPUOpen-Effects/TressFX) | Animals | 64 | 3 | 3 | Port | Fur and hair motion that follows a skinned body | MIT | 2023-01 |
| 81 | [gasgiant/FFT-Ocean](https://github.com/gasgiant/FFT-Ocean) | Outdoors | 64 | 3 | 3 | Port | Ocean waves from a spectrum | MIT | 2022-07 |
| 82 | [BorisTheBrave/DeBroglie](https://github.com/BorisTheBrave/DeBroglie) | Buildings | 64 | 3 | 3 | Port | Same idea with rules and backtracking when it gets stuck | MIT | 2025-12 |
| 83 | [hypar-io/Elements](https://github.com/hypar-io/Elements) | Buildings | 64 | 3 | 3 | Port | Walls, beams and floors as typed parts | MIT | 2026-12 |
| 84 | [stegu/webgl-noise](https://github.com/stegu/webgl-noise) | Materials | 64 | 2 | 5 | Port | Compact smooth noise with known slopes for bump maps | MIT | 2025-04 |
| 85 | [delfrrr/delaunator-cpp](https://github.com/delfrrr/delaunator-cpp) | Meshes | 64 | 2 | 5 | Port | Fast point triangulation in one short file | MIT | 2024-01 |
| 86 | [ubisoft/ubisoft-laforge-animation-dataset](https://github.com/ubisoft/ubisoft-laforge-animation-dataset) | Animation | 60 | 3 | 4 | Use | Long varied captures to stress the importer. Non-commercial | CC BY-NC-ND | 2022-09 |
| 87 | [IfcOpenShell/IfcOpenShell](https://github.com/IfcOpenShell/IfcOpenShell) | Buildings | 59 | 3 | 3 | Use | Read real architects' models | LGPL-3.0 | 2026-12 |
| 88 | [mkazhdan/PoissonRecon](https://github.com/mkazhdan/PoissonRecon) | Meshes | 58 | 3 | 2 | Port | Close scans and loose parts into one surface | MIT | 2026-11 |
| 89 | [BachiLi/redner](https://github.com/BachiLi/redner) | Pictures | 58 | 3 | 2 | Study | Fit shape and light to a picture by gradients | MIT | 2022-08 |
| 90 | [omegaiota/DiffCloth](https://github.com/omegaiota/DiffCloth) | Cloth | 58 | 3 | 2 | Study | Adjust a garment until it hangs as wanted | MIT | 2024-05 |
| 91 | [OpenPathGuidingLibrary/openpgl](https://github.com/OpenPathGuidingLibrary/openpgl) | Rendering | 58 | 3 | 2 | Port | Steers paths to light in closed rooms | Apache-2.0 | 2026-12 |
| 92 | [benjiebob/SMALify](https://github.com/benjiebob/SMALify) | Animals | 58 | 3 | 2 | Use | Real dog proportions from photos to tune the presets | MIT | 2024-11 |
| 93 | [richzhang/PerceptualSimilarity](https://github.com/richzhang/PerceptualSimilarity) | Pictures | 58 | 2 | 4 | Use | A second likeness score beside FLIP | BSD-2-Clause | 2024-07 |
| 94 | [ruyo/VRM4U](https://github.com/ruyo/VRM4U) | Unreal | 58 | 2 | 4 | Use | Check humanoid mapping in Unreal | MIT | 2026-12 |
| 95 | [Auburn/FastNoise2](https://github.com/Auburn/FastNoise2) | Outdoors | 58 | 2 | 4 | Port | Noise graphs beyond the cells we have | MIT | 2026-12 |
| 96 | [mmmovania/opencloth](https://github.com/mmmovania/opencloth) | Cloth | 58 | 2 | 4 | Study | Small side-by-side cloth solvers | BSD-2-Clause | 2026-12 |
| 97 | [lo-th/fullik](https://github.com/lo-th/fullik) | Animation | 58 | 2 | 4 | Port | Joint-limited chains in short code | MIT | 2026-12 |
| 98 | [cemyuksel/cyCodeBase](https://github.com/cemyuksel/cyCodeBase) | Hair | 58 | 2 | 4 | Port | Common hair file format and even point spreading for fur roots | MIT | 2026-07 |
| 99 | [mitsuba-renderer/rgb2spec](https://github.com/mitsuba-renderer/rgb2spec) | Rendering | 58 | 2 | 4 | Port | Spectral colour from RGB for dispersion and skin | BSD-3-Clause | 2026-09 |
| 100 | [PixarAnimationStudios/OpenUSD](https://github.com/PixarAnimationStudios/OpenUSD) | Export | 53 | 3 | 2 | Use | Scene exchange with film tools and Unreal | see repo | 2026-12 |

## Best in each area

| Area | Repos in the list | Start with |
|---|---|---|
| Animals | 6 | sdf (#1), dust3d (#8), Shell-Texturing (#16) |
| Unreal | 3 | glTFRuntime (#2), KawaiiPhysics (#11), VRM4U (#94) |
| Meshes | 12 | pmp-library (#3), SDFGen (#14), instant-meshes (#35) |
| Props | 7 | three-bvh-csg (#4), Deform (#42), voronoi (#43) |
| Materials | 7 | openpbr-bsdf (#5), material-maker (#20), texture-synthesis (#22) |
| Physics | 2 | avbd-demo3d (#6), box3d (#34) |
| Buildings | 10 | straight-skeleton (#7), WaveFunctionCollapse (#10), building_tools (#24) |
| Animation | 10 | momentum (#9), BVHView (#15), GenoView (#31) |
| Export | 4 | glTF-Transform (#12), assimp (#50), KTX-Software (#71) |
| Outdoors | 10 | Hydraulic-Erosion (#13), Grass (#28), SeedThree (#30) |
| Rendering | 12 | stochastic-generation (#17), mitsuba3 (#21), ToneMapping (#45) |
| Cloth | 5 | Gaia (#18), freesewing (#27), ipc-toolkit (#47) |
| Faces | 5 | mediapipe (#19), uLipSync (#23), kalidokit (#52) |
| Pictures | 6 | GeoCalib (#25), rembg (#41), colmap (#49) |
| Hair | 1 | cyCodeBase (#98) |
