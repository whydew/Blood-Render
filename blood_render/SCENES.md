# Build a shared scene

Build Blood Render as in [README.md](README.md) and Place with `blood build place.tool.main -o ../place.exe` from `skills/place/engine`. The two packages share geometry through Z-up OBJ. Use the original glTF for skeletal animation. A Place piece is a static snapshot, including in the exported Unreal scene.

## Run the example

From `skills/place` in Git Bash with Blood and clang on PATH, use a fresh example output folder. The generator writes a wall with a framed opening and glazing, a floor, a cabinet with brass hardware, a padded bench, stairs and a roof. The camera looks into the open room, so the scene omits stairs and roof.

```bash
mkdir -p example/out
bash build.sh example/architecture_demo.blood example/out
./place.exe kit panel example/out/side.pm 3,0.12,3
br=../../blood_render/blood_render.exe
"$br" fauna fox example/out
"$br" motion example/out/fox.gltf Walk 0.25 example/out/walk.obj
./place.exe stage example/out/walk.obj example/out/fox.pm m ground
"$br" new example/out/human.json --name human
"$br" export example/out/human.json --out example/out --size 160
./place.exe stage example/out/human.obj example/out/human.pm m ground M_Skin=176,116,86 M_Hair=63,39,28 M_Eye=45,35,27 M_Shirt=52,107,115 M_Trousers=59,63,78 M_Shoes=80,51,40
./place.exe shot example/habitat.txt room example/out/habitat.png w=960 looks=96 clean=1
./place.exe clash example/habitat.txt example/out/clashes
./place.exe unreal example/habitat.txt example/out/unreal
```

The example uses eight instances, including two copies of one side wall. The mannequin has a disconnected hair group that Place flags as floating. The actor and fox stand on the same floor. `stage` accepts m, cm or mm and either preserves the origin with `keep` or moves the lowest referenced vertex to Z=0 with `ground`. Use keep for airborne poses. Material names of the form rgb_R_G_B carry sRGB into Place. Named overrides take values from 0 to 255. OBJ staging does not import textures.

## Animals

`fauna fox|deer|bird|fish|lizard|beetle DIR` writes a rigged glTF with an external binary buffer and a static OBJ to an existing directory. Each preset has a species-specific joint layout and Idle. Fox and deer include an in-place Walk driven by two-bone IK. By default the bodies are articulated primitives with rigid weights. Wings and the fish body bend smoothly over several joints.

- Land mammals also get WalkTravel, Trot, Gallop, TurnLeft, TurnRight and Accelerate. The lizard has Crawl, the beetle Tripod, the bird Flight and Glide and the fish Swim. These move the root, so loop them with their travel added.
- --grade from -0.05 to 0.05 tilts the ground for the travelling gaits. --motion-frame Gallop=8 also writes that frame as an OBJ.
- Set --scale, --spine, --muzzle, --tail and --legs from 0.5 to 2. Features apply where the animal has those parts.
- Set --coat from 0 to 20000 candidate torso roots. Fox and deer default to 1200, other species to zero. One in five candidates is a longer guard hair. Use --coat-style strands for tapered tubes or cards for clumped, opaque strips. On the default body both are attached to the spine. With `--surface`, roots follow the skinned body and fur direction follows the surface. Use `--coat-style shells` for layered glTF fur. See [animal examples](../maintenance/2026-12-31/ports71/animals.md) for hair files and posed snapshots.
- --coat-map RGB.png uses red for density, green for length (128 is normal), blue for comb rotation (128 is neutral, a full turn across the range). U starts at +X toward +Y, with +Z at the top.
- `motion file.gltf Clip seconds out.obj [--scale N]` samples one skin with TRS nodes, up to four influences, dense external binary data and LINEAR or STEP keys. For Khronos Fox use --scale 0.01. The input stays intact.

## Captured people

`export` (any person project) and `carry` (fitted people) take a BVH motion capture and add it to the glTF as the clip `Capture`.

```bash
"$br" export example/out/human.json --out example/out/act --bvh walk.bvh
"$br" export example/out/human.json --out example/out/act --bvh walk.bvh,sit.bvh --ground steps:0.15,0.45,4
"$br" motion example/out/act/human.gltf Capture 1.2 example/out/pose.obj
"$br" carry fit --who maya --out export --faces faces.bin --cues line.json --bvh walk.bvh
```

