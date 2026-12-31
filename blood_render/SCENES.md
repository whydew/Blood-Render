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

`fauna fox|deer|bird|fish|lizard|beetle DIR` writes a rigged glTF with an external binary buffer and a static OBJ to an existing directory. Each preset has a species-specific joint layout and Idle. Fox and deer include an in-place Walk driven by two-bone IK. The bodies are articulated primitives with rigid weights. They do not solve terrain contact or simulate fur.

- Set --scale, --spine, --muzzle, --tail and --legs from 0.5 to 2. Features apply where the animal has those parts.
- Set --coat from 0 to 20000 candidate torso roots. Fox and deer default to 1200, other species to zero. One in five candidates is a longer guard hair. Use --coat-style strands for tapered tubes or cards for clumped, opaque strips. Both are attached to the spine.
- --coat-map RGB.png uses red for density, green for length (128 is normal), blue for comb rotation (128 is neutral, a full turn across the range). U starts at +X toward +Y, with +Z at the top.
- `motion file.gltf Clip seconds out.obj [--scale N]` samples one skin with TRS nodes, up to four influences, dense external binary data and LINEAR or STEP keys. For Khronos Fox use --scale 0.01. The input stays intact.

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

## Regression checks

From the renderer folder, run `blood_render.exe validate file.gltf` on a triangle export. It checks accessor bounds and values, indices, tangent frames, skinning and animation data, with one external buffer and at most one skin. It stops at the first error. GLB, textures, extension conformance and general sparse accessors are outside this check.

With a local [Khronos sample checkout](https://github.com/KhronosGroup/glTF-Sample-Assets), pass its Models directory to `validate --samples Models` for NormalTangentTest, NormalTangentMirrorTest and Fox. Run `motion --fox-test Models/Fox/glTF/Fox.gltf DIR` for six pose samples and OBJ reload checks. Source assets remain external.

`flip reference.png test.png heatmap.png` compares aligned equal-size LDR PNGs at 67.02 pixels per degree and prints mean and maximum error. Keep camera, lights, exposure and resolution fixed. The CPU implementation ignores alpha and does not score HDR.
