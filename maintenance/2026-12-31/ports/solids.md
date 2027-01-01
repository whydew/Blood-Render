# Place solids ports
Inspecting upstream algorithms and Place triangle representation.
Convex face splitting and seam stitching passed the angled bracket volume and paired-edge test in the isolated Blood VM.

Switched collision cuts to supporting face coordinates after the connected doorway regression exposed triangulation noise. Blood 0.0.28 in isolated Place copy, `blood test -k solids --engine native` (BLOOD_CC=D:/Tools/llvm-20.1.8/bin/clang.exe) and `--engine vm` both passed 4/4. Cases cover 30-degree through-hole volume, coplanar operations and broken edges, chair clearance/seat hit and tolerance, connected doorway volume.

## Place API

- `solid_closed(s)` checks indices, nondegenerate triangles and unique reverse edges after 1e-5 m position welding. No vertex-link or self-intersection checks. `solid_volume(s)` returns signed cubic metres for valid indices.
- `solid_boolean(a,b,"difference")` also accepts "union" and "intersection". Returns Option<Solid>, with Some(empty) for empty results and None for rejected inputs or failed output checks. Use small closed outward convex operands in metres with a shared material table. Keeps face material IDs, rebuilds normals, resets UVs and tint. Floating point clipping can reject thin or near-coincident features. Adapts inclusion and directed edge pairing from [Manifold](https://github.com/elalish/manifold/blob/master/src/boolean_result.cpp) using convex half-space splitting and seam stitching.
- `collision_boxes(s,0.001)` returns Option<Vec<Solid>> of material-zero boxes. Use outward closed orthogonal props up to 4096 grid cells. Non-axis-aligned faces and oversized grids return None. Zero requests exact occupancy within floating point precision. Larger tolerances in metres permit filling gaps. Uses [CoACD ComputeRv and ComputeTotalRv](https://github.com/SarahWeiii/CoACD/blob/main/src/cost.cpp) with k=1, minimizing the larger child excess volume by greedy plane search. No surface-distance cost, MCTS, general convex hulls or Unreal export.