- Files separated by commas go on into one another. Each next one starts at the best matching moment in its first half, and pose and speed blend over.
- --ground is flat, ramp:GRADE (rise per metre) or steps:RISE,RUN[,COUNT] in metres, along +Y from where the person starts. The first step begins one run ahead. Planted feet hold still and swinging feet clear the edges.
- Any unit and a T-pose or A-pose at rest will do. Legs must be named as in Blood, Mixamo or CMU files. Clips are written at 30 frames a second. A floor that creeps up or down in the capture is levelled, which also flattens leaps longer than half a second.
- --cues takes the JSON of `rhubarb -f json line.wav` and adds the clip `Speech`. It needs --faces with a `jawOpen` shape. Play both clips together in the engine.
- A skirt follows the legs in `Capture`. Only `walk` has the hung cloth shapes.

## Building tools

Run these with Place. Kit sizes are width, depth and height in metres. Stairs climb along +X. Opening rectangles are x,z,width,height. Roof wing widths follow the overall dimensions.

```bash
./place.exe kit panel example/out/wall.pm 4,0.2,3 1,1,1,1
./place.exe collision example/out/wall.pm example/out/hulls 0
./place.exe kit courtyard example/out/court.pm 8,6,1 2
./place.exe kit elbow example/out/elbow.pm 4,4,1 2
./place.exe kit stairs example/out/steps.pm 1.2,0.9,0.72
./place.exe kit roof example/out/hip.pm 4,3.2,0.75
./place.exe kit facade example/out/front.pm 4,0.2,3
./place.exe kit cabinet example/out/unit.pm 0.84,0.42,0.84
./place.exe kit bench example/out/seat.pm 1.2,0.45,0.46
```

- Rectangular openings can overlap or reach the floor. Blood callers can also use `pierced_panel` with one simple interior polygon and `convex_roof` with a strictly convex counterclockwise footprint. L and courtyard roofs require uniform wing width.
- `boolean difference|union|intersection a.pm b.pm out.pm` expects closed outward convex operands in the same coordinates. It rebuilds normals and clears UVs and tint. Very thin features may be rejected.
- `collision` writes one numbered UCX GLB per box for closed axis-aligned solids with up to 4096 grid cells. Zero tolerance preserves openings. Positive tolerance in metres allows excess volume. Use a fresh folder to avoid stale hulls. Unreal collision association remains a separate import step.
- `solve` prints a Place view line for a centred pinhole camera. Supply image dimensions, two segments toward +X, two toward +Y, a reference from the origin toward +X and its length in metres. Segments are x1,y1,x2,y2 in pixels from top left. Both vanishing points must be finite. Check another corner with `pixels` before modelling.

```bash
./place.exe solve 1000,600 500,400,600,380 500,200,600,220 500,400,400,380 500,200,400,220 500,400,600,380 1
```

## Photographed and MaterialX materials

`place.exe pbr` swaps one material of a piece for a downloaded set and leaves the others alone. `info` lists the names.

```bash
./place.exe pbr example/out/cabinet.pm walnut example/out/oak.pm textures/oak_diff_1k.jpg tile=1,1
./place.exe pbr example/out/cabinet.pm walnut example/out/wood.pm textures/Wood001_1K-JPG
./place.exe pbr example/out/bench.pm velvet example/out/leather.pm Matter-Library/MatterLibrary/materials/synthetic/textile/Leather_Brown_Clean_Base_s001_v01.mtlx tile=0.08,0.08
```

- Give a folder with one set, or the colour file when it holds several. Matching OpenGL normal and roughness files are found by name.
- tile is the width and height of one repeat in metres. Matter Library sizes are small (0.01 to 0.1), so large furniture usually wants its own.
- Matter Library keeps its textures in Git LFS. Run `git lfs pull` first, otherwise they cannot be read.
- The piece stores the paths it was given. Keep the textures in place.

## Regression checks

From the renderer folder, run `blood_render.exe validate file.gltf` on a triangle export. It checks accessor bounds and values, indices, tangent frames, skinning and animation data, with one external buffer and at most one skin. It stops at the first error. GLB, textures, extension conformance and general sparse accessors are outside this check.

