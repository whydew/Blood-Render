# outdoors

All Blood, in `skills/place/engine/`. Opt in everywhere: `tree`, `terrain` and a Preetham view written by the old and the new program are the same byte for byte.

| Repo and commit | File | State | Left out |
|---|---|---|---|
| SebLague/Hydraulic-Erosion f245576 | erosion.blood | done | GPU version |
| weigert/SimpleHydrology 2709726 | erosion.blood | partial: discharge and momentum maps, slides, filled pits | trees on the map, tiled world |
| dandrino/terrain-erosion-3-ways 58cdebf | erosion.blood | partial: the river network | its fluid simulation (droplets cover that) and the GAN |
| Auburn/FastNoise2 b83459c | noise.blood | partial: simplex, plain, ridged and ping-pong fractals, terraces. Warp and cellular were here already | node graph, SIMD, 3D and 4D, the other node types |
| GarrettGunnell/Grass 6de5844 | meadow.blood | done: field, height noise, wind bands, sway | culling, billboards, fog (air= has haze) |
| SkyeShark/SeedThree 6b4b9b9 | flora.blood, meadow.blood | partial: Weber-Penn stems, birch, pine, willow, shrub, fern, reeds | its other species, bark and leaf pictures, roots, fruit, cacti, palms, deadwood, impostors |
| sebh/UnrealEngineSkyAtmosphere 183ead5 | atmosphere.blood | done: tables for sunlight, multiple scattering, sky and haze | volumetric shadows, view from space |
| ebruneton/precomputed_atmospheric_scattering 34f14e7 | atmosphere.blood | partial: its constants and phase functions; the UE tables replace its 4D ones | 4D tables, spectral mode |
| GarrettGunnell/Water 1673a12 | water.blood | done: summed waves for ponds and streams, the sea spectrum shared with FFT-Ocean | foam, its own shading |
| gasgiant/FFT-Ocean ac3ea95 | water.blood | partial: JONSWAP with depth, spread, FFT, choppy waves | three cascades, foam that lasts, swell |

## Commands

```
place terrain land.pm -100 -100 200 16 0.03 21 shape=ridges feature=90 drops=70000 stream=1500 water=land_water.pm
place water pond pond.pm 0 0 8 3 height=0.02
place water sea sea.pm -60 -60 120 3 wind=9,20
place grass grass.pm 22 -93 32 3 height=0.42 blades=300 wind=8,20 ground=land.pm water=land_water.pm
place plant birch birch.pm 10 5 near        # or pine, willow, shrub, fern, reeds; far is lighter
view a ... sun=-.9,.32,.22 air=2 sunlight=9  # the physical sky, in a scene file
```

## Checks

Full place suite without the verdict cache: 65 picked, 65 passed. `blood_render` type checks with the longer `schema` text.

- Erosion: dug = laid + lost, and the ground's sum agrees, within 0.2% of what was dug. Border rows keep their bits, and eroded tiles with streams meet on all 257 points.
- Streams: the water line never rises on its way down, every point reaches the border, pits fill and spill, and the bed lies under the water.
- FFT against a direct sum on all 16 x 16 samples. Sea height within 8% of the spectrum's published integral.
- Air: sunlight against closed form and a 4000-step integral; the sky against a separate Monte Carlo, ratios 0.93 to 1.006.
- Grass: wind leaves each blade's length within 0.02 mm; blades stand on the ground, off water and slopes over 37 degrees. Plants: height, seed, crown outline, hanging willow, same shape near and far.

Pictures: `assets/pr/t3/port-71-repos/outdoors-landscape.jpg` (one eroded tile, its streams, 2.7 million triangles of grass, six plants, low sun) and `outdoors-plants-sea.jpg`.

## Known faults

- Streams end short of the tile's border and do not go on in the next tile. Very steep falls are averaged, so a waterfall is a ramp.
- Water is an opaque dark mirror: no refraction and no visible bed.
- The sky is up to 7% darker than the Monte Carlo reference. Haze is on rays from the lens only, not in reflections. The sun must be above the horizon.
- Leaves grow with the plant's height. Far plants drop twigs, so close up their leaves float.
- A sea patch repeats; no foam.
- Far grass is 4 times thinner and twice as wide: use it from about 30 m.
