# Package `meshes`

| Repo and commit | File | State | Left out |
| --- | --- | --- | --- |
| pmp-library/pmp-library 2e24fdd | `topo.blood`, `remesh.blood` | done | edge length that follows curvature, working on a selection, uvs after remeshing |
| christopherbatty/SDFGen 4b6fa27 | `field.blood` | done | its file format; the sign also differs: three directions vote, so small holes do no harm |
| mkazhdan/PoissonRecon e4e4698 | `poisson.blood` | partial | the octree: one even grid of 16 to 256 cells instead. Trimming, colours, envelopes |
| PixarAnimationStudios/OpenSubdiv 86b1a46 | `subdivide.blood` | partial | Catmull-Clark only. No Loop or bilinear scheme, sharp single points, Chaikin creases, tangents, GPU patches |
| hhoppe/Mesh-processing-library d40bf85 | `levels.blood` | partial | progressive levels and passage between them only, by plane errors (his `-minqem`). No uvs or normals (use `thinned` of `simplify.blood`), no view-dependent levels, none of his other programs |
| delfrrr/delaunator-cpp c1521f6 | `delaunay.blood` | done | |
| artem-ogre/CDT ee27e5f | `delaunay.blood` (MPL-2.0 notice kept there) | partial | new points where outlines cross (refused by name), refinement. Edges are put in by flipping, not by CDT's cut and refill |

## Commands

All read and write OBJ in metres; options are in millimetres. Files that do not belong to a verb are in `mesh_tool.blood`.

    blood_render.exe fauna beetle DIR                                     # something to work on; DIR must exist
    blood_render.exe mesh even beetle.obj even.obj --edge 1
    blood_render.exe mesh fill beetle.obj closed.obj
    blood_render.exe mesh smooth beetle.obj smooth.obj --over 2
    blood_render.exe mesh fuse beetle.obj skin.obj --offset 0.5           # overlapping parts to one skin, half a millimetre out
    blood_render.exe mesh points beetle.obj surface.obj --cells 128       # or an OBJ of `v` and `vn` without faces
    blood_render.exe mesh subdivide cage.obj smooth.obj --levels 3 --sharp 60 --crease 2
    blood_render.exe mesh levels beetle.obj lod.obj --tris 2000,500 --blend 0.5   # lod_2000, lod_500, lod_2000_to_500
    blood_render.exe mesh triangulate outlines.obj filled.obj             # OBJ `l` lines, or bare points seen from above

## For other packages

- Distance to any mesh: `mesh_field(pos, tris, step, pad)`, then `field_at(f, p)` (below 0 inside) and `field_surface(f, level)`.
- Adjacency: `topo_of(pos, tris)` and the `topo_*` functions in `topo.blood`. Conjugate gradients: `solve_even` in `remesh.blood`, with cotangent weights from `cotan_weights`.
- `delaunay`, `delaunay_filled`, `subdivided`, `levels_of` / `level_at` / `level_between`, `points_surface`.

## Checks

- Whole suite with `BLOOD_NO_VERDICT_CACHE=1`, native: 107 picked, 107 passed, 0 failed.
- New tests, by file: topo 4, remesh 7, field 3, poisson 2, subdivide 3, levels 2, delaunay 5, mesh_tool 1.
- Measured: 97% of edges within 0.6 to 1.5 of the length asked on a remeshed block whose volume and corners stay; a subdivided cube at its limit values worked out by hand (corner 0.5, edge 0.60957, face 0.83951) from levels 1, 2 and 3; 12 random outlines with 9 holes each, right in area and count.
- Every verb but `subdivide` with creases and `triangulate` with lines ran on the fox and the beetle of `fauna`; those two ran on a cube and a toothed plate. 0.1 to 9 s, but 22 s for the beetle with an offset of 10 mm, a quarter of its size. Pictures: `assets/pr/t3/port-71-repos/meshes-results.jpg`, `meshes-wires.jpg`.

## Known faults

- `even` pinches tubes thinner than the edge length (the beetle's antennae). Ask for a shorter `--edge`.
- `even`, `fill`, `smooth`, `fuse`, `points` and `levels` write no uvs.
- `fuse` closes what is thinner than a step only in part: loose fur leaves lumps and crumbs (the fox comes out in 7 parts). Fuse the body without its fur.
- `points` needs points on the outside only. Points on faces buried where parts overlap leave pockets inside; run `fuse` first. Its raw grid triangles are uneven; follow with `even`.
- `mesh_field` measures inside to the nearest face, buried ones too. `fuse` with an offset below 0 works round that by measuring the fused skin again.
- `levels` cannot go below what loose parts need: the fox with its fur cards stops at 7246 triangles and says so.

## For the overall README

`Modules` needs rows for `topo`, `remesh`, `field`, `poisson`, `subdivide`, `levels`, `delaunay` and `mesh_tool`. The brief keeps that file for the one who joins the packages.