With a local [Khronos sample checkout](https://github.com/KhronosGroup/glTF-Sample-Assets), pass its Models directory to `validate --samples Models` for NormalTangentTest, NormalTangentMirrorTest and Fox. Run `motion --fox-test Models/Fox/glTF/Fox.gltf DIR` for six pose samples and OBJ reload checks. Source assets remain external.

`flip reference.png test.png heatmap.png` compares aligned equal-size LDR PNGs at 67.02 pixels per degree and prints mean and maximum error. Keep camera, lights, exposure and resolution fixed. The CPU implementation ignores alpha and does not score HDR.

## Daylight and the garden

After the shared example, run these commands from `skills/place`. The garden uses the same walls, bench, cabinet and floor.

```bash
br=../../blood_render/blood_render.exe
mkdir -p example/out/smooth
"$br" fauna fox example/out/smooth --surface 48
"$br" motion example/out/smooth/fox.gltf Walk 0.25 example/out/smooth/walk.obj
./place.exe stage example/out/smooth/walk.obj example/out/smooth.pm m ground
./place.exe tree example/out/oak.pm 4.6 47
./place.exe tree example/out/oak_far.pm 4.6 47 far
./place.exe terrain example/out/field.pm -12 -8 24 0.32 0.025 7
./place.exe terrain example/out/hill.pm -40 0 80 4 0.18 33
./place.exe terrain example/out/base.pm -400 -400 800 0 0 1
./place.exe shot example/garden.txt garden example/out/garden.png w=900 looks=96 clean=1 exr=example/out/garden.exr film=example/out/garden.film
./place.exe shot example/garden.txt orchard example/out/orchard.png w=900 looks=48 clean=1 only=field,hill,oak,base
./place.exe collision example/out/bench.pm example/out/bench_hulls hulls
```

- Add `sun=.27,1,.94 turbidity=3 sunlight=6 skylight=.54` to a view. The vector points toward the sun and needs positive Z. This replaces sky and background colours with a Preetham sky and sampled sun disk. Turbidity ranges from 2 to 10. Sunlight controls the red component of the direct beam and skylight controls zenith luminance. The warm tint is approximate. Cover the lower hemisphere with ground to avoid black gaps. Scene JSON includes the daylight settings for downstream tools.
- Tree arguments are nominal height in metres, unsigned 32-bit seed and optional near or far detail. Both levels use the same branch junctions. Leaf tips can exceed the nominal crown height.
- Terrain arguments are lower-left world X and Y, width, height amplitude, vertical error tolerance in metres and seed. Place neighbouring tiles with the same width, amplitude and seed at adjacent world coordinates. Each starts with 257 by 257 samples. A greater tolerance removes interior detail. Nonflat tiles retain all boundary samples.
- `collision in.pm folder hulls` fits one convex envelope per connected component. Leave gaps between disconnected parts. A single concave component loses its recesses. Flat components and unstable hulls are rejected. Prefer the original box mode for orthogonal walls with openings.
- `shot` and `mix` accept `exr=output.exr`. This writes uncompressed, single-part FLOAT RGB scanlines after optional cleanup and before tone mapping. Use `clean=0` on shot for unfiltered samples. Convert an existing film with `place.exe exr input.film output.exr`.

### Fit a fox to corrected poses

`--surface 24..128` builds a joined body for any of the six animals. Higher resolutions cost more. Skin weights spread from visible bones by heat diffusion. For the fox, the optional fixed-transform fit adjusts existing two-bone blends using one or more edited Walk frames.

```bash
"$br" fauna fox example/out/smooth --surface 48 --walk-frame 8
# Edit fox-walk-8.obj in metres, Z up. Save a separate corrected.obj.
"$br" fauna fox example/out/smooth --surface 48 --walk-fit 8=corrected.obj --walk-frame 12
```

Frame numbers are 0 through 31. Keep the same generator settings, vertex order and triangle order. Repeat --walk-fit for additional observations. Use --walk-frame output for corrections because the glTF pipeline can reorder vertices. The solver leaves rigid vertices alone and keeps prior weights where both transforms agree. It does not infer new bones.
