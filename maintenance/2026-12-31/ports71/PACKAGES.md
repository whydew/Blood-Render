# Packages

Read BRIEF.md first. Files named under **Owns** are yours to change, plus new files beside them.

## meshes
**Repos** pmp-library/pmp-library, christopherbatty/SDFGen, mkazhdan/PoissonRecon, PixarAnimationStudios/OpenSubdiv, hhoppe/Mesh-processing-library, delfrrr/delaunator-cpp, artem-ogre/CDT
**Owns** new files in blood_render/ and one new command `mesh` that reads and writes OBJ.
**Wanted** Isotropic remeshing, hole filling and smoothing (pmp). A signed distance field on a grid (SDFGen), with one clear function the animals package can call for any mesh. A surface from oriented points (Poisson, a dense or banded grid at modest resolution is fine, say so). Subdivision with creases and boundaries (OpenSubdiv). Progressive detail levels (hhoppe, only what simplify.blood lacks). Delaunay and constrained Delaunay with several holes. Package `flow` builds on your adjacency code, so keep it clean and documented.
**Prove** Edge lengths and closedness after remeshing, distance to the input surface, field sign on a concave closed mesh, limit points of a subdivided cube against known Catmull-Clark values, Euler counts after filling, constrained edges present and holes empty.

## props
**Repos** gkjohnson/three-bvh-csg, keenanwoodall/Deform, JCash/voronoi, dgreenheck/OpenFracture, dgreenheck/three-pinata, deadsy/sdfx
**Owns** skills/place/engine/solids.blood.
**Wanted** `boolean` works on closed concave solids with several components and keeps uv, tint and stuff from the faces they came from. Today it takes convex inputs only and clears UVs. Existing convex results stay valid. Bend, twist, taper and bulge (Deform). Voronoi cells clipped to an outline, with relaxation, used for a paving or stone-wall kit. Fracture into closed chunks with capped insides in their own stuff (one implementation from OpenFracture and three-pinata). Rounded distance-shape parts such as screws, nuts and gears (sdfx). `collision` works on the results.
**Prove** Union, difference and intersection volumes add up on concave and multi-part inputs, results are closed, coplanar and touching faces behave or are refused clearly, chunk volumes sum to the original, a thread has the right pitch and diameter. Render a cut wall or cabinet, a broken object and a screw.

## outdoors
**Repos** SebLague/Hydraulic-Erosion, dandrino/terrain-erosion-3-ways, weigert/SimpleHydrology, GarrettGunnell/Grass, SkyeShark/SeedThree, ebruneton/precomputed_atmospheric_scattering, sebh/UnrealEngineSkyAtmosphere, GarrettGunnell/Water, gasgiant/FFT-Ocean, Auburn/FastNoise2
**Owns** terrain.blood, grove.blood and daylight.blood in skills/place/engine. Touch light.blood only to connect a sky or sun lookup, the rendering package owns it.
**Wanted** Droplet erosion, river networks, streams or pools, and fractal noise nodes the cellular field lacks. Neighbouring tiles still meet with erosion off. With erosion on keep borders matching or state the limit in the command. Grass patches with wind bend, and several species or growth habits beyond our one tree, near and far. One physical atmosphere merging both sky repos (Rayleigh, Mie, ozone, multiple scattering, sunset, distance haze), chosen per view, Preetham still the default. Water from summed waves for ponds and an FFT spectrum for open water, with a fitting stuff.
**Prove** Erosion conserves material within a stated error, rivers never run uphill, the FFT matches a direct sum on a small grid, transmittance and sun colour match reference values, same seed same result. Render a landscape with river, grass, several plants and a low sun.

## animation
**Repos** facebookresearch/momentum, UPC-ViRVIG/pymotion, TheComet/ik, lo-th/fullik, nfrechette/acl, orangeduck/GenoView, hecomi/uLipSync, yeemachine/kalidokit, pixiv/three-vrm, met4citizen/TalkingHead
**Owns** perform.blood, perform_bvh.blood, speech.blood, fox_motion.blood, fauna_motion.blood in blood_render. gltf.blood for clip keys only.
**Wanted** Whole-body IK with joint limits and several goals (momentum), adopted in perform.blood only if planted feet and knees are at least as good as now. Limited chains for spines, necks and tails (TheComet/ik and fullik, one implementation). Dual quaternions or root-space features only where something uses them, and pymotion's BVH conventions as test cases. Key reduction with an error limit in millimetres as ordinary glTF keys that `motion` and `validate` still read (acl). A contact sheet of a clip with planted feet and skeleton marked (GenoView). Mouth cues straight from a WAV (uLipSync's MFCC method, calibrated on synthetic vowels). Face and body landmark JSON to shape weights and bone turns (kalidokit). Look-at, lids, blinks, glances and idle gestures that blend with a body clip (three-vrm, TalkingHead).
**Prove** IK reaches goals within limits and handles impossible ones sanely, key reduction stays under its limit on skinned points, WAV formant tests, blink and gaze ranges. Make contact sheets of a walk on steps and a speaking head.

