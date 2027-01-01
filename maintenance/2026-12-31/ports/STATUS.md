# Blood ports and shared scenes

Follow-up research in blood_render/PORTS.md records eight additional sources and traces a textured-metal export mismatch to Place file.blood. No runtime changes or benchmarks in this pass.

Split renderer, animals, modelling, solids and verification work by file. Integration owns camera solve, shared scenes, CLI, docs and combined checks.

Blood 0.0.28 on Windows, uncached native suites passed 66/66 for blood_render and 38/38 for Place. Both CLI builds passed and schema parsed as JSON.

The final validator accepted six procedural species, the lighter card fox, the default person and all three Khronos samples. The Fox pose reload test passed on Survey, Walk and Run. LDR-FLIP identity gave zero mean and max.

The two-point example recovered f=500 and the held-out pixel. The window fixture produced four collision boxes. All kit variants rendered. Convex union and through-hole difference ran successfully.

The generated fox Walk at 0.25 s retained all four sRGB materials. Rounded joint covers and caps closed visible tail gaps. The final 1200-root fox has 14704 triangles with strands or 8104 with opaque cards.

Place rendered the eight-instance example and exported seven distinct GLBs plus scene.json. Clash reports one floating group on the existing mannequin (M_Hair and two smaller parts). The assembled preview, rigged sources and export are retained in ignored skills/place/example/out for inspection.

Still open: Unreal editor comparison, full tangent parity, tracer timing and quality benchmarks. See blood_render/SCENES.md for supported input subsets. No external model images used.
