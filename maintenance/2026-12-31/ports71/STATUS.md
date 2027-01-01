# 71 ports

Branch t3/port-71-repos, stacked on t3/find-renderer-repos-additions (PR #21). Ten packages, described in PACKAGES.md, each in its own checkout. Claude Opus 5.6 on the Wilsonart account, as Matt asked. Five Codex agents were stopped before they wrote anything. This thread merges, checks and opens the PR.

| Wave | Package | Repos | State |
|---|---|---|---|
| 1 | meshes | pmp-library, SDFGen, PoissonRecon, OpenSubdiv, hhoppe, delaunator, CDT | merged (bade489): 107/107 renderer tests in its checkout, 3 done, 4 partial |
| 1 | props | three-bvh-csg, Deform, voronoi, OpenFracture, three-pinata, sdfx | running |
| 1 | outdoors | Hydraulic-Erosion, terrain-erosion-3-ways, SimpleHydrology, Grass, SeedThree, both skies, Water, FFT-Ocean, FastNoise2 | merged (9e1ac90): 65/65 Place tests in its checkout, 4 done, 6 partial |
| 1 | animation | momentum, pymotion, TheComet/ik, fullik, acl, GenoView, uLipSync, kalidokit, three-vrm, TalkingHead | merged (e7b06a9): 103/103 renderer tests in its checkout, 4 done, 6 partial |
| 1 | rendering | openpbr-bsdf, stochastic-generation, ToneMapping, three-mesh-bvh, bvh, separable-sss, ltc_code, BlueNoise, tungsten, openpgl | running |
| 2 | flow (after meshes) | instant-meshes, QuadriFlow, autoremesher, geometry-central | running |
| 2 | animals (after meshes) | sdf, dust3d, Surface-Heat-Diffuse-Skinning, Shell-Texturing, TressFX, cyCodeBase | running |
| 2 | materials (after rendering) | MaterialX, texture-synthesis, procedural-tileable-shaders, webgl-noise, rgb2spec | waiting |
| 2 | buildings (after props) | straight-skeleton, WaveFunctionCollapse, DeBroglie, MarkovJunior, procthor, building_tools, streets-gl, Elements | waiting |
| 2 | cloth (any time) | Gaia, ipc-toolkit, freesewing, avbd-demo3d, box3d | running |

## To do at integration

- Speech opens the mouth too far: `mouth_weight` in `speech.blood` gives cue D 0.85 of `jawOpen`, close to a full yawn, and the chin bulges. Lower the jaw weights, adjust the tests in `act.blood`/`speech.blood`, render a speaking head again.
- Join the coat direction from `flow` to the animals.
- README Modules rows: outdoors (see outdoors.md), eight from meshes.md, nine from animation.md, and later packages.