## rendering
**Repos** adobe/openpbr-bsdf, Andrew-Helmer/stochastic-generation, KhronosGroup/ToneMapping, gkjohnson/three-mesh-bvh, madmann91/bvh, iryoku/separable-sss, selfshadow/ltc_code, bartwronski/BlueNoiseGenerator, tunabrain/tungsten, OpenPathGuidingLibrary/openpgl
**Owns** light.blood and bvh.blood in skills/place/engine. trace.blood, bvh.blood, raster.blood, studio.blood and fiber.blood in blood_render.
**Wanted** The OpenPBR surface behind `Stuff` (energy-conserving coat, fuzz, metal tint, transmission), existing scenes looking the same unless a stuff asks. Well-spread samples in both path tracers. PBR Neutral as a tone option, today's curve the default. Nearest-point and shape queries where clash or nearest code gains. Better tree building only if timings show a gain. Separable skin blur and blue noise for quick previews. LTC lamp panels in the quick renderer. Scattering from tungsten where ours is weaker, checked lobe by lobe. Path guiding as a small spatial structure, kept only if it beats unguided at equal time in a closed room.
**Prove** White furnace and reciprocity, sequence stratification, LTC against a brute-force integral, tree hits identical to brute force. Error against a long reference at equal time, before and after. Drop anything that makes results worse and say so.

## flow (needs meshes)
**Repos** wjakob/instant-meshes, hjwdzh/QuadriFlow, huxingyi/autoremesher, nmwsharp/geometry-central
**Owns** new files in blood_render/, more verbs on `mesh`.
**Wanted** One quad remesher: smooth orientation and position fields (Instant Meshes), fewer singular points (QuadriFlow), isolated parts and target density (AutoRemesher). Geodesic distance by the heat method, parallel transport and smooth direction fields (geometry-central), used to lay animal coats and hair along the body.
**Prove** Quad share, singular points and distance to input on a sphere, a torus and the fused fox. Geodesics on a sphere against the true value. Coat direction without a hard jump away from singular points.

## animals (needs meshes)
**Repos** fogleman/sdf, huxingyi/dust3d, meshonline/Surface-Heat-Diffuse-Skinning, GarrettGunnell/Shell-Texturing, GPUOpen-Effects/TressFX, cemyuksel/cyCodeBase
**Owns** fauna.blood, organic.blood, strand.blood in blood_render.
**Wanted** All six animals as one smooth fused surface, not only the fox, from smooth-blended shapes (sdf) on a described skeleton of balls (Dust3D), behind `--surface` with today's output otherwise unchanged. Weights by heat diffusion. Short shell fur for distant animals. Coat strands that follow a moving skinned body (TressFX constraints). Even coat roots by sample elimination, and .hair reading and writing (cyCodeBase).
**Prove** Each body is one closed component with no holes, weights sum to one and bend every clip without tearing, feet stay grounded, roots keep their minimum spacing. Render all six before and after, standing and in motion. They should look more like animals, judge that honestly.

## materials (needs rendering)
**Repos** AcademySoftwareFoundation/MaterialX, EmbarkStudios/texture-synthesis, tuxalin/procedural-tileable-shaders, stegu/webgl-noise, mitsuba-renderer/rgb2spec
**Owns** pbr.blood and relief.blood in skills/place/engine.
**Wanted** Evaluate the MaterialX node graphs Matter Library uses, including grime, dust, scratches and tint, by baking to maps. Unknown nodes are named in the message, never skipped silently. Example-based texture growth that tiles. Tiling noise, cells, cracks and weave as colour, normal and roughness maps, with smooth noise and known slopes. Spectral colour from RGB, used for glass dispersion, or dropped if nothing visible comes of it.
**Prove** Real Matter Library files with their LFS textures (media.githubusercontent.com serves them) against values worked out by hand, seams, normal map against a numeric slope, RGB round trip. Render wood, leather and a worn metal on a cabinet and bench.

## buildings (needs props)
**Repos** StrandedKitty/straight-skeleton, mxgmn/WaveFunctionCollapse, BorisTheBrave/DeBroglie, mxgmn/MarkovJunior, allenai/procthor, ranjian0/building_tools, StrandedKitty/streets-gl, hypar-io/Elements
**Owns** architecture.blood, architecture_furniture.blood and kit.blood in skills/place/engine.
**Wanted** Roofs over any simple plan, with courtyards, by a true straight skeleton. Overlapping and tiled wave function collapse with backtracking and constraints (one solver), used for facades and floor plans. Rewrite rules (MarkovJunior) where they do what the solver cannot. Room layouts with doors and furniture placed clear of each other (ProcTHOR). Balconies, multi-pane windows, doors and stairs with rails (building_tools). Buildings from a small local OSM extract, with roof shapes (Streets GL). Typed walls, floors and beams only as far as the above needs them (Elements).
**Prove** Roof height equals distance to the nearest eave on concave plans, neighbour rules hold everywhere, solver recovers from a dead end, every room reachable, no clashes reported by `clash`. Render a furnished floor and a small street.

## cloth
**Repos** AnkaChan/Gaia, ipc-sim/ipc-toolkit, freesewing/freesewing, savant117/avbd-demo3d, erincatto/box3d
**Owns** cloth.blood, sewing.blood, tailor.blood, wardrobe.blood in blood_render, and new physics files in skills/place/engine.
**Wanted** Vertex block descent cloth with self-contact and friction (Gaia), steps limited so nothing passes through (ipc-toolkit). One or two made-to-measure patterns in code, such as a tee and a skirt, sewn and draped on a person through the existing pattern path (FreeSewing). For props, one rigid solver from AVBD and Box3D: settle, stack and drop pieces in a scene using their collision hulls, with friction and hinges, as a `settle` command that writes new positions.
**Prove** Folded cloth never crosses itself, a hanging strip matches its expected sag, garment edges match the measures, a stack of ten boxes stands still, a slope holds or slides at the right friction angle, energy does not grow. Render a worn garment and a settled pile.
