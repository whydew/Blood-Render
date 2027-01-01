# Animals package

| Repo and commit | Blood implementation | State | Scope left out |
| --- | --- | --- | --- |
| fogleman/sdf `d58a6fc` | `body.blood` | Done | Rounded links, ellipsoids, smooth unions and cuts. Other primitives and the upstream mesher are outside this port. |
| huxingyi/dust3d `12d5e9b` | `body.blood`, `organic.blood` | Partial | Ball chains with elliptical sections, spline interpolation and named rig links. Editor formats, arbitrary cut faces, cloth and upstream animation are outside this port. |
| meshonline/Surface-Heat-Diffuse-Skinning `578fed6` | `heat.blood`, `organic.blood` | Done | Visibility-gated heat sources, cotangent diffusion and normalized top-four weights. Deterministic field samples replace random voxel rays. |
| GarrettGunnell/Shell-Texturing `e605836` | `coat.blood` | Partial | Twelve baked layers with a cutout atlas. Viewer-specific shading, dynamic wind and automatic LOD switching remain open. |
| GPUOpen-Effects/TressFX `ba0bdac` | `coat.blood`, `fauna.blood` | Partial | Offline Verlet integration, shape and length constraints, velocity shock and local collision. GPU simulation, inter-strand collision and follow hairs are outside this port. |
| cemyuksel/cyCodeBase `62da186` | `coat.blood`, `hair_file.blood` | Partial | Weighted sample elimination and .hair I/O. Progressive sampling, tiled elimination and strand transparency remain open. |

## Commands

Create output directories first. Geometry and hair coordinates are in metres, Z up.

    blood_render.exe fauna deer DIR --surface 64 --coat 0 --motion-frame Trot=8
    blood_render.exe fauna fox DIR --surface 32 --coat-style shells
    blood_render.exe fauna fox DIR --surface 48 --coat 200 --coat-style strands --hair-out 1 --motion-frame Gallop=8
    blood_render.exe fauna fox OTHER_DIR --surface 48 --coat-hair DIR/fox.hair --coat-style cards
    blood_render.exe fauna fox DIR --surface 48 --coat 0 --walk-frame 8
    blood_render.exe fauna fox DIR --surface 48 --coat 0 --walk-fit 8=corrected.obj --walk-frame 12
    blood_render.exe validate DIR/fox.gltf

`--surface 24..128` opts into the fused body for all six species. The fused fox and deer default to 9,000 generated strands. The other species default to zero. Use `--coat 0` for body-only topology. The default articulated meshes remain available by omitting `--surface`.

## Coat integration

`coat_flow(p, normal, side)` in `coat.blood` returns a tangent to the skin. `coat_grow` calls it at a barycentric strand root in unscaled body coordinates before applying the coat map's comb angle. `coat_shells` calls it at a vertex of the scaled body with `side = 0`. A mesh-based direction field can sample by triangle and barycentrics for strands and by vertex index for shells. Both are already available at the call sites.

The overall README Modules table needs entries for `body`, `coat`, `heat` and `hair_file`. The package brief reserves the shared README for integration.

## Verification

- Windows Blood 0.0.28 with `BLOOD_JOBS=2`: `blood check --all-errors` and the CLI build passed. The uncached native suite passed 126/126, with a 60-second case timeout for the deer topology check. The local suite log is `blood_render/test_run/animals/final-native.log`.
- The initial native suite found a fixture that edited influences the two-bone fit cannot change, a sole-count threshold that varied with grid tessellation, and a deer topology test that exceeded 30 seconds. The corrected fixture redistributes only the fitted pair. Per-foot tests exposed lower-leg weights at some sole vertices, so the sole now pins to the foot and blends back to the heat weights above it. Shell atlas padding now accounts for the largest triangle span.
- Exported all six presets at 64 cells, validated their glTFs, and rendered rest and frame 8 of Gallop, Trot, Flight, Swim, Crawl and Tripod respectively. Articulated `--coat 0` OBJ, glTF, buffer and frame exports matched the earlier executable byte for byte, as did the default coated fox and deer.
- Validated the beetle at the 24- and 128-cell limits. The walk-fit CLI accepted its matching fox frame and rejected a mismatched mesh.
- Validated a 12-layer shell glTF and the card glTF produced by reimporting a generated 200-strand .hair file. The strand export also wrote a simulated Gallop .hair snapshot. Parsed the schema JSON and verified it lists shells.
- Contact sheets: [rest](../../../assets/pr/t3/port-71-repos/animals-rest.jpg) and [motion](../../../assets/pr/t3/port-71-repos/animals-motion.jpg). Fusing removes the obvious part seams. The deer silhouette and bird wing articulation read more clearly, while the fish fins remain thick and the lizard and beetle are stylized.

## Limits

- Secondary strand dynamics are applied to `--motion-frame` OBJ and optional .hair output. The glTF stores bone-skinned fur. Collision is local to the groom root's rest-pose field. It does not test strand intersections or arbitrary collisions on the deformed body.
- Shell fur needs glTF alpha masking and its accompanying PNG. Its OBJ and motion-frame OBJ contain the body. Shells do not use `--coat-map`, imported hair or walk fitting.
- Hair import resamples to five points, uses the root thickness and closest palette colour, and skips roots more than 2 cm from the surface before species scaling. Per-point colours and widths are preserved in the low-level file reader, but are reduced on coat import.
- The closedness checks cover default proportions at selected resolutions. Very thin features can thicken or disappear at coarse settings. The clip checks measure selected frames for edge stretch and selected gaits for contact. They do not prove an absence of self-intersection. Fused beetle wing cases stay closed in Idle.
