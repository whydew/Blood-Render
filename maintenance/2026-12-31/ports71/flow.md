# Surface flow and quad meshes

| Source and revision | Blood | Scope | Limits |
|---|---|---|---|
| wjakob/instant-meshes 7b31608 | quads.blood | partial | Smooth four-way directions and grid positions. No six-way triangle mode or adaptive sizing. |
| hjwdzh/QuadriFlow 810b7a0 | quads.blood | partial | Route integer grid errors along cheap paths. No global minimum cost or SAT solver. Some faces can remain triangles. |
| huxingyi/autoremesher 1068b15 | quads.blood | done for target density and separate parts | The count is a target. Tiny components keep extra faces. |
| nmwsharp/geometry-central d30963c | flow.blood | partial | Heat distance, parallel transport, smooth directions and coat strokes. No intrinsic retriangulation or logarithmic map. |

## Commands

From blood_render with OBJ coordinates in metres. Use a fused, uncoated animal for the quad mesh. The comb preview can fuse overlapping pieces itself.

    blood_render.exe mesh quads foxskin.obj cage.obj --faces 1500 --sharp 180
    blood_render.exe mesh distance foxskin.obj bands.obj --from 450,0,300
    blood_render.exe mesh comb fox.obj coat.obj --hairs 4000 --length 20

The source point is in millimetres. Omit it to use the point furthest along +X. Distance writes metres in the first UV coordinate, -1 for unreachable vertices, and alternating material bands. Comb draws triangular guides. Quads are exported as OBJ polygons without original UVs.

## Checks

At 1,500 requested faces, all three CLI outputs had zero triangles. Maximum errors sample corners and face centres against the input.

| Input | Quads | Irregular vertices | Max error (mm) |
|---|---:|---:|---:|
| Sphere | 1487 | 14 | 7.14 |
| Torus | 1564 | 0 | 6.95 |
| Fused fox | 1448 | 68 | 15.04 |

The first native run passed 113/114. Opposing directions on the fox caused a 147 degree jump. Relaxing angles and retaining finer triangles around the ears passed the unchanged 35 degree test outside three rings of whorls. The sphere heat test requires mean arc error below 0.015 on a unit sphere. The CLI distance example reached 1,058 mm. Inspected flow-quads.jpg and flow-coat.jpg (4,000 guides). The coarse fox cage rounds the paws.
