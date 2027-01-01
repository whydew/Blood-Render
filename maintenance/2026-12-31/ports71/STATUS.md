# 71 ports

Branch t3/port-71-repos, stacked on t3/find-renderer-repos-additions (PR #21). Ten packages, described in PACKAGES.md, each in its own checkout. Claude Opus 5.6 on the Wilsonart account, as Matt asked. Five Codex agents were stopped before they wrote anything. This thread merges, checks and opens the PR.

| Wave | Package | Repos | State |
|---|---|---|---|
| 1 | meshes | pmp-library, SDFGen, PoissonRecon, OpenSubdiv, hhoppe, delaunator, CDT | merged (bade489): 107/107 renderer tests in its checkout, 3 done, 4 partial |
| 1 | props | three-bvh-csg, Deform, voronoi, OpenFracture, three-pinata, sdfx | merged (144e8b3): 69/69 Place tests in its checkout, 2 done, 4 partial |
| 1 | outdoors | Hydraulic-Erosion, terrain-erosion-3-ways, SimpleHydrology, Grass, SeedThree, both skies, Water, FFT-Ocean, FastNoise2 | merged (9e1ac90): 65/65 Place tests in its checkout, 4 done, 6 partial |
| 1 | animation | momentum, pymotion, TheComet/ik, fullik, acl, GenoView, uLipSync, kalidokit, three-vrm, TalkingHead | merged (e7b06a9): 103/103 renderer tests in its checkout, 4 done, 6 partial |
| 1 | rendering | openpbr-bsdf, stochastic-generation, ToneMapping, three-mesh-bvh, bvh, separable-sss, ltc_code, BlueNoise, tungsten, openpgl | merged (5bd84ea): 59/59 Place and 84/84 renderer tests in its checkout, 1 done, 7 partial, 2 dropped with timings |
| 2 | flow (after meshes) | instant-meshes, QuadriFlow, autoremesher, geometry-central | merged (b8f49c8), 1 done and 3 partial, 141/141 renderer tests |
| 2 | animals (after meshes) | sdf, dust3d, Surface-Heat-Diffuse-Skinning, Shell-Texturing, TressFX, cyCodeBase | Codex takeover |
| 2 | materials (after rendering) | MaterialX, texture-synthesis, procedural-tileable-shaders, webgl-noise, rgb2spec | merged (834d954), 5 partial, 104/104 combined Place tests |
| 2 | buildings (after props) | straight-skeleton, WaveFunctionCollapse, DeBroglie, MarkovJunior, procthor, building_tools, streets-gl, Elements | Codex takeover |
| 2 | cloth (any time) | Gaia, ipc-toolkit, freesewing, avbd-demo3d, box3d | Codex takeover |

## Integration

Codex took over flow and assigned the four other saved checkouts to Sol 6.2 medium. Windows Blood toolchain required.

Draft [PR #29](https://github.com/whydew/Blood-Render/pull/29) stacks on #21. Seven package guides are indexed in `blood_render/PORTS.md`.

- Wilsonart Opus exhausted its quota. All five retries stopped before provider start, with edits preserved in the separate checkouts. The old PC lacks Blood, so the Windows toolchain runs the checks.
- Reduced speech jaw and closure weights. All 134 renderer tests pass uncached. Fitted Maya before and after in `assets/pr/t3/port-71-repos/speech.jpg` (D to A, 0.2, 0.7 and 0.9 s).
- Join the coat direction from `flow` to the animals.
- README modules listed through flow and materials.
- Compared garden at 420 px, 16 looks, clean=0 in `assets/pr/t3/port-71-repos/sun.jpg` (old left). Both noisy in shadow, no obvious new clusters of bright dots. The linear error outliers in rendering.md remain unresolved.
