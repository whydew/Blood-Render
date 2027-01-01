# props

Files are in `skills/place/engine/`. All six sources are MIT, and their notices are at the top of each file.

| Repo and commit | File | State | Left out |
|---|---|---|---|
| gkjohnson/three-bvh-csg 7d33b18 | `solids.blood`, `solids_split.blood` | done | Hollow (open surface) operations, reverse difference, half-edge and debug helpers. |
| keenanwoodall/Deform 9e57dd3 | `deform.blood` | partial | Only bend, twist, taper and bulge. No other deformers, masks, falloff or animation. |
| JCash/voronoi 28bcb7b | `voronoi.blood` | done | Fortune's sweep: each cell is clipped against its neighbours instead, which slows with the square of the count. |
| dgreenheck/OpenFracture 6d0ddff | `fracture.blood` | partial | Slicing by random planes, breaking chunks again, physics and Unity parts. |
| dgreenheck/three-pinata 47f4767 | `fracture.blood`, shared with OpenFracture | partial | Slicing by random planes, nearest-neighbour approximation, 2.5D option (thin sheets are found by shape), breaking chunks again. |
| deadsy/sdfx 350f100 | `fasteners.blood` | partial | The distance-field mesher and its general shapes. Only ISO coarse bolts and nuts M2 to M64 and spur gears, built directly as meshes. No inch, pipe, ACME or buttress threads, multiple starts or knurls. |

`collision` also splits solids that are not square-cut into convex parts, in the manner of the CoACD port already here.

## Commands

From `skills/place`. `arch.pm` and `pot.pm` come from `example/props_demo.blood`: in `engine/`, run `bash ../build.sh ../example/props_demo.blood OUT`.

```
place kit paving pave.pm 2,1.5,0.06 70 0.01 2 0,0 2,0 2,1.5 1.1,1.5 1.1,0.7 0,0.7
place kit stonewall sw.pm 3,0.25,2.9 110 0.014 4
place boolean difference sw.pm arch.pm cutwall.pm
place deform pave.pm twist.pm axis=x twist=20 bend=30
place fracture pot.pm brokenpot.pm 16 6 at=0.16,0,0.2 inside=196,120,84 spread=0.07
place part bolt bolt.pm M8 30 8
place part nut nut.pm M8
place part gear gear.pm 18 2 6 8
place collision cutwall.pm DIR 0.02
place collision brokenpot.pm DIR hulls
```

Each took under a second on the final build.

## Tests

`blood check --all-errors` is clean. The whole suite, without the verdict cache: 69 passed, 0 failed, 9 s. 20 of them are new.

- Booleans: union, difference and intersection volumes against counted volumes for a concave solid and a ring, and adding up over 60 turned pairs. Several parts, hollow and touching solids. Open and inside-out input is refused.
- Chunk volumes sum to the original, and every chunk is closed.
- An M8 bolt has the right diameter, pitch and hand. A nut takes its bolt, and two gears run together, without touching.
- Collision parts of a gear add up to within 5% of its volume and leave the bore open.

Pictures: `assets/pr/t3/port-71-repos/props-cut-broken-screw.jpg` and `props-bent-paved-gear.jpg`.

## Changed for existing callers

- `boolean` accepts concave, hollow and multi-part solids, and says why it refuses one.
- `solid_closed` joins points at a distance that grows with the solid's size. It was always 0.01 mm.
- `collision in.pm folder TOLERANCE` no longer refuses solids that are not square-cut when the tolerance is above 0. At 0 it still does.

## Known faults

- Parts that overlap within one input are treated as separate bodies, so they still overlap in the result.
- A boolean is refused when its surfaces meet closer than the welding distance, or when the result would touch itself along an edge.
- Collision of curved solids stops at 256 parts. Too fine a tolerance is refused, in the worst case seen after 34 s (the bored cabinet at 0.01). The broken pot at 0.02 is refused after 3 s: use `hulls`.
- Hulls of large bodies (over 3000 points, or over 300 in tolerance mode or where bodies touch) are thinned, then grown to hold every point, so they are slightly large.
- Twisted flat faces stay flat between slices: volume was off by about 1% in the test.
