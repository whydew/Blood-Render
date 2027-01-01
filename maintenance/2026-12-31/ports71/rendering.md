# rendering

Branch `t3/ports71-rendering-package`, from `b8a0f46`.

| Repo and commit | Where | State | What was taken, and what was left out |
|---|---|---|---|
| adobe/openpbr-bsdf `38f6f0d` | place `openpbr.blood`, `Stuff.open` | partial | Edge-tinted metal, coat with its own colour and darkening, fuzz, clay, energy tables, solid clear glass. Left out: thin films, light below the surface, dispersion, brushed directions, coat or fuzz on glass. |
| Andrew-Helmer/stochastic-generation `54be4df` | `even.blood` in both packages, `light.blood`, `trace.blood` | partial | The Owen-scrambled (0,2) samples. The library's other sequences were not needed. |
| KhronosGroup/ToneMapping `180b1a7` | place `scene.blood` | done | PBR Neutral as `curve=neutral`; `film` stays the default. |
| gkjohnson/three-mesh-bvh `37ea8d7` | blood_render `nearest.blood` | partial | Nearest point by tree. Shape queries were left out: clash already walks two trees together. |
| madmann91/bvh `ad9f7ee` | none | not ported, no gain | Reinsertion was built and timed, then dropped (below). Its centroid binning was not tried. |
| iryoku/separable-sss `b217468` | blood_render `studio_quick.blood` | partial | Two-pass skin blur, only for studio sheets under 1280 px. Its light through thin parts was left out. |
| selfshadow/ltc_code `31e5e96` | blood_render `panels.blood`, `raster.blood` | partial | Rectangular lamps, dull and shiny, as `--lamps panels`. They cast no shadows. Discs and lines were left out. |
| bartwronski/BlueNoiseGenerator `df27c0f` | blood_render `studio_quick.blood` | partial | One 2D mask of single numbers. Other dimensions were left out. |
| tunabrain/tungsten `88ea020` | place `openpbr.blood` | partial | Rough glass, the one lobe we lacked. The others were compared by reading the code, not by rendering both: metal, plastic, Oren-Nayar, thin sheet and dull transmission are covered here, and our hair was kept. |
| OpenPathGuidingLibrary/openpgl `c0adbba` | none | not ported, it lost | A small version was built and timed, then dropped (below). |

## Commands

    place surface example/out/cabinet.pm walnut lacquer.pm coat=1 coat_rough=.05 coat_color=.95,.7,.5
    place surface ball.pm m glass.pm clear=1 ior=1.5 rough=0 clear_color=.9,.5,.12 clear_depth=.6
    place look lacquer.pm lacquer.png curve=neutral
    blood_render render person.json --out person.png --lamps panels

In a scene, `curve=neutral` goes on a `view` or `tone` line. The quick studio preview needs no option: `studio` uses it for sheets under 1280 px.
The `materials` package can fill `Stuff.open` (`Open` in `openpbr.blood`) straight from `open_pbr_surface`.

## Measured

Equal looks unless it says otherwise; times are the best of 3 runs in the sampler table and single runs elsewhere. Lower is better.

| What | Before | After |
|---|---|---|
| Samples, place, hall, 16 looks: ms, relative squared error | 106, .0279 | 101, .0216 |
| the same, 64 looks | 345, .0068 | 361, .0050 |
| the same, 256 looks | 1315, .0017 | 1334, .0012 |
| Samples, `studio --trace`, 4 and 16 paths, same time: picture error | 9.24, 4.70 | 8.16, 3.94 |
| Nearest, 3000 questions on 130k triangles at .1, 1, 5, 20 cells | 34, 33, 68, 789 ms | 4.5, 7.3, 13, 21 ms |
| Its tree takes longer to build | 10 ms | 47 ms |
| `export` of nora in a midi skirt (280 of 3624 points move, .017 mm at most) | 3.5 s | 1.1 s |
| Quick studio, bust and bare bust | 266, 91 ms | 238, 66 ms |
| its error on smooth skin, whole bare bust, body | .497, 1.07, 2.58 | .435, 1.14, 2.27 |
| `render`, sun against panels | 186 ms | 209 ms |

- Hall gives a byte-identical film with and without the OpenPBR code when no stuff asks for it. `render` without `--lamps` gives an identical picture.
- White furnace: single lobes within 2%, layered stuffs .90 to 1.02. Panels against a brute-force integral: dull within .004, shine within .04.

**Dropped: tree reinsertion.** Three rounds doubled the build (26 to 57 ms at 91k triangles). Rays took 557 > 548, 254 > 268 and 212 > 209 ms on three meshes, which is noise.

**Dropped: path guiding.** Cells of 3000 records, 8 lobes each, half the bounces guided, teaching time included. One run each, 300 x 200. The means agreed, so it was not biased, only slower and no cleaner:

| Scene | Plain | Guided |
|---|---|---|
| Closed room, lamp behind a wall, .8 m gap | 535 ms, .0148; 2172 ms, .0073 | 1088 ms, .0183; 3006 ms, .0095 |
| The same, .2 m gap | 1726 ms, .0035 | 2035 ms, .0051; 3234 ms, .0037 |
| hall | 338 ms, .0125 | 472 ms, .0172 |

This says our small version loses, not that Intel's library would.

## Tests

Whole suites with `BLOOD_NO_VERDICT_CACHE=1`: place 59 of 59, blood_render 84 of 84.

New ones cover sample stratification, white furnace, reciprocity, rough glass, a glass ball picture, neutral curve, nearest against every triangle, mask, quick blur, panels against the integral, and place's tree against every triangle (ring, open cloth, several parts, walls without area). The last was also run on a tree walk broken on purpose, and failed as it should.

## Known faults

- Sunlit scenes keep rare very bright dots, in the old code and the new. They swamp the relative squared error there, so the sun view was judged by tone error only: .0296 > .0256, .0188 > .0169 and .0156 > .0145 at 16, 64 and 256 looks. The new code's relative error was higher (88 to 199, against up to 25).
- Rough glass loses some light between facets.
- The quick skin blur is slightly worse at the edges of the bare bust.
- `nearest` still takes its `cell` argument but no longer uses it.

## For the README (not edited here)

- blood_render Modules: `even.blood` well-spread samples; `studio_quick.blood` two-pass skin blur and noise mask for small studio sheets; `panels.blood` lamp panels, `render --lamps panels`.
- place: `surface` command, `curve=neutral`.

Pictures: `assets/pr/t3/port-71-repos/openpbr.jpg`, `lamp-panels.jpg`.
