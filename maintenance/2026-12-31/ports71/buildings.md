# Buildings package

Resumed the existing roofs, pattern solver, rewrite and fitting work. Corrected two fitting type errors and verified the inherited code with 109 native Place tests. Connected roof and pattern commands, added an OSM way importer and a furnished floor generator, and added native geometry and reachability tests. The first combined run passed 111 tests.

| Upstream and commit | Blood file | State | Scope |
| --- | --- | --- | --- |
| [StrandedKitty/straight-skeleton d68f08a](https://github.com/StrandedKitty/straight-skeleton/tree/d68f08a) | `skeleton.blood`, `roofs.blood` | Done | Original event-driven wavefront for simple outer rings and holes. The upstream wrapper's input, output and event times are preserved in spirit. CGAL is absent. |
| [mxgmn/WaveFunctionCollapse de7d22e](https://github.com/mxgmn/WaveFunctionCollapse/tree/de7d22e) | `collapse.blood`, `fittings.blood` | Done | Weighted tiled and overlapping models, using support counts and minimum entropy. Periodic output and upstream input formats are omitted. |
| [BorisTheBrave/DeBroglie 27b37fa](https://github.com/BorisTheBrave/DeBroglie/tree/27b37fa) | `collapse.blood` | Partial | Shared solver with backtracking, restart jumps, count, run, boundary and connectivity rules on a square grid. No 3D topologies or broader constraint catalogue. |
| [mxgmn/MarkovJunior 42aaf24](https://github.com/mxgmn/MarkovJunior/tree/42aaf24) | `rewrite.blood` | Partial | Seeded 2D rewrites, symmetry, scheduling and shortest paths. Fields, observations and search are omitted. |
| [allenai/procthor 53d5bd4](https://github.com/allenai/procthor/tree/53d5bd4c8c96a699e6a615dc390abb670cc9d353) | `floor_plan.blood` | Partial | A 2–8 room strip with aligned door openings and two WFC-selected furniture presets. Leaves a continuous clear passage. No recursive room tree, swinging leaves, asset database or furnished multi-storey plans. |
| [ranjian0/building_tools 0216534](https://github.com/ranjian0/building_tools/tree/0216534) | `fittings.blood`, `kit.blood` | Partial | Multi-pane windows, doors, balconies, glass and bar railings, stoops and turning stairs. Arched heads, double doors and Blender editing are omitted. |
| [StrandedKitty/streets-gl 2412c8e](https://github.com/StrandedKitty/streets-gl/tree/2412c8ea85ea221356f0fe103e7a412743224120) | `street.blood`, `roofs.blood` | Partial | Local OSM XML with closed building ways, height and levels, minimum height, roof kind and height. No relation assembly, building parts, road meshes, vector tiles, roof orientation tags or network lookups. |
| [hypar-io/Elements 3409108](https://github.com/hypar-io/Elements/tree/340910867f03b1dd0c9e359d2603f53f930ae3e0) | `floor_plan.blood`, `roofs.blood` | Partial | Wall data carries openings, and the floor is an extruded profile. No beams, BIM interchange or general modelling API. |

For equal-pitch straight-skeleton roofs, face height tracks the inward wavefront from the generating eave. The Euclidean distance to the closest finite eave can be larger near a reflex corner. The tests check face height against its generating line and exact expected heights for square-cut and convex plans. Pyramid and dome presets require a hole-free plan visible from their centre. The importer uses a local approximation around the first building node and is intended for neighbourhood extracts.

## Examples

Run Place from the same directory that holds the relative output paths. The text files used by `pattern` can be created from the examples below.

```powershell
place roof hipped court.pm 0,0 14,0 14,11 0,11 hole 4,4 10,4 10,7 4,7 high=2
place kit wovenfacade facade.pm 8,0.24,6 7,5 11
place kit window window.pm 1.2,0.2,1.5 3,4
place kit door door.pm 0.9,0.2,2.1 65
place kit railing railing.pm 4,0.2,1 glass
place kit balcony balcony.pm 3,1.2,1 glass
place kit stoop stoop.pm 1.6,1.1,0.9
place kit turnstairs stairs.pm 2.2,3.6,2.9
place floor floor-demo 3 18
place shot floor-demo/floor.txt floor floor.png w=720 looks=24 clean=1
place clash floor-demo/floor.txt floor-demo/clashes pics=0
place street extract.osm street.pm
place look street.pm street.png w=720 looks=24 sides=3q
```

```powershell
@('BBBBB','BWBBB','BBBWB','BBBBB') | Set-Content -Encoding ascii sample.txt
@('tile B 1 t t t t','tile W 4 t t t t','border * = B','run W 2','count W 1 12') | Set-Content -Encoding ascii tiles.txt
@('symbols BW','origin W','one 6 WB=WW') | Set-Content -Encoding ascii grow.txt
place pattern like sample.txt like.txt 8,6 11 n=2
place pattern tiles tiles.txt tiled.txt 7,5 11
place pattern grow grow.txt grown.txt 8,6 11
```

The street input is an OSM XML extract containing the nodes referenced by each closed building way. Set `roof:shape` to any kind listed by `place roof`. Heights are numeric metres, optionally followed by `m`. A missing building node is an error.


## Verification

- Windows Blood 0.0.28 and LLVM 20.1.8, with `BLOOD_JOBS=2`. `blood check --all-errors` passed in Place and Blood Render. Both CLI executables built.
- Place native suite with `BLOOD_NO_VERDICT_CACHE=1` returned `picked=112 executed=112 passed=112 failed=0 skipped=0 refused=0`. Tests include equivariance and roof heights, closed roofs, WFC seam and border checks, a forced dead-end recovery, rewrite reachability, fittings and facade panes, room access and furniture clearance, and OSM projection and tagged height.
- The roof, six fittings, woven facade, all three pattern modes, floor and street commands ran on Windows. Blood Render's emitted schema parsed as JSON and listed all the new Place commands.
- `place clash floor-demo/floor.txt floor-demo/final-clashes pics=0` returned `0 found, 0 agreed, 7 pairs near each other, 7 worked out now`. The street import returned 144 faces across three intentionally disconnected buildings, and `place check` listed the two additional buildings as loose groups.
- Opened and inspected the furnished floor and the three-building street, including hipped, gabled and mansard roofs. Road and ground in the street scene are separate Place panels. [Furnished floor](../../../assets/pr/t3/port-71-repos/buildings-floor.jpg) · [Street](../../../assets/pr/t3/port-71-repos/buildings-street.jpg)

Upstream notices are in [buildings-NOTICES.md](buildings-NOTICES.md).
